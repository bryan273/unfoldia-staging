// Stable slugs are also the wire identifiers. Preview cards are never playable URLs.
export const CAMPAIGNS = {
  seowon: {
    id: 'seowon', number: 1, title: 'Rooftop Escape · Seowon High',
    setting: 'Seoul 2026', difficulty: 'standard', floors: 6, destination: 'Rooftop',
    holdSeconds: 15, weapons: ['fists', 'melee', 'pistol'], tools: ['flashlight', 'flare', 'medkit'],
  },
  jiangshi: {
    id: 'jiangshi', number: 2, title: 'Ghost Wedding at Paper Sedan Ferry · 湘西夜渡 · 纸轿冥婚',
    setting: 'Western Hunan · Ghost Festival', difficulty: 'hard', zones: 5,
    topology: 'open-village', logicalFloors: 1, districts: 5, saveVersion: 2,
    destination: 'Ancestral River Ferry', victoryMode: 'ritual-crossing',
    weapons: ['fists', 'dao', 'crossbow', 'huochong', 'luopan', 'bell', 'rice'], tools: ['lantern', 'firecracker', 'salve'],
    breathHoldHiding: true, customBuilderHook: true,
  },
};

export function resolveMapId(value = new URLSearchParams(globalThis.location?.search).get('map')) {
  return ['crimson', 'ancient', 'jiangshi'].includes(String(value).trim().toLowerCase()) ? 'jiangshi' : 'seowon';
}

// Map modules can register during module evaluation, before the first run.
const builders = new Map();
export function registerCampaignBuilder(id, build) {
  if (!CAMPAIGNS[id]?.customBuilderHook || typeof build !== 'function') throw new TypeError('Invalid campaign builder');
  builders.set(id, build);
}
export const campaignBuilder = id => builders.get(id);

export const COMING_SOON_CAMPAIGNS = [
  {
    id: 'black_ferry', difficulty: 'hard',
    theme: { setting: 'Jeju Strait', weather: 'sea fog', accent: '#69c4be', sound: 'foghorn' },
    title: { en: 'Black Ferry · Jeju Fog', zh: '黑色渡轮 · 济州迷雾', vi: 'Phà Đen · Sương mù Jeju', id: 'Feri Hitam · Kabut Jeju' },
    hook: {
      en: 'The ferry docked empty. Below deck, someone is still ringing the dinner bell.',
      zh: '渡轮空无一人地靠岸了。甲板下，却还有人在摇晚餐铃。',
      vi: 'Phà cập bến không một bóng người. Dưới boong, ai đó vẫn đang rung chuông báo cơm.',
      id: 'Feri merapat tanpa penumpang. Di bawah dek, seseorang masih membunyikan bel makan malam.',
    },
  },
  {
    id: 'last_train', difficulty: 'extreme',
    theme: { setting: 'Seoul subway', weather: 'flooded tunnels', accent: '#ff974d', sound: 'brake squeal' },
    title: { en: 'Last Train · Line 4 Deep Metro', zh: '末班列车 · 地底四号线', vi: 'Chuyến tàu cuối · Tuyến ngầm số 4', id: 'Kereta Terakhir · Bawah Tanah Jalur 4' },
    hook: {
      en: 'The lights go out between stations. Each time they return, the crowd is one carriage closer.',
      zh: '两站之间，灯光熄灭。每次亮起，人群就逼近一节车厢。',
      vi: 'Đèn tắt giữa hai ga. Mỗi lần đèn sáng lại, đám đông tiến gần thêm một toa.',
      id: 'Lampu padam di antara dua stasiun. Tiap kali menyala, kerumunan itu maju satu gerbong.',
    },
  },
  {
    id: 'white_pine', difficulty: 'standard',
    theme: { setting: 'Gangwon mountains', weather: 'blizzard', accent: '#bacfe6', sound: 'ward intercom' },
    title: { en: 'White Pine Sanatorium · Gangwon', zh: '白松疗养院 · 江原道', vi: 'Viện điều dưỡng Thông Trắng · Gangwon', id: 'Sanatorium Pinus Putih · Gangwon' },
    hook: {
      en: 'Fresh tracks cross the snow to the sealed ward. The intercom calls you by name.',
      zh: '雪地上的新脚印通往封闭病房。广播里响起了你的名字。',
      vi: 'Dấu chân mới trên tuyết dẫn đến khu bệnh bị niêm phong. Loa nội bộ gọi tên bạn.',
      id: 'Jejak baru di salju menuju bangsal tersegel. Suara di pengeras memanggil namamu.',
    },
  },
];
