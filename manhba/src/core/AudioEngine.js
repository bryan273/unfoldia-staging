/**
 * AudioEngine
 * WebAudio SFX synthesis, optional bundled CC0 ambient/SFX buffer playback (< 3 MB),
 * region ambient crossfader, and persistent Settings GainNode control.
 */

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/core/AudioEngine',
  phase: 'VS-M1 / P0-PILOT',
  responsibility: 'WebAudio GainNode routing, procedural tactile SFX, and region ambient playback',
});

const SETTINGS_STORAGE_KEY = 'TSQ-V3/settings';

export const DEFAULT_BUNDLED_AUDIO_MANIFEST = Object.freeze({
  reg_11_inn: './assets/audio/inn_hearth_ambience.ogg',
  reg_11b_herbgarden: './assets/audio/inn_hearth_ambience.ogg',
  sfxInteract: './assets/audio/sfx_porcelain_ting.ogg',
  sfxSeal: './assets/audio/sfx_porcelain_ting.ogg',
  sfxScroll: './assets/audio/sfx_scroll_page.ogg',
});

function clamp01(v, fb = 0.75) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fb;
  return Math.max(0, Math.min(1, n));
}

export class AudioEngine {
  constructor({ ambientManifest = null } = {}) {
    this.ctx = null;
    this.masterGain = null;
    this.ambientGain = null;
    this.sfxGain = null;

    this.muted = false;
    this.masterVolume = 0.75;
    this.ambientVolume = 0.65;
    this.activeRegionId = null;

    // Bundled local Public Domain / CC0 audio asset map (< 3 MB total in assets/audio/)
    this.ambientManifest = ambientManifest || { ...DEFAULT_BUNDLED_AUDIO_MANIFEST };
    this._bufferCache = new Map();
    this._loadingPromises = new Map();
    this._activeAmbientSource = null;
    this._activeAmbientFilter = null;
    this._activeAmbientMode = 'none'; // 'none' | 'procedural' | 'buffer'
    this._unsubs = [];
    this._eventLog = [];

    this._hydrateFromStorage();
  }

  _hydrateFromStorage() {
    try {
      const raw = globalThis.localStorage?.getItem?.(SETTINGS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      if (typeof parsed.muted === 'boolean') this.muted = parsed.muted;
      if (parsed.masterVolume !== undefined) this.masterVolume = clamp01(parsed.masterVolume, 0.75);
      if (parsed.ambientVolume !== undefined) this.ambientVolume = clamp01(parsed.ambientVolume, 0.65);
    } catch {
      // Ignore restricted storage environments
    }
  }

  setAssetManifest(manifest = {}) {
    if (manifest && typeof manifest === 'object') {
      this.ambientManifest = { ...this.ambientManifest, ...manifest };
    }
    return this;
  }

  attachEventBus(eventBus) {
    for (const u of this._unsubs) u?.();
    this._unsubs = [];
    if (!eventBus || typeof eventBus.on !== 'function') return this;

    this._unsubs.push(
      eventBus.on('region:entered', (evt) => {
        const rid = evt?.regionId;
        if (rid) this.setRegionAmbient(rid);
      }),
      eventBus.on('interaction:trigger', (evt) => {
        const act = evt?.actionId || '';
        if (act === 'story_b2_kneel_cat' || act === 'story_b2_mirror_bell') {
          this.playCatBellChime();
        } else {
          this.playWoodTap();
        }
      }),
      eventBus.on('ui:dialogue-choice', () => {
        this.playSealClick();
      }),
      eventBus.on('ui:context-changed', (evt) => {
        if (evt?.contextId && evt.contextId !== 'EXPLORATION_HUD') {
          this.playScrollOpen();
        }
      })
    );
    return this;
  }

  _recordEvent(type, detail = {}) {
    this._eventLog.push({
      type,
      atMs: typeof performance !== 'undefined' ? Number(performance.now().toFixed(1)) : Date.now(),
      muted: this.muted,
      masterVolume: this.masterVolume,
      ambientVolume: this.ambientVolume,
      ...detail,
    });
    if (this._eventLog.length > 80) {
      this._eventLog.shift();
    }
  }

  unlock() {
    if (typeof window === 'undefined') return false;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.ambientGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.ambientGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this._syncGainsImmediate();
      this._recordEvent('unlocked', { state: this.ctx.state });
    }

    if (this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
      this.ctx.resume().catch(() => {});
    }

    if (this.activeRegionId && this._activeAmbientMode === 'none') {
      this._startAmbientForRegion(this.activeRegionId);
    }
    // Pre-decode short interaction buffers in background for zero-latency playback
    if (this.ambientManifest?.sfxInteract) this._loadAudioBuffer(this.ambientManifest.sfxInteract);
    if (this.ambientManifest?.sfxScroll) this._loadAudioBuffer(this.ambientManifest.sfxScroll);
    return true;
  }

  _syncGainsImmediate() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const targetMaster = this.muted ? 0 : this.masterVolume;
    this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.025);
    if (this.ambientGain) {
      this.ambientGain.gain.setTargetAtTime(this.ambientVolume, now, 0.035);
    }
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(0.85, now, 0.02);
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this._syncGainsImmediate();
    this._recordEvent('mute-changed', { muted: this.muted });
    return this.muted;
  }

  setMasterVolume(vol) {
    this.masterVolume = clamp01(vol, this.masterVolume);
    this._syncGainsImmediate();
    this._recordEvent('master-volume-changed', { masterVolume: this.masterVolume });
    return this.masterVolume;
  }

  setAmbientVolume(vol) {
    this.ambientVolume = clamp01(vol, this.ambientVolume);
    this._syncGainsImmediate();
    this._recordEvent('ambient-volume-changed', { ambientVolume: this.ambientVolume });
    return this.ambientVolume;
  }

  async _loadAudioBuffer(url) {
    if (!url || !this.ctx || typeof fetch !== 'function') return null;
    if (this._bufferCache.has(url)) return this._bufferCache.get(url);
    if (this._loadingPromises.has(url)) return this._loadingPromises.get(url);

    const p = (async () => {
      try {
        const resp = await fetch(url);
        if (!resp.ok) return null;
        const ab = await resp.arrayBuffer();
        const decoded = await this.ctx.decodeAudioData(ab);
        this._bufferCache.set(url, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this._loadingPromises.delete(url);
      }
    })();
    this._loadingPromises.set(url, p);
    return p;
  }

  _stopActiveAmbient() {
    if (this._activeAmbientSource) {
      try {
        this._activeAmbientSource.stop();
        this._activeAmbientSource.disconnect();
      } catch {
        // Ignore stopped source
      }
      this._activeAmbientSource = null;
    }
    if (this._activeAmbientFilter) {
      try {
        this._activeAmbientFilter.disconnect();
      } catch {
        // Ignore disconnected filter
      }
      this._activeAmbientFilter = null;
    }
    this._activeAmbientMode = 'none';
  }

  async _startAmbientForRegion(regionId) {
    if (!this.ctx || !this.ambientGain) return;
    this._stopActiveAmbient();

    const mappedUrl = this.ambientManifest?.[regionId] || this.ambientManifest?.defaultAmbient || null;
    if (mappedUrl) {
      const buf = await this._loadAudioBuffer(mappedUrl);
      if (buf && this.ctx && this.activeRegionId === regionId) {
        this._stopActiveAmbient();
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const trimGain = this.ctx.createGain();
        trimGain.gain.setValueAtTime(0.001, this.ctx.currentTime);
        trimGain.gain.linearRampToValueAtTime(0.42, this.ctx.currentTime + 1.2);
        src.connect(trimGain);
        trimGain.connect(this.ambientGain);
        src.start(0);
        this._activeAmbientSource = src;
        this._activeAmbientFilter = trimGain;
        this._activeAmbientMode = 'buffer';
        this._recordEvent('ambient-buffer-started', { regionId, url: mappedUrl, durationSec: Number(buf.duration.toFixed(2)) });
        return;
      }
    }

    // Procedural warm nocturnal wood-hall room tone (Checkpoint B & zero-asset fallback)
    const sampleRate = this.ctx.sampleRate || 44100;
    const len = sampleRate * 3;
    const noiseBuf = this.ctx.createBuffer(1, len, sampleRate);
    const data = noiseBuf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      // Smooth brown-noise integration + subtle crossfade seam
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.018 * white) / 1.018;
      const fadeEnv = i < 2048 ? i / 2048 : (i > len - 2048 ? (len - i) / 2048 : 1.0);
      data[i] = lastOut * 0.35 * fadeEnv;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(regionId === 'reg_06_wangchuan' ? 320 : 235, this.ctx.currentTime);
    filter.Q.setValueAtTime(0.7, this.ctx.currentTime);

    const roomTrim = this.ctx.createGain();
    roomTrim.gain.setValueAtTime(0.08, this.ctx.currentTime);

    src.connect(filter);
    filter.connect(roomTrim);
    roomTrim.connect(this.ambientGain);
    src.start(0);

    this._activeAmbientSource = src;
    this._activeAmbientFilter = filter;
    this._activeAmbientMode = 'procedural';
    this._recordEvent('ambient-procedural-started', { regionId });
  }

  setRegionAmbient(regionId) {
    const prev = this.activeRegionId;
    this.activeRegionId = regionId;
    if (this.ctx && (prev !== regionId || this._activeAmbientMode === 'none')) {
      this._startAmbientForRegion(regionId);
    }
  }

  async _tryPlayBundledSfx(key, gainLevel = 0.45) {
    const url = this.ambientManifest?.[key];
    if (!url || !this.ctx || !this.sfxGain) return false;
    const buf = await this._loadAudioBuffer(url);
    if (!buf || !this.ctx || !this.sfxGain) return false;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainLevel, this.ctx.currentTime);
    src.connect(g);
    g.connect(this.sfxGain);
    src.start(0);
    this._recordEvent('sfx-buffer', { key, url });
    return true;
  }

  playChime(freq = 528, durationSec = 0.18) {
    this.unlock();
    if (this.muted || !this.ctx || !this.masterGain) return;
    const outNode = this.sfxGain || this.masterGain;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.992, now + durationSec);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    osc.connect(gain);
    gain.connect(outNode);
    osc.start(now);
    osc.stop(now + durationSec);
    this._recordEvent('sfx-chime', { freq });
  }

  playWoodTap() {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    if (this.ambientManifest?.sfxInteract) {
      this._tryPlayBundledSfx('sfxInteract', 0.42);
      return;
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(290, now);
    osc.frequency.exponentialRampToValueAtTime(135, now + 0.065);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.075);
    this._recordEvent('sfx-wood-tap');
  }

  playSealClick() {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    if (this.ambientManifest?.sfxSeal) {
      this._tryPlayBundledSfx('sfxSeal', 0.46);
      return;
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.setValueAtTime(587.33, now + 0.035);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.145);
    this._recordEvent('sfx-seal-click');
  }

  playScrollOpen() {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    if (this.ambientManifest?.sfxScroll && this._bufferCache.has(this.ambientManifest.sfxScroll)) {
      this._tryPlayBundledSfx('sfxScroll', 0.36);
      return;
    }
    if (this.ambientManifest?.sfxScroll) {
      this._loadAudioBuffer(this.ambientManifest.sfxScroll);
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(330, now);
    osc.frequency.exponentialRampToValueAtTime(392, now + 0.11);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.125);
    this._recordEvent('sfx-scroll-open');
  }

  playCatBellChime() {
    // Characteristic Case 16 chipped bronze bell: "tach... khuc" (bright strike damped into muffled thud)
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const g1 = this.ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(1180, now);
    g1.gain.setValueAtTime(0.10, now);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc1.connect(g1);
    g1.connect(this.sfxGain);
    osc1.start(now);
    osc1.stop(now + 0.06);

    const osc2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(320, now + 0.075);
    osc2.frequency.exponentialRampToValueAtTime(180, now + 0.135);
    g2.gain.setValueAtTime(0.08, now + 0.075);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc2.connect(g2);
    g2.connect(this.sfxGain);
    osc2.start(now + 0.075);
    osc2.stop(now + 0.145);
    this._recordEvent('sfx-cat-chipped-bell');
  }

  getState() {
    return {
      unlocked: Boolean(this.ctx),
      contextState: this.ctx?.state || 'uninitialized',
      muted: this.muted,
      masterVolume: this.masterVolume,
      ambientVolume: this.ambientVolume,
      masterGainValue: this.masterGain ? Number(this.masterGain.gain.value.toFixed(3)) : null,
      ambientGainValue: this.ambientGain ? Number(this.ambientGain.gain.value.toFixed(3)) : null,
      activeRegionId: this.activeRegionId,
      activeAmbientMode: this._activeAmbientMode,
      loadedBuffers: Array.from(this._bufferCache.keys()),
      recentEvents: this._eventLog.slice(-12),
    };
  }

  dispose() {
    for (const u of this._unsubs) u?.();
    this._unsubs = [];
    this._stopActiveAmbient();
    this._bufferCache.clear();
    if (this.ctx && typeof this.ctx.close === 'function') {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this.masterGain = null;
    this.ambientGain = null;
    this.sfxGain = null;
  }
}
