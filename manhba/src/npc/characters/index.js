/**
 * src/npc/characters/index.js
 * Unified registry, runtime VFX attachment, Assistant V3 upgrade helper,
 * Non-Clone audit helpers, and 4-language I18N_ENTRIES for V3 characters.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';

export {
  V3_CHARACTER_IDS,
  QUY_THAN_IDS,
  QUY_THAN_SPECS,
  MAX_CHAR_VRAM_MB,
  MAX_CHAR_DRAW_CALLS,
  getCharacterSpec,
} from './QuyThanSpecs.js';

export {
  CharacterVFXInstance,
  attachCharacterVFX,
  getCharacterVfxConfig,
} from './CharacterVFX.js';

export {
  computeCharacterSignature,
  compareCharactersNonClone,
  auditAllQuyThanNonClone,
} from './NonCloneAudit.js';

import { QUY_THAN_SPECS, getCharacterSpec } from './QuyThanSpecs.js';
import { attachCharacterVFX } from './CharacterVFX.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/npc/characters',
  phase: 'VS-M4',
  responsibility: 'Independent Quy Than & Manh Ba V3 specs, VFX emitters, Non-Clone audit, and Assistant V3 runtime upgrades',
});

export function getCharacterManifestMeta(charId) {
  const spec = getCharacterSpec(charId);
  if (!spec) return null;
  return {
    id: spec.id,
    file: spec.file,
    displayName: spec.displayName,
    preserveScale: spec.preserveScale,
    bodyHeight: spec.bodyHeight,
    totalHeight: spec.totalHeight,
    hairPreset: spec.hairPreset,
    noBlink: spec.noBlink,
    vfxId: spec.vfxId,
  };
}

/**
 * Runtime V3 upgrade helper for B.glb (Assistant) or meng_po_v3.glb:
 * Attaches the red-thread jade pendant ("ngoc boi chi do") on the waist/pelvis
 * and subtle celadon-incense/soul-lantern glow without mutating source GLBs
 * or altering BoneTrackMapper/AnimationController/SpringBoneSolver/FacialController compatibility.
 */
export function upgradeAssistantV3(root, options = {}) {
  if (!root) return null;
  const {
    variant = 'assistant',
    attachVfx = true,
  } = options;

  root.userData = root.userData || {};
  if (root.userData.v3Upgraded) {
    return root.userData.v3Upgraded;
  }

  let pelvisBone = null;
  let handRBone = null;
  root.traverse((node) => {
    if (!pelvisBone && node.name === 'pelvis') pelvisBone = node;
    if (!handRBone && (node.name === 'socket_prop_r' || node.name === 'hand_r')) handRBone = node;
  });

  const attachments = new THREE.Group();
  attachments.name = variant === 'meng_po_v3' ? 'MengPoV3_Attachments' : 'AssistantV3_Attachments';

  const jadeGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.008, 12);
  const jadeMat = new THREE.MeshStandardMaterial({
    color: 0x4da69b,
    emissive: 0x20544e,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.1,
  });
  const jadeMesh = new THREE.Mesh(jadeGeo, jadeMat);
  jadeMesh.name = 'V3_JadePendant';
  jadeMesh.rotation.x = Math.PI / 2;

  const cordGeo = new THREE.CylinderGeometry(0.003, 0.003, 0.055, 6);
  const cordMat = new THREE.MeshStandardMaterial({
    color: 0xa62420,
    roughness: 0.7,
    metalness: 0.0,
  });
  const cordMesh = new THREE.Mesh(cordGeo, cordMat);
  cordMesh.name = 'V3_RedThreadCord';
  cordMesh.position.set(0, 0.032, 0);

  const pendantGroup = new THREE.Group();
  pendantGroup.name = 'V3_RedThreadJadePendant';
  pendantGroup.add(cordMesh);
  pendantGroup.add(jadeMesh);
  pendantGroup.position.set(0.11, -0.05, 0.08);

  if (pelvisBone) {
    pelvisBone.add(pendantGroup);
  } else {
    attachments.add(pendantGroup);
    root.add(attachments);
  }

  let vfxHandle = null;
  if (attachVfx) {
    vfxHandle = attachCharacterVFX(root, variant === 'meng_po_v3' ? 'meng_po_v3' : 'meng_po_v3');
  }

  const handle = {
    variant,
    pendantGroup,
    vfx: vfxHandle,
    dispose() {
      if (pendantGroup.parent) pendantGroup.parent.remove(pendantGroup);
      if (attachments.parent) attachments.parent.remove(attachments);
      jadeGeo.dispose();
      jadeMat.dispose();
      cordGeo.dispose();
      cordMat.dispose();
      if (vfxHandle) vfxHandle.dispose();
      delete root.userData.v3Upgraded;
    },
  };

  root.userData.v3Upgraded = handle;
  return handle;
}

export const I18N_ENTRIES = Object.freeze({
  char_hei_wuchang_name: Object.freeze({
    section: '6.3',
    tier: 'ui',
    vi: 'Hắc Vô Thường (Phạm Vô Cứu)',
    'zh-CN': '黑无常（范无救）',
    en: 'Hei Wuchang (Fan Wujiu)',
    id: 'Hei Wuchang (Fan Wujiu)',
  }),
  char_bai_wuchang_name: Object.freeze({
    section: '6.3',
    tier: 'ui',
    vi: 'Bạch Vô Thường (Tạ Tất An)',
    'zh-CN': '白无常（谢必安）',
    en: "Bai Wuchang (Xie Bi'an)",
    id: "Bai Wuchang (Xie Bi'an)",
  }),
  char_niu_tou_name: Object.freeze({
    section: '6.3',
    tier: 'ui',
    vi: 'Ngưu Đầu (A Bàng)',
    'zh-CN': '牛头（阿傍）',
    en: 'Niu Tou (Ox-Head Warden)',
    id: 'Niu Tou (Penjaga Kepala Kerbau)',
  }),
  char_ma_mian_name: Object.freeze({
    section: '6.3',
    tier: 'ui',
    vi: 'Mã Diện (La Sát)',
    'zh-CN': '马面（罗刹）',
    en: 'Ma Mian (Horse-Face Sentinel)',
    id: 'Ma Mian (Pengawal Kepala Kuda)',
  }),
  char_meng_po_v3_name: Object.freeze({
    section: '6.3',
    tier: 'ui',
    vi: 'Mạnh Bà (Tam Sinh Quán)',
    'zh-CN': '孟婆（三生客栈）',
    en: 'Meng Po (Mistress of Sansheng Inn)',
    id: 'Meng Po (Nyonya Penginapan Sansheng)',
  }),
  viewer_non_clone_pass: Object.freeze({
    section: '6.4',
    tier: 'ui',
    vi: 'Kiểm định Độc lập Non-Clone: ĐẠT',
    'zh-CN': '独立模型校验：通过',
    en: 'Non-Clone Check: PASS',
    id: 'Pemeriksaan Non-Clone: LULUS',
  }),
  viewer_non_clone_fail: Object.freeze({
    section: '6.4',
    tier: 'ui',
    vi: 'Kiểm định Độc lập Non-Clone: LỖI',
    'zh-CN': '独立模型校验：失败',
    en: 'Non-Clone Check: FAIL',
    id: 'Pemeriksaan Non-Clone: GAGAL',
  }),
});

