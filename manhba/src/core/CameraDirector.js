import * as THREE from '../../vendor/three/three.module.min.js';
import {
  OccluderFade,
  RayMeshCache,
  isEffectivelyVisible,
  syncEntryWorldBox,
} from '../world/OccluderFade.js';

export const CAMERA_RIGS = Object.freeze({
  THIRD_PERSON: 'ThirdPersonOrbitRig',
  FIRST_PERSON: 'FirstPersonStationRig',
  RENOVATION: 'RenovationFreeIsoRig',
  RELIC: 'RelicInspectionRig',
  CINEMATIC: 'CinematicTimelineRig',
  WORLD_MAP: 'WorldMap25DRig',
});

const DEG2RAD = Math.PI / 180;
const TP_MIN_DIST = 2.4;
const TP_MAX_DIST = 5.8;
const TP_MIN_PITCH = -18 * DEG2RAD;
const TP_MAX_PITCH = 58 * DEG2RAD;
const TP_SHOULDER_X = 0.22;
const TP_SHOULDER_Y = 1.48;
const TP_SMOOTH_TIME = 0.10;
const TP_ROT_LAMBDA = 16.0;
const WALL_PULL_IN_TIME = 0.04;
const WALL_PUSH_OUT_TIME = 0.28;
const WALL_MIN_DIST = 0.65;
const WALL_SKIN_OFFSET = 0.22;

const RENO_MIN_DIST = 4.0;
const RENO_MAX_DIST = 24.0;
const RENO_MIN_PITCH = 25 * DEG2RAD;
const RENO_MAX_PITCH = 78 * DEG2RAD;

const RELIC_MIN_DIST = 0.25;
const RELIC_MAX_DIST = 0.90;

const MAP_MIN_DIST = 7.0;
const MAP_MAX_DIST = 26.0;
const MAP_MIN_PITCH = 25 * DEG2RAD;
const MAP_MAX_PITCH = 65 * DEG2RAD;
const MAP_MAX_YAW = 18 * DEG2RAD;
const FERRY_HIGH_ANGLE_PITCH = 38 * DEG2RAD;
const FERRY_DEFAULT_DIST = 7.4;
const FERRY_MAX_DIST = 9.2;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function cubicInOut(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function toVec3(input, out) {
  if (!input) return out.set(0, 0, 0);
  if (Array.isArray(input)) {
    return out.set(input[0] || 0, input[1] || 0, input[2] || 0);
  }
  return out.set(input.x || 0, input.y || 0, input.z || 0);
}

function buildCurve(trackInput, fallbackStart, fallbackEnd) {
  if (trackInput && typeof trackInput.getPoint === 'function') {
    return trackInput;
  }
  if (Array.isArray(trackInput) && trackInput.length >= 2) {
    const pts = [];
    for (let i = 0; i < trackInput.length; i++) {
      pts.push(toVec3(trackInput[i], new THREE.Vector3()));
    }
    return new THREE.CatmullRomCurve3(pts);
  }
  return new THREE.CatmullRomCurve3([fallbackStart.clone(), fallbackEnd.clone()]);
}

function stepSpringScalar(current, velocity, target, smoothTime, dt) {
  if (dt <= 0) {
    return { value: target, velocity: 0 };
  }
  const st = Math.max(0.0001, smoothTime);
  const omega = 2 / st;
  const u = omega * dt;
  const e = 1 / (1 + u + 0.48 * u * u + 0.235 * u * u * u);
  const delta = current - target;
  const temp = (velocity + omega * delta) * dt;
  const velNew = (velocity - omega * temp) * e;
  const valNew = target + (delta + temp) * e;
  return { value: valNew, velocity: velNew };
}

function stepSpringVector3(current, velocity, target, smoothTime, dt, scratchDelta, scratchTemp) {
  if (dt <= 0) {
    current.copy(target);
    velocity.set(0, 0, 0);
    return;
  }
  const st = Math.max(0.0001, smoothTime);
  const omega = 2 / st;
  const u = omega * dt;
  const e = 1 / (1 + u + 0.48 * u * u + 0.235 * u * u * u);
  scratchDelta.subVectors(current, target);
  scratchTemp.copy(velocity).addScaledVector(scratchDelta, omega).multiplyScalar(dt);
  velocity.addScaledVector(scratchTemp, -omega).multiplyScalar(e);
  current.copy(target).addScaledVector(scratchDelta.add(scratchTemp), e);
}

export class CameraDirector {
  constructor({ aspect = 16 / 9, renderer = null } = {}) {
    this.renderer = renderer;
    this.activeCamera = new THREE.PerspectiveCamera(52, aspect || 16 / 9, 0.1, 360);
    this.overlayCamera = new THREE.PerspectiveCamera(40, 1, 0.05, 20);
    this.occluderFade = new OccluderFade();
    this._colliderCache = new RayMeshCache({ recursive: true });
    this._boxHitVec = new THREE.Vector3();

    this.currentRigId = CAMERA_RIGS.THIRD_PERSON;
    this.rigStack = [];

    this.yaw = 0;
    this.pitch = 16 * DEG2RAD;
    this.distance = 4.0;
    this.clampedDistance = 4.0;
    this.fov = 52;
    this.clippingPlanes = [];

    this._springPos = new THREE.Vector3(0, TP_SHOULDER_Y, 4.0);
    this._springVel = new THREE.Vector3();
    this._pivotSpringPos = new THREE.Vector3(0, TP_SHOULDER_Y, 0);
    this._pivotSpringVel = new THREE.Vector3();
    this._distVel = 0;

    this._targetPos = new THREE.Vector3(0, TP_SHOULDER_Y, 4.0);
    this._lookTarget = new THREE.Vector3(0, TP_SHOULDER_Y, 0);
    this._currentQuat = new THREE.Quaternion();
    this._targetQuat = new THREE.Quaternion();

    this.relicQuaternion = new THREE.Quaternion();
    this._relicDistance = 0.55;

    this._fpState = {
      startPos: new THREE.Vector3(0, 1.58, 0),
      ctrl1: new THREE.Vector3(0, 1.58, 0),
      ctrl2: new THREE.Vector3(0, 1.58, 0),
      endPos: new THREE.Vector3(0, 1.58, 0),
      startLookAt: new THREE.Vector3(0, 1.25, -1.2),
      endLookAt: new THREE.Vector3(0, 1.25, -1.2),
      elapsed: 0.38,
      duration: 0.38,
      yawOffset: 0,
      pitchOffset: 0,
    };

    this._renoState = {
      floorElevation: 0,
      estateBounds: { minX: -25, maxX: 25, minZ: -35, maxZ: 25 },
      panTarget: new THREE.Vector3(0, 0, 0),
      distance: 12.0,
      pitch: 0.9,
      yaw: 0.65,
    };

    this._cineState = {
      cameraTrack: null,
      lookAtTrack: null,
      fallbackLookAt: new THREE.Vector3(0, 1.35, 0),
      elapsed: 0,
      duration: 3.0,
      startFov: 45,
      endFov: 45,
      completed: false,
      onComplete: null,
      needsPlayerFallback: false,
    };

    this._mapState = {
      target: new THREE.Vector3(0, 0, 0),
      bounds: { minX: -30, maxX: 30, minZ: -30, maxZ: 30 },
      distance: 14.0,
      pitch: 40 * DEG2RAD,
      yaw: 0,
    };

    this._ferryState = {
      active: false,
      targetPitch: FERRY_HIGH_ANGLE_PITCH,
      targetDistance: FERRY_DEFAULT_DIST,
      targetFov: 58,
      followYaw: null,
      prevPitch: 16 * DEG2RAD,
      prevDistance: 4.0,
      prevFov: 52,
    };

    this._hiddenAnchor = null;
    this._savedAnchorVisible = true;

    // Reusable scratch math objects (0 per-frame allocations)
    this._raycaster = new THREE.Raycaster();
    this._hits = [];
    this._v1 = new THREE.Vector3();
    this._v2 = new THREE.Vector3();
    this._v3 = new THREE.Vector3();
    this._v4 = new THREE.Vector3();
    this._v5 = new THREE.Vector3();
    this._m1 = new THREE.Matrix4();
    this._q1 = new THREE.Quaternion();
    this._q2 = new THREE.Quaternion();
    this._up = new THREE.Vector3(0, 1, 0);
    this._axisX = new THREE.Vector3(1, 0, 0);
    this._axisY = new THREE.Vector3(0, 1, 0);

    this.transitionTo(CAMERA_RIGS.THIRD_PERSON, {});
  }

  _restoreHiddenAnchor() {
    if (this._hiddenAnchor) {
      this._hiddenAnchor.visible = this._savedAnchorVisible;
      this._hiddenAnchor = null;
    }
  }

  _clearClippingPlanes() {
    this.clippingPlanes.length = 0;
    if (this.renderer && Array.isArray(this.renderer.clippingPlanes) && this.renderer.clippingPlanes.length > 0) {
      this.renderer.clippingPlanes = [];
    }
  }

  _onExitRig(prevRigId) {
    if (prevRigId === CAMERA_RIGS.THIRD_PERSON) {
      this.occluderFade.resetAll();
    } else if (prevRigId === CAMERA_RIGS.FIRST_PERSON) {
      this._restoreHiddenAnchor();
    } else if (prevRigId === CAMERA_RIGS.RENOVATION) {
      this._clearClippingPlanes();
    }
  }

  _captureRigState() {
    return {
      rigId: this.currentRigId,
      yaw: this.yaw,
      pitch: this.pitch,
      distance: this.distance,
      clampedDistance: this.clampedDistance,
      fov: this.fov,
      fpState: {
        endPos: this._fpState.endPos.clone(),
        endLookAt: this._fpState.endLookAt.clone(),
        duration: this._fpState.duration,
      },
      renoState: {
        floorElevation: this._renoState.floorElevation,
        estateBounds: { ...this._renoState.estateBounds },
        panTarget: this._renoState.panTarget.clone(),
        distance: this._renoState.distance,
        pitch: this._renoState.pitch,
        yaw: this._renoState.yaw,
      },
    };
  }

  pushRig(rigId, options = {}) {
    this.rigStack.push(this._captureRigState());
    return this.transitionTo(rigId, options);
  }

  popRig() {
    if (this.rigStack.length === 0) {
      return this.transitionTo(CAMERA_RIGS.THIRD_PERSON, {});
    }
    const prev = this.rigStack.pop();
    if (prev.rigId === CAMERA_RIGS.FIRST_PERSON) {
      return this.transitionTo(prev.rigId, {
        stationPos: prev.fpState.endPos,
        lookAt: prev.fpState.endLookAt,
        duration: 0.2,
      });
    }
    if (prev.rigId === CAMERA_RIGS.RENOVATION) {
      return this.transitionTo(prev.rigId, {
        floorElevation: prev.renoState.floorElevation,
        estateBounds: prev.renoState.estateBounds,
        target: prev.renoState.panTarget,
        distance: prev.renoState.distance,
        pitch: prev.renoState.pitch,
        yaw: prev.renoState.yaw,
      });
    }
    return this.transitionTo(prev.rigId, {
      yaw: prev.yaw,
      pitch: prev.pitch,
      distance: prev.distance,
      fov: prev.fov,
    });
  }

  transitionTo(rigId, options = {}) {
    const opts = options || {};
    const targetRig = Object.values(CAMERA_RIGS).includes(rigId) ? rigId : CAMERA_RIGS.THIRD_PERSON;

    if (this.currentRigId !== targetRig) {
      this._onExitRig(this.currentRigId);
    }
    this.currentRigId = targetRig;

    if (targetRig === CAMERA_RIGS.THIRD_PERSON) {
      this.fov = clamp(typeof opts.fov === 'number' ? opts.fov : 52, 42, 65);
      this.distance = clamp(typeof opts.distance === 'number' ? opts.distance : 4.0, TP_MIN_DIST, TP_MAX_DIST);
      this.clampedDistance = this.distance;
      if (typeof opts.yaw === 'number') this.yaw = opts.yaw;
      this.pitch = clamp(typeof opts.pitch === 'number' ? opts.pitch : this.pitch, TP_MIN_PITCH, TP_MAX_PITCH);
      this.activeCamera.fov = this.fov;
      this.activeCamera.updateProjectionMatrix();
    } else if (targetRig === CAMERA_RIGS.FIRST_PERSON) {
      this.fov = clamp(typeof opts.fov === 'number' ? opts.fov : 54, 45, 65);
      this.activeCamera.fov = this.fov;
      this.activeCamera.updateProjectionMatrix();
      const stationPos = opts.stationPos || [0, 1.58, 0];
      const lookAt = opts.lookAt || [0, 1.25, -1.2];
      const duration = typeof opts.duration === 'number' ? opts.duration : 0.38;
      this.setStationPose(stationPos, lookAt, duration);
    } else if (targetRig === CAMERA_RIGS.RENOVATION) {
      this.fov = clamp(typeof opts.fov === 'number' ? opts.fov : 38, 30, 50);
      this.activeCamera.fov = this.fov;
      this.activeCamera.updateProjectionMatrix();
      const floorElevation = typeof opts.floorElevation === 'number' ? opts.floorElevation : 0;
      const estateBounds = opts.estateBounds || { minX: -25, maxX: 25, minZ: -35, maxZ: 25 };
      this._renoState.floorElevation = floorElevation;
      this._renoState.estateBounds = { ...estateBounds };
      this._renoState.distance = clamp(typeof opts.distance === 'number' ? opts.distance : 12.0, RENO_MIN_DIST, RENO_MAX_DIST);
      this._renoState.pitch = clamp(typeof opts.pitch === 'number' ? opts.pitch : 0.9, RENO_MIN_PITCH, RENO_MAX_PITCH);
      this._renoState.yaw = typeof opts.yaw === 'number' ? opts.yaw : 0.65;
      if (opts.target) {
        toVec3(opts.target, this._renoState.panTarget);
      }
      this._renoState.panTarget.y = floorElevation;
      this._renoState.panTarget.x = clamp(this._renoState.panTarget.x, estateBounds.minX, estateBounds.maxX);
      this._renoState.panTarget.z = clamp(this._renoState.panTarget.z, estateBounds.minZ, estateBounds.maxZ);
      this.distance = this._renoState.distance;
      this.clampedDistance = this._renoState.distance;
      this.pitch = this._renoState.pitch;
      this.yaw = this._renoState.yaw;

      const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), floorElevation + 3.15);
      this.clippingPlanes = [plane];
      if (this.renderer) {
        this.renderer.clippingPlanes = this.clippingPlanes;
      }
    } else if (targetRig === CAMERA_RIGS.RELIC) {
      const overlayFov = clamp(typeof opts.fov === 'number' ? opts.fov : 40, 28, 55);
      this._relicDistance = clamp(typeof opts.distance === 'number' ? opts.distance : 0.55, RELIC_MIN_DIST, RELIC_MAX_DIST);
      this.overlayCamera.fov = overlayFov;
      this.overlayCamera.updateProjectionMatrix();
      this.overlayCamera.position.set(0, 0, this._relicDistance);
      this.overlayCamera.lookAt(0, 0, 0);
      if (opts.resetOrientation) {
        this.relicQuaternion.identity();
      }
    } else if (targetRig === CAMERA_RIGS.CINEMATIC) {
      const duration = Math.max(0.05, typeof opts.duration === 'number' ? opts.duration : 3.0);
      const hasTrack = Boolean(opts.cameraTrack && (typeof opts.cameraTrack.getPoint === 'function' || (Array.isArray(opts.cameraTrack) && opts.cameraTrack.length >= 2)));
      this._cineState.needsPlayerFallback = !hasTrack;
      if (hasTrack) {
        this._cineState.cameraTrack = buildCurve(opts.cameraTrack, new THREE.Vector3(2.5, 2.2, 3.5), new THREE.Vector3(-1.5, 1.8, 2.8));
      } else {
        this._cineState.cameraTrack = new THREE.CatmullRomCurve3([
          new THREE.Vector3(2.5, 2.2, 3.5),
          new THREE.Vector3(-1.5, 1.8, 2.8),
        ]);
      }
      if (opts.lookAtTrack) {
        this._cineState.lookAtTrack = buildCurve(opts.lookAtTrack, new THREE.Vector3(0, 1.35, 0), new THREE.Vector3(0, 1.35, 0));
      } else {
        this._cineState.lookAtTrack = null;
      }
      toVec3(opts.lookAt || [0, 1.35, 0], this._cineState.fallbackLookAt);
      this._cineState.elapsed = 0;
      this._cineState.duration = duration;
      this._cineState.completed = false;
      this._cineState.onComplete = typeof opts.onComplete === 'function' ? opts.onComplete : null;
      if (Array.isArray(opts.fovTrack) && opts.fovTrack.length >= 2) {
        this._cineState.startFov = clamp(opts.fovTrack[0], 35, 65);
        this._cineState.endFov = clamp(opts.fovTrack[opts.fovTrack.length - 1], 35, 65);
      } else {
        const f = clamp(typeof opts.fov === 'number' ? opts.fov : 45, 35, 65);
        this._cineState.startFov = f;
        this._cineState.endFov = f;
      }
      this.fov = this._cineState.startFov;
      this.activeCamera.fov = this.fov;
      this.activeCamera.updateProjectionMatrix();
    } else if (targetRig === CAMERA_RIGS.WORLD_MAP) {
      this.fov = clamp(typeof opts.fov === 'number' ? opts.fov : 36, 28, 48);
      this.activeCamera.fov = this.fov;
      this.activeCamera.updateProjectionMatrix();
      toVec3(opts.target || [0, 0, 0], this._mapState.target);
      if (opts.bounds) {
        this._mapState.bounds = { ...opts.bounds };
      }
      this._mapState.distance = clamp(typeof opts.distance === 'number' ? opts.distance : 14.0, MAP_MIN_DIST, MAP_MAX_DIST);
      this._mapState.pitch = clamp(typeof opts.pitch === 'number' ? opts.pitch : 40 * DEG2RAD, MAP_MIN_PITCH, MAP_MAX_PITCH);
      this._mapState.yaw = clamp(typeof opts.yaw === 'number' ? opts.yaw : 0, -MAP_MAX_YAW, MAP_MAX_YAW);
      this.distance = this._mapState.distance;
      this.clampedDistance = this._mapState.distance;
      this.pitch = this._mapState.pitch;
      this.yaw = this._mapState.yaw;
    }

    return this.currentRigId;
  }

  setRiverFerryMode(enabled, options = {}) {
    const active = Boolean(enabled);
    const fs = this._ferryState;
    if (active && !fs.active) {
      fs.prevPitch = this.pitch;
      fs.prevDistance = this.distance;
      fs.prevFov = this.fov;
    }
    fs.active = active;
    if (active) {
      fs.targetPitch = typeof options.pitchDeg === 'number'
        ? clamp(options.pitchDeg * DEG2RAD, 20 * DEG2RAD, 55 * DEG2RAD)
        : FERRY_HIGH_ANGLE_PITCH;
      fs.targetDistance = clamp(typeof options.distance === 'number' ? options.distance : FERRY_DEFAULT_DIST, TP_MIN_DIST, FERRY_MAX_DIST);
      fs.targetFov = clamp(typeof options.fov === 'number' ? options.fov : 58, 46, 65);
      fs.followYaw = typeof options.yaw === 'number' ? options.yaw : null;
      if (this.currentRigId !== CAMERA_RIGS.THIRD_PERSON) {
        this.transitionTo(CAMERA_RIGS.THIRD_PERSON, {
          fov: fs.targetFov,
          pitch: fs.targetPitch,
        });
      }
      if (options.immediate) {
        this.pitch = fs.targetPitch;
        this.distance = fs.targetDistance;
        this.clampedDistance = fs.targetDistance;
        this.fov = fs.targetFov;
        if (typeof fs.followYaw === 'number') this.yaw = fs.followYaw;
        this.activeCamera.fov = this.fov;
        this.activeCamera.updateProjectionMatrix();
      }
    } else {
      fs.followYaw = null;
      this.pitch = clamp(typeof options.restorePitch === 'number' ? options.restorePitch : fs.prevPitch, TP_MIN_PITCH, TP_MAX_PITCH);
      this.distance = clamp(typeof options.restoreDistance === 'number' ? options.restoreDistance : Math.min(fs.prevDistance, TP_MAX_DIST), TP_MIN_DIST, TP_MAX_DIST);
      this.clampedDistance = this.distance;
      this.fov = clamp(typeof options.restoreFov === 'number' ? options.restoreFov : fs.prevFov, 42, 65);
      if (this.currentRigId === CAMERA_RIGS.THIRD_PERSON) {
        this.activeCamera.fov = this.fov;
        this.activeCamera.updateProjectionMatrix();
      }
    }
    return fs.active;
  }

  rotateWorldMapYaw(deltaRad = 0) {
    if (this.currentRigId !== CAMERA_RIGS.WORLD_MAP) return this._mapState.yaw;
    this._mapState.yaw = clamp(this._mapState.yaw + (Number(deltaRad) || 0), -MAP_MAX_YAW, MAP_MAX_YAW);
    this.yaw = this._mapState.yaw;
    return this._mapState.yaw;
  }

  focusWorldMapTarget(targetInput, distance = null) {
    toVec3(targetInput, this._mapState.target);
    const b = this._mapState.bounds;
    this._mapState.target.x = clamp(this._mapState.target.x, b.minX, b.maxX);
    this._mapState.target.z = clamp(this._mapState.target.z, b.minZ, b.maxZ);
    if (typeof distance === 'number') {
      this._mapState.distance = clamp(distance, MAP_MIN_DIST, MAP_MAX_DIST);
      this.distance = this._mapState.distance;
      this.clampedDistance = this._mapState.distance;
    }
  }

  setStationPose(pos, lookAt, duration = 0.38) {
    const fp = this._fpState;
    fp.startPos.copy(this.activeCamera.position);
    toVec3(pos, fp.endPos);

    this._v1.set(0, 0, -1).applyQuaternion(this.activeCamera.quaternion);
    fp.startLookAt.copy(fp.startPos).addScaledVector(this._v1, 1.5);
    toVec3(lookAt, fp.endLookAt);

    // Build smooth cubic Bezier control points with gentle arc
    fp.ctrl1.lerpVectors(fp.startPos, fp.endPos, 0.33);
    fp.ctrl2.lerpVectors(fp.startPos, fp.endPos, 0.67);
    const arcLift = Math.min(0.18, fp.startPos.distanceTo(fp.endPos) * 0.08);
    fp.ctrl1.y += arcLift;
    fp.ctrl2.y += arcLift;

    fp.elapsed = 0;
    fp.duration = Math.max(0.01, duration);
    fp.yawOffset = 0;
    fp.pitchOffset = 0;
  }

  rotateArcball(dx, dy) {
    if (!dx && !dy) return;
    const speed = 0.008;
    this._q1.setFromAxisAngle(this._axisY, -dx * speed);
    this._q2.setFromAxisAngle(this._axisX, -dy * speed);
    this.relicQuaternion.premultiply(this._q1).premultiply(this._q2).normalize();
  }

  applyPanDelta(dx, dz) {
    if (this.currentRigId === CAMERA_RIGS.RENOVATION) {
      const sinY = Math.sin(this._renoState.yaw);
      const cosY = Math.cos(this._renoState.yaw);
      const rightX = cosY;
      const rightZ = -sinY;
      const fwdX = -sinY;
      const fwdZ = -cosY;
      const b = this._renoState.estateBounds;
      this._renoState.panTarget.x = clamp(this._renoState.panTarget.x + rightX * dx + fwdX * dz, b.minX, b.maxX);
      this._renoState.panTarget.z = clamp(this._renoState.panTarget.z + rightZ * dx + fwdZ * dz, b.minZ, b.maxZ);
    } else if (this.currentRigId === CAMERA_RIGS.WORLD_MAP) {
      const b = this._mapState.bounds;
      this._mapState.target.x = clamp(this._mapState.target.x + dx, b.minX, b.maxX);
      this._mapState.target.z = clamp(this._mapState.target.z + dz, b.minZ, b.maxZ);
    }
  }

  applyLookDelta(dx = 0, dy = 0, dzZoom = 0) {
    if (this.currentRigId === CAMERA_RIGS.THIRD_PERSON) {
      const maxTpDist = this._ferryState.active ? FERRY_MAX_DIST : TP_MAX_DIST;
      this.yaw -= dx * 0.0055;
      if (!this._ferryState.active) {
        this.pitch = clamp(this.pitch + dy * 0.0045, TP_MIN_PITCH, TP_MAX_PITCH);
      }
      if (dzZoom) {
        this.distance = clamp(this.distance + dzZoom * 0.0035, TP_MIN_DIST, maxTpDist);
        if (this._ferryState.active) {
          this._ferryState.targetDistance = this.distance;
        }
      }
    } else if (this.currentRigId === CAMERA_RIGS.FIRST_PERSON) {
      this._fpState.yawOffset = clamp(this._fpState.yawOffset - dx * 0.003, -0.45, 0.45);
      this._fpState.pitchOffset = clamp(this._fpState.pitchOffset - dy * 0.003, -0.25, 0.25);
    } else if (this.currentRigId === CAMERA_RIGS.RENOVATION) {
      this._renoState.yaw -= dx * 0.0055;
      this._renoState.pitch = clamp(this._renoState.pitch + dy * 0.0045, RENO_MIN_PITCH, RENO_MAX_PITCH);
      if (dzZoom) {
        this._renoState.distance = clamp(this._renoState.distance + dzZoom * 0.01, RENO_MIN_DIST, RENO_MAX_DIST);
      }
      this.yaw = this._renoState.yaw;
      this.pitch = this._renoState.pitch;
      this.distance = this._renoState.distance;
      this.clampedDistance = this._renoState.distance;
    } else if (this.currentRigId === CAMERA_RIGS.RELIC) {
      this.rotateArcball(dx, dy);
      if (dzZoom) {
        this._relicDistance = clamp(this._relicDistance + dzZoom * 0.001, RELIC_MIN_DIST, RELIC_MAX_DIST);
        this.overlayCamera.position.set(0, 0, this._relicDistance);
        this.overlayCamera.lookAt(0, 0, 0);
      }
    } else if (this.currentRigId === CAMERA_RIGS.WORLD_MAP) {
      this.applyPanDelta(-dx * 0.025, -dy * 0.025);
      if (dzZoom) {
        this._mapState.distance = clamp(this._mapState.distance + dzZoom * 0.012, MAP_MIN_DIST, MAP_MAX_DIST);
        this.distance = this._mapState.distance;
        this.clampedDistance = this._mapState.distance;
      }
    }
  }

  skip() {
    if (this.currentRigId !== CAMERA_RIGS.CINEMATIC) return false;
    const cine = this._cineState;
    cine.elapsed = cine.duration;
    this._evaluateCinematic(1.0);
    if (!cine.completed) {
      cine.completed = true;
      if (typeof cine.onComplete === 'function') {
        cine.onComplete();
      }
    }
    return true;
  }

  _evaluateCinematic(t) {
    const cine = this._cineState;
    const clampedT = clamp(t, 0, 1);
    if (cine.cameraTrack) {
      cine.cameraTrack.getPoint(clampedT, this._targetPos);
    }
    if (cine.lookAtTrack) {
      cine.lookAtTrack.getPoint(clampedT, this._lookTarget);
    } else {
      this._lookTarget.copy(cine.fallbackLookAt);
    }
    const nextFov = THREE.MathUtils.lerp(cine.startFov, cine.endFov, clampedT);
    if (Math.abs(nextFov - this.activeCamera.fov) > 0.01) {
      this.fov = nextFov;
      this.activeCamera.fov = nextFov;
      this.activeCamera.updateProjectionMatrix();
    }
    this.activeCamera.position.copy(this._targetPos);
    this._m1.lookAt(this._targetPos, this._lookTarget, this._up);
    this._currentQuat.setFromRotationMatrix(this._m1);
    this.activeCamera.quaternion.copy(this._currentQuat);
  }

  _updateThirdPerson(dt, playerPos, cameraColliders, occludableMeshes) {
    const fs = this._ferryState;
    const maxTpDist = fs.active ? FERRY_MAX_DIST : TP_MAX_DIST;
    if (fs.active && dt > 0) {
      const blend = 1 - Math.exp(-6.5 * dt);
      this.pitch = THREE.MathUtils.lerp(this.pitch, fs.targetPitch, blend);
      this.distance = THREE.MathUtils.lerp(this.distance, fs.targetDistance, blend);
      if (typeof fs.followYaw === 'number') {
        let diff = fs.followYaw - this.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.yaw += diff * (1 - Math.exp(-3.2 * dt));
      }
      if (Math.abs(this.fov - fs.targetFov) > 0.05) {
        this.fov = THREE.MathUtils.lerp(this.fov, fs.targetFov, blend);
        this.activeCamera.fov = this.fov;
        this.activeCamera.updateProjectionMatrix();
      }
    }

    const cosY = Math.cos(this.yaw);
    const sinY = Math.sin(this.yaw);

    // Shoulder-offset pivot: right = (cosY, 0, -sinY)
    this._v1.set(
      playerPos.x + cosY * (fs.active ? 0.0 : TP_SHOULDER_X),
      playerPos.y + (fs.active ? 1.15 : TP_SHOULDER_Y),
      playerPos.z - sinY * (fs.active ? 0.0 : TP_SHOULDER_X)
    );

    stepSpringVector3(
      this._pivotSpringPos,
      this._pivotSpringVel,
      this._v1,
      TP_SMOOTH_TIME,
      dt,
      this._v4,
      this._v5
    );

    const cosP = Math.cos(this.pitch);
    const sinP = Math.sin(this.pitch);
    // Direction from pivot toward camera
    this._v2.set(sinY * cosP, sinP, cosY * cosP).normalize();

    let targetDist = this.distance;
    if (!fs.active && Array.isArray(cameraColliders) && cameraColliders.length > 0) {
      const entries = this._colliderCache.sync(cameraColliders);
      if (entries.length > 0) {
        const origin = this._pivotSpringPos;
        this._raycaster.set(origin, this._v2);
        this._raycaster.near = 0.05;
        let minDist = this.distance;
        let minDistSq = minDist * minDist;
        let hasHit = false;
        const ray = this._raycaster.ray;

        for (let i = 0; i < entries.length; i++) {
          const entry = entries[i];
          if (!isEffectivelyVisible(entry.mesh)) continue;
          if (syncEntryWorldBox(entry)) {
            if (!ray.intersectBox(entry.worldBox, this._boxHitVec)) continue;
            if (origin.distanceToSquared(this._boxHitVec) > minDistSq) continue;
          }
          this._raycaster.far = minDist;
          this._hits.length = 0;
          this._raycaster.intersectObject(entry.mesh, false, this._hits);
          for (let h = 0; h < this._hits.length; h++) {
            const dHit = this._hits[h].distance;
            if (dHit < minDist) {
              minDist = dHit;
              minDistSq = minDist * minDist;
              hasHit = true;
            }
          }
        }
        if (hasHit && minDist < this.distance) {
          targetDist = Math.max(WALL_MIN_DIST, minDist - WALL_SKIN_OFFSET);
        }
      }
    }

    const distSmooth = targetDist < this.clampedDistance ? WALL_PULL_IN_TIME : WALL_PUSH_OUT_TIME;
    const stepped = stepSpringScalar(this.clampedDistance, this._distVel, targetDist, distSmooth, dt);
    this.clampedDistance = clamp(stepped.value, WALL_MIN_DIST, maxTpDist);
    this._distVel = stepped.velocity;

    this._targetPos.copy(this._pivotSpringPos).addScaledVector(this._v2, this.clampedDistance);
    this._springPos.copy(this._targetPos);
    this.activeCamera.position.copy(this._targetPos);

    this._lookTarget.copy(this._pivotSpringPos);
    this._m1.lookAt(this._targetPos, this._lookTarget, this._up);
    this._targetQuat.setFromRotationMatrix(this._m1);

    const alpha = dt <= 0 ? 1 : 1 - Math.exp(-TP_ROT_LAMBDA * dt);
    this._currentQuat.slerp(this._targetQuat, alpha);
    this.activeCamera.quaternion.copy(this._currentQuat);

    this.occluderFade.update(dt, this.activeCamera, playerPos, occludableMeshes);
  }

  _updateFirstPerson(dt, playerAnchor) {
    if (playerAnchor && this._hiddenAnchor !== playerAnchor) {
      this._restoreHiddenAnchor();
      this._savedAnchorVisible = playerAnchor.visible;
      this._hiddenAnchor = playerAnchor;
      playerAnchor.visible = false;
    } else if (playerAnchor) {
      playerAnchor.visible = false;
    }

    const fp = this._fpState;
    fp.elapsed = Math.min(fp.duration, fp.elapsed + dt);
    const linearT = fp.duration > 0 ? fp.elapsed / fp.duration : 1;
    const t = cubicInOut(linearT);
    const omt = 1 - t;

    // Cubic Bezier evaluation into _targetPos
    this._targetPos
      .copy(fp.startPos).multiplyScalar(omt * omt * omt)
      .addScaledVector(fp.ctrl1, 3 * omt * omt * t)
      .addScaledVector(fp.ctrl2, 3 * omt * t * t)
      .addScaledVector(fp.endPos, t * t * t);

    this._lookTarget.lerpVectors(fp.startLookAt, fp.endLookAt, t);
    this.activeCamera.position.copy(this._targetPos);
    this._m1.lookAt(this._targetPos, this._lookTarget, this._up);
    this._targetQuat.setFromRotationMatrix(this._m1);

    if (fp.yawOffset !== 0 || fp.pitchOffset !== 0) {
      this._q1.setFromAxisAngle(this._axisY, fp.yawOffset);
      this._q2.setFromAxisAngle(this._axisX, fp.pitchOffset);
      this._targetQuat.multiply(this._q1).multiply(this._q2);
    }

    this._currentQuat.copy(this._targetQuat);
    this.activeCamera.quaternion.copy(this._currentQuat);
  }

  _updateRenovation(dt) {
    const r = this._renoState;
    const cosP = Math.cos(r.pitch);
    const sinP = Math.sin(r.pitch);
    const sinY = Math.sin(r.yaw);
    const cosY = Math.cos(r.yaw);

    this._v1.set(sinY * cosP, sinP, cosY * cosP).normalize();
    this._targetPos.copy(r.panTarget).addScaledVector(this._v1, r.distance);

    stepSpringVector3(this._springPos, this._springVel, this._targetPos, 0.08, dt, this._v4, this._v5);
    this.activeCamera.position.copy(this._springPos);

    this._m1.lookAt(this._springPos, r.panTarget, this._up);
    this._targetQuat.setFromRotationMatrix(this._m1);
    const alpha = dt <= 0 ? 1 : 1 - Math.exp(-16 * dt);
    this._currentQuat.slerp(this._targetQuat, alpha);
    this.activeCamera.quaternion.copy(this._currentQuat);

    if (this.renderer && this.renderer.clippingPlanes !== this.clippingPlanes) {
      this.renderer.clippingPlanes = this.clippingPlanes;
    }
  }

  _updateRelic() {
    this.overlayCamera.position.set(0, 0, this._relicDistance);
    this.overlayCamera.lookAt(0, 0, 0);
  }

  _updateCinematic(dt, playerPos) {
    const cine = this._cineState;
    if (cine.needsPlayerFallback && playerPos) {
      cine.needsPlayerFallback = false;
      cine.cameraTrack = new THREE.CatmullRomCurve3([
        new THREE.Vector3(playerPos.x + 2.5, playerPos.y + 2.2, playerPos.z + 3.5),
        new THREE.Vector3(playerPos.x - 1.5, playerPos.y + 1.8, playerPos.z + 2.8),
      ]);
      cine.fallbackLookAt.set(playerPos.x, playerPos.y + 1.35, playerPos.z);
    }

    cine.elapsed = Math.min(cine.duration, cine.elapsed + dt);
    const t = cine.duration > 0 ? cine.elapsed / cine.duration : 1;
    this._evaluateCinematic(t);

    if (t >= 1 && !cine.completed) {
      cine.completed = true;
      if (typeof cine.onComplete === 'function') {
        cine.onComplete();
      }
    }
  }

  _updateWorldMap(dt) {
    const m = this._mapState;
    const cosP = Math.cos(m.pitch);
    const sinP = Math.sin(m.pitch);
    const sinY = Math.sin(m.yaw);
    const cosY = Math.cos(m.yaw);

    this._v1.set(sinY * cosP, sinP, cosY * cosP).normalize();
    this._targetPos.copy(m.target).addScaledVector(this._v1, m.distance);

    stepSpringVector3(this._springPos, this._springVel, this._targetPos, 0.12, dt, this._v4, this._v5);
    this.activeCamera.position.copy(this._springPos);

    this._m1.lookAt(this._springPos, m.target, this._up);
    this._targetQuat.setFromRotationMatrix(this._m1);
    const alpha = dt <= 0 ? 1 : 1 - Math.exp(-14 * dt);
    this._currentQuat.slerp(this._targetQuat, alpha);
    this.activeCamera.quaternion.copy(this._currentQuat);
  }

  update(dt, playerAnchor = null, cameraColliders = [], occludableMeshes = []) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const playerPos = playerAnchor ? (playerAnchor.position || playerAnchor) : this._v3.set(0, 0, 0);

    if (this.currentRigId !== CAMERA_RIGS.FIRST_PERSON && this._hiddenAnchor) {
      this._restoreHiddenAnchor();
    }

    switch (this.currentRigId) {
      case CAMERA_RIGS.THIRD_PERSON:
        this._updateThirdPerson(safeDt, playerPos, cameraColliders, occludableMeshes);
        break;
      case CAMERA_RIGS.FIRST_PERSON:
        this._updateFirstPerson(safeDt, playerAnchor);
        break;
      case CAMERA_RIGS.RENOVATION:
        this._updateRenovation(safeDt);
        break;
      case CAMERA_RIGS.RELIC:
        this._updateRelic();
        break;
      case CAMERA_RIGS.CINEMATIC:
        this._updateCinematic(safeDt, playerPos);
        break;
      case CAMERA_RIGS.WORLD_MAP:
        this._updateWorldMap(safeDt);
        break;
      default:
        this._updateThirdPerson(safeDt, playerPos, cameraColliders, occludableMeshes);
        break;
    }

    this.activeCamera.updateMatrixWorld();
    return this.activeCamera;
  }

  onResize(aspect) {
    const validAspect = aspect > 0 ? aspect : 16 / 9;
    this.activeCamera.aspect = validAspect;
    this.activeCamera.updateProjectionMatrix();
  }

  getState() {
    return {
      rigId: this.currentRigId,
      fov: this.activeCamera.fov,
      distance: this.distance,
      clampedDistance: this.clampedDistance,
      yaw: this.yaw,
      pitch: this.pitch,
      pitchDeg: Number((this.pitch / DEG2RAD).toFixed(2)),
      riverFerryMode: Boolean(this._ferryState.active),
      fadedCount: this.occluderFade.getFadedCount(),
      stackDepth: this.rigStack.length,
    };
  }

  dispose() {
    this._restoreHiddenAnchor();
    this._clearClippingPlanes();
    this.occluderFade.dispose();
    this._colliderCache.clear();
    this.rigStack.length = 0;
  }
}
