import {drawStairs} from './last-stair.js';
// Seowon's evacuation plan uses the rooms and doorways generated for this run.
// It reads the mission state without changing objectives, interactions or saves.
export function installSchoolText(i18n) {
  const copy = {
    en: {
      school_show: 'Show route', school_hide: 'Hide route',
      school_map: 'Floor map', school_hold: 'Hold', school_you: 'You', school_next: 'Next stop', school_mouse: 'Mouse',
      school_plan: 'Escape plan', school_move: 'Move', school_look: 'Look', school_use: 'Interact',
      school_controls: 'Controls', school_closer: 'Move closer until an action appears.',
      school_here: 'Reception', school_closet: 'Janitor closet', school_exit: 'Back to the hall',
      school_desk: 'Take the flashlight at reception.',
      school_library: 'Get the crowbar in the library closet.',
      school_light: 'The exits are sealed. Get to the roof before midnight.',
      school_day: 'The helper-bots are loose. Meet the rescue drone on the roof at midnight.',
      school_get: 'Press E at the desk. Use F to switch the light on or off.',
      school_enter: 'Follow the hall to the library. Press E to open its door.',
      school_inside: 'Enter the library and find the boarded closet.',
      school_boards: 'At the closet door, tap Q three times to break the boards.',
      school_open: 'The boards are gone. Press E to open the closet.',
      school_item: 'Step inside. Press E to take the crowbar.',
      school_stairs: 'Follow the green signs to the stairs. Go up one flight.',
      school_gate: 'At the gate on Floor 1, hold Q until the bar fills.',
      school_first: 'Flashlight secured. The stair gate is boarded up.',
      school_after: 'The way up is through the east stairwell.',
    },
    id: {
      school_show: 'Arah', school_hide: 'Tutup arah',
      school_map: 'Denah lantai', school_hold: 'Tahan', school_you: 'Kamu', school_next: 'Tujuan berikutnya', school_mouse: 'Mouse',
      school_plan: 'Rute evakuasi', school_move: 'Bergerak', school_look: 'Lihat sekitar', school_use: 'Interaksi',
      school_controls: 'Kontrol', school_closer: 'Mendekatlah sampai petunjuk tindakan muncul.',
      school_here: 'Resepsionis', school_closet: 'Gudang', school_exit: 'Kembali ke lorong',
      school_desk: 'Ambil senter di meja resepsionis.',
      school_library: 'Ambil linggis di gudang perpustakaan.',
      school_light: 'Semua pintu keluar terkunci. Capai atap sebelum tengah malam.',
      school_day: 'Robot lepas kendali. Temui drone penyelamat di atap tengah malam nanti.',
      school_get: 'Tekan E di dekat meja. Tekan F untuk menyalakan atau mematikan senter.',
      school_enter: 'Susuri lorong ke perpustakaan. Tekan E untuk membuka pintu.',
      school_inside: 'Masuk ke perpustakaan dan cari pintu gudang berpalang.',
      school_boards: 'Di depan gudang, tekan Q tiga kali untuk mematahkan papan.',
      school_open: 'Papan sudah lepas. Tekan E untuk membuka pintu gudang.',
      school_item: 'Masuk ke gudang. Tekan E untuk mengambil linggis.',
      school_stairs: 'Ikuti tanda hijau ke tangga. Naik satu lantai.',
      school_gate: 'Di gerbang lantai 1, tahan Q sampai indikator penuh.',
      school_first: 'Senter didapat. Gerbang tangga terhalang papan.',
      school_after: 'Jalur ke atas melalui tangga timur.',
    },
    zh: {
      school_show: '显示路线', school_hide: '隐藏路线',
      school_map: '楼层地图', school_hold: '按住', school_you: '你的位置', school_next: '下一站', school_mouse: '鼠标',
      school_plan: '逃生路线', school_move: '移动', school_look: '环顾', school_use: '互动',
      school_controls: '操作说明', school_closer: '再靠近一点，直到出现操作提示。',
      school_here: '前台', school_closet: '杂物间', school_exit: '返回走廊',
      school_desk: '拿起前台的手电筒。',
      school_library: '去图书馆的杂物间拿撬棍。',
      school_light: '出口已封。午夜前赶到天台。',
      school_day: '助手机器人失控了。午夜到天台与救援无人机汇合。',
      school_get: '在前台按 E 拾取，按 F 开关手电筒。',
      school_enter: '沿走廊找到图书馆，按 E 开门。',
      school_inside: '进入图书馆，找到钉着木板的杂物间。',
      school_boards: '靠近杂物间的门，按三次 Q 踹掉木板。',
      school_open: '木板掉了，按 E 打开杂物间的门。',
      school_item: '走进杂物间，按 E 拿起撬棍。',
      school_stairs: '沿绿色标志找到楼梯，往上走一层。',
      school_gate: '靠近一楼楼梯闸门，按住 Q 直到进度条充满。',
      school_first: '拿到了手电筒。楼梯闸门被木板封住了。',
      school_after: '沿东侧楼梯上楼。',
    },
    vi: {
      school_show: 'Chỉ đường', school_hide: 'Tắt chỉ đường',
      school_map: 'Sơ đồ tầng', school_hold: 'Giữ', school_you: 'Bạn', school_next: 'Điểm tiếp theo', school_mouse: 'Chuột',
      school_plan: 'Lộ trình thoát hiểm', school_move: 'Di chuyển', school_look: 'Quan sát', school_use: 'Tương tác',
      school_controls: 'Điều khiển', school_closer: 'Đến gần hơn cho đến khi thấy hướng dẫn tương tác.',
      school_here: 'Lễ tân', school_closet: 'Kho dụng cụ', school_exit: 'Trở lại hành lang',
      school_desk: 'Lấy đèn pin ở quầy lễ tân.',
      school_library: 'Lấy xà beng ở kho dụng cụ trong thư viện.',
      school_light: 'Các lối ra đã bị khóa. Hãy lên sân thượng trước nửa đêm.',
      school_day: 'Robot trợ lý mất kiểm soát. Gặp máy bay cứu hộ trên sân thượng lúc nửa đêm.',
      school_get: 'Nhấn E ở quầy để nhặt đèn. Nhấn F để bật hoặc tắt.',
      school_enter: 'Đi dọc hành lang đến thư viện. Nhấn E để mở cửa.',
      school_inside: 'Vào thư viện và tìm cửa kho bị đóng ván.',
      school_boards: 'Đến sát cửa kho, nhấn Q ba lần để phá ván.',
      school_open: 'Ván đã bung. Nhấn E để mở cửa kho.',
      school_item: 'Vào trong. Nhấn E để lấy xà beng.',
      school_stairs: 'Đi theo biển màu xanh tới cầu thang. Lên một tầng.',
      school_gate: 'Đứng sát cổng cầu thang tầng 1, giữ Q đến khi thanh tiến trình đầy.',
      school_first: 'Đã có đèn pin. Cổng cầu thang bị đóng ván.',
      school_after: 'Cầu thang phía đông dẫn lên tầng trên.',
    },
  };
  for (const [lang, words] of Object.entries(copy)) {
    Object.assign(i18n[lang] ??= {}, words);
  }
}

// The closet is a second door inside the library. Its outside wall is visible
// from the hall, but the route has to go through a generated library entrance.
export function openingStep({quest, player, world, target, doorPoint, roomAt, T, lite}) {
  const floor = player.floor;
  const pos = player.pos;
  if (quest === 'q_torch' && floor === 0) {
    return {title: T('school_desk'), story: T(lite ? 'school_day' : 'school_light'),
      label: T('school_here'), action: T('school_get'), point: target};
  }
  if (quest === 'q_boards' && floor <= 1) {
    const room = roomAt(floor, pos);
    if (room) {
      const door = room.doors.find(door => door.open) || room.doors.find(door => !door.padlocked && !door.boarded);
      if (door) {
        const exit = T('school_exit');
        return {title: T(quest), story: T('school_after'), label: exit, action: exit, point: doorPoint(door)};
      }
    }
    return {title: T(quest), story: T('school_after'), label: T('sg_stairs'),
      action: T(floor === 0 ? 'school_stairs' : 'school_gate'), point: target};
  }
  if (quest !== 'q_crowbar' || floor !== 0) return null;

  const library = world.layout[0]?.rooms.find(room => room.key === 'S3');
  const closet = world.doors.find(door => door.id === 'jan-door');
  if (!library || !closet) return null;
  const step = {title: T('school_library'), story: T('school_first')};
  const room = roomAt(0, pos);
  if (room !== library) {
    const doors = (room || library).doors.filter(door => !door.boarded && !door.padlocked);
    const distance = door => Math.abs(doorPoint(door).x - pos.x);
    const door = doors.sort((a,b) => distance(a) - distance(b))[0];
    if (!door) return null;
    const point = doorPoint(door);
    if (room) return {...step, label: T('school_exit'), action: T('school_exit'), point};
    const action = T(door.open ? 'school_inside' : 'school_enter');
    return {...step, label: library.name, action, point};
  }
  const point = doorPoint(closet);
  const label = T('school_closet');
  if (closet.boarded) return {...step, label, action: T('school_boards'), point};
  if (!closet.open && (pos.x < point.x || pos.z > -6.8)) {
    return {...step, label, action: T('school_open'), point};
  }
  return {...step, label, action: T('school_item'), point: target};
}

export function mountSchoolGuide(T, esc) {
  const byId = id => document.getElementById(id);
  const panel = byId('goals');
  const help = byId('helpBtn');
  const hint = byId('hintKey');
  help.insertAdjacentHTML('beforebegin',
    '<div id="schoolAction"></div><span id="schoolMapKey"></span>');
  panel.insertAdjacentHTML('afterbegin', `
    <section id="schoolPlan">
      <header><strong id="schoolMapTitle"></strong><span id="schoolMapFloor"></span></header>
      <canvas id="schoolDrawing" width="1248" height="576"></canvas>
      <div id="schoolLegend"><span id="schoolYou"></span><span id="schoolNext"></span></div>
      <p id="schoolRecap"></p><p id="schoolInstruction"></p>
    </section>`);
  const canvas = byId('schoolDrawing');
  const mapTitle = byId('schoolMapTitle');
  const floorTag = byId('schoolMapFloor');
  const legend = byId('schoolNext');
  const recap = byId('schoolRecap');
  const instruction = byId('schoolInstruction');
  const action = byId('schoolAction');
  const mapKey = byId('schoolMapKey');
  let activeStep = null;
  let task = '';
  let lang = '';
  function refresh(step, quest, locale, multiplayer) {
    const changed = task !== quest || lang !== locale;
    if (changed) {
      task = quest;
      lang = locale;
      mapKey.innerHTML = esc(T('school_hold')) + ' <kbd>Tab</kbd> ' + esc(T('school_map'));
      mapTitle.textContent = T('school_map');
      byId('schoolYou').textContent = T('school_you');
      byId('goalsTitle').textContent = T('school_plan');
    }
    const sameAction = step?.action === activeStep?.action;
    activeStep = step;
    if (!changed && sameAction && hint.classList.contains('schoolKeys') === !!step) return;
    action.textContent = step?.action || '';
    hint.classList.toggle('schoolKeys', !!step);
    if (step) {
      const controls = [['WASD', 'school_move'], [T('school_mouse'), 'school_look'],
        ['E', 'school_use'], ['Esc', 'school_controls']];
      hint.innerHTML = controls.map(([key, label]) =>
        '<span><kbd>' + esc(key) + '</kbd>' + esc(T(label)) + '</span>').join('');
    } else {
      hint.innerHTML = T('hint') + (multiplayer ? T('hint_mp') : '');
    }
  }
  function draw({world, player, target, cfg, floor, objective, how}) {
    const point = activeStep?.point || target;
    floorTag.textContent = floor;
    legend.hidden = !point || !!point.search;
    legend.textContent = activeStep?.label || (point?.up ? T('sg_stairs') : T('school_next'));
    recap.textContent = activeStep?.story || objective;
    instruction.textContent = activeStep?.action || how;
    canvas.setAttribute('aria-label', [floor, recap.textContent, instruction.textContent].join(' · '));
    drawSchoolPlan(canvas, world, player, point, cfg, T, activeStep?.fork);
  }
  return {
    refresh, draw,
    get planTitle() { return T('school_plan'); },
    get closerHint() { return T('school_closer'); },
    helpLabel(on) { return '<b>[I]</b> ' + esc(T(on ? 'school_hide' : 'school_show')); },
  };
}

// The plan is a top-down view. Both transform and heading use the camera's
// world axes, so turning right on screen also turns right on the plan.
export function drawSchoolPlan(canvas, world, player, point, cfg, T, fork) {
  const ctx = canvas.getContext('2d');
  const floor = player.floor;
  const layout = world.layout[floor];
  const scale = canvas.width / 52;
  const tint = '#70ead9', gold = '#ffca76';
  function block(bounds, color) {
    ctx.fillStyle = color;
    ctx.fillRect(bounds.x0, bounds.z0, bounds.x1 - bounds.x0, bounds.z1 - bounds.z0);
  }
  function label(text, x, z, width, color) {
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 1px Arial, sans-serif';
    ctx.fillText(text, x, z, width);
  }
  ctx.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
  ctx.clearRect(-26, -12, 52, 24);
  if (layout) {
    block(layout.corridor, '#2a434a');
    block(layout.tower, '#21383e');
    for (const room of layout.rooms) {
      const active = point && point.x > room.x0 && point.x < room.x1 &&
        point.z >= room.z0 && point.z <= room.z1;
      block(room, active ? '#463727' : '#192a31');
    }
  } else {
    block(cfg.PLATE, '#192a31');
  }
  const y = floor * cfg.FH + 1.2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(-24.15, -10.15, 48.3, 20.3);
  ctx.clip();
  for (const wall of world.cols[floor]) {
    if (!wall.off && wall.wall && wall.y0 <= y && wall.y1 >= y) block(wall, '#95a9ae');
  }
  ctx.restore();
  for (const door of world.doors) {
    if (door.f !== floor || door.broken) continue;
    block(door.col, door.open ? tint : '#73908a');
  }
  for (const room of layout?.rooms || []) {
    const x = (room.x0 + room.x1) / 2, z = room.z0 > 0 ? 8.25 : -8.25;
    const width = room.x1 - room.x0 - 1.5;
    const labelX = floor === 0 && room.key === 'S3' ? x - 2 : x;
    ctx.fillStyle = '#101f24ed';
    ctx.fillRect(labelX - width * .33, z - .77, width * .66, 1.54);
    label(room.name, labelX, z, width * .63, '#d8e2df');
  }
  if (layout) {
    label(T('sg_stairs'), 20, -1, 6.7, '#a7d2ba');
    for (let x = 17; x < 23; x += .5) block({x0:x, x1:x+.14, z0:.65, z1:1.75}, '#5d8778');
  }
  drawStairs(ctx,fork,label,T);
  if (point && !point.search && !fork) {
    ctx.save();
    ctx.translate(point.x, point.z);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = '#291e12';
    ctx.lineWidth = .23;
    ctx.fillStyle = gold;
    ctx.fillRect(-.59,-.59,1.18,1.18);
    ctx.strokeRect(-.59,-.59,1.18,1.18);
    ctx.restore();
  }
  ctx.save();
  ctx.translate(player.pos.x, player.pos.z);
  ctx.rotate(-player.yaw);
  ctx.beginPath();
  ctx.moveTo(0, -1.12);
  ctx.lineTo(.69, .79);
  ctx.lineTo(0, .44);
  ctx.lineTo(-.69, .79);
  ctx.closePath();
  ctx.strokeStyle = '#081519';
  ctx.lineWidth = .32;
  ctx.stroke();
  ctx.fillStyle = tint;
  ctx.fill();
  ctx.restore();
}
