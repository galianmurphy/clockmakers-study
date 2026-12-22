// The Clockmaker's Study — a one-room escape game.
// Three locks: a brass key under the rug opens the desk drawer; the note
// inside plus the stopped clock and the candles give the safe's keypad code;
// the safe holds the iron door key. Mouse or number keys; H for a hint.
'use strict';
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const W = 1280, H = 720, HUD = 96;
const S = {
  view: 'room',            // room | keypad | note | painting | win
  inv: [],                 // 'brass' | 'note' | 'iron' | 'gem'
  rugMoved: false, drawerOpen: false, safeOpen: false, doorOpen: false,
  code: '', msg: 'The study door clicks shut behind you. Three locks between you and the night air.',
  msgT: 0, t0: performance.now(), hints: 0, hover: null, shake: 0, won: 0,
};
const CODE = '7254'; // clock stopped at 7:25, four candles lit
const has = (i) => S.inv.includes(i);

// ---- tiny synth -------------------------------------------------------------
let AC = null;
function tone(f, d = 0.12, type = 'sine', g = 0.05, when = 0) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), v = AC.createGain(), t = AC.currentTime + when;
    o.type = type; o.frequency.value = f;
    v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(v).connect(AC.destination); o.start(t); o.stop(t + d);
  } catch (e) { /* silent */ }
}
const sfx = {
  click: () => tone(660, 0.06, 'triangle'),
  pick: () => { tone(880, 0.1, 'triangle'); tone(1320, 0.14, 'triangle', 0.04, 0.07); },
  lock: () => { tone(196, 0.16, 'square', 0.03); tone(147, 0.2, 'square', 0.03, 0.1); },
  open: () => { tone(523, 0.12, 'triangle'); tone(659, 0.12, 'triangle', 0.05, 0.1); tone(784, 0.2, 'triangle', 0.05, 0.2); },
  bad: () => tone(160, 0.22, 'sawtooth', 0.03),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.06, i * 0.14)),
};
function say(m) { S.msg = m; S.msgT = performance.now(); }

// ---- hotspots ---------------------------------------------------------------
const spots = [
  { id: 'painting', x: 470, y: 92, w: 340, h: 218, label: 'Painting' },
  { id: 'clock', x: 872, y: 84, w: 118, h: 150, label: 'Stopped clock' },
  { id: 'candles', x: 150, y: 196, w: 190, h: 96, label: 'Candles' },
  { id: 'drawer', x: 96, y: 392, w: 300, h: 92, label: 'Desk drawer' },
  { id: 'safe', x: 452, y: 428, w: 168, h: 168, label: 'Wall safe' },
  { id: 'rug', x: 330, y: 560, w: 470, h: 62, label: 'Rug' },
  { id: 'door', x: 1052, y: 120, w: 168, h: 476, label: 'Study door' },
  { id: 'shelf', x: 640, y: 372, w: 250, h: 224, label: 'Bookshelf' },
  { id: 'cat', x: 900, y: 540, w: 130, h: 56, label: 'Sleeping cat' },
];
function act(id) {
  if (S.view !== 'room') return;
  if (id === 'painting') { S.view = 'painting'; sfx.click(); }
  else if (id === 'clock') { say('The clock stopped at 7:25. Its hands have not moved in years — or have they?'); sfx.click(); }
  else if (id === 'candles') { say('Four candles burn on the mantel, though nobody lit them. Four.'); sfx.click(); }
  else if (id === 'rug') {
    if (!S.rugMoved) { S.rugMoved = true; S.inv.push('brass'); say('Under the rug corner: a small brass key. Classic.'); sfx.pick(); }
    else say('Dust, and the outline of where a key used to be.');
  } else if (id === 'drawer') {
    if (S.drawerOpen) { S.view = 'note'; sfx.click(); }
    else if (has('brass')) {
      S.drawerOpen = true; S.inv.push('note');
      say('The brass key turns. Inside: a torn note. Click the drawer again to read it.'); sfx.open();
    } else { say('Locked. A small brass keyhole winks at you.'); sfx.lock(); S.shake = 6; }
  } else if (id === 'safe') {
    if (S.safeOpen) say(has('iron') ? 'The safe is empty but for dust and triumph.' : 'Open and empty.');
    else { S.view = 'keypad'; S.code = ''; sfx.click(); }
  } else if (id === 'door') {
    if (has('iron')) { S.doorOpen = true; S.view = 'win'; S.won = (performance.now() - S.t0) / 1000; sfx.win(); }
    else { say('Bolted, with a heavy iron lock. The key must be somewhere in this room.'); sfx.lock(); S.shake = 6; }
  } else if (id === 'shelf') { say('Horology, escapements, one cookbook. Nothing hollow, sadly.'); sfx.click(); }
  else if (id === 'cat') { say('The cat opens one eye, judges you, and goes back to sleep.'); tone(392, 0.18, 'sine', 0.04); }
}
const HINTS = [
  'Hint: check under things that look check-under-able. The rug, say.',
  'Hint: the note wants a time and a count. The clock gives one; the mantel gives the other.',
  'Hint: 7:25 and four candles make a four-digit code, in that order.',
];

// ---- drawing helpers ----------------------------------------------------------
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function box(x, y, w, h, fill, stroke) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); if (stroke) { ctx.strokeStyle = stroke; ctx.strokeRect(x, y, w, h); } }
function txt(s, x, y, size = 20, color = '#f3e9d2', align = 'left', font = 'Georgia, serif') {
  ctx.fillStyle = color; ctx.font = `${size}px ${font}`; ctx.textAlign = align; ctx.fillText(s, x, y);
}
function keyIcon(x, y, color, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = color; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, 4); ctx.lineTo(38, 20); ctx.moveTo(28, 15); ctx.lineTo(34, 26); ctx.moveTo(36, 19); ctx.lineTo(42, 29); ctx.stroke();
  ctx.restore();
}

function drawRoom(now) {
  // wall + floor
  const g = ctx.createLinearGradient(0, 0, 0, 624);
  g.addColorStop(0, '#3d2f3f'); g.addColorStop(1, '#2a2030');
  box(0, 0, W, 624, g);
  ctx.strokeStyle = 'rgba(0,0,0,.25)';
  for (let x = 80; x < W; x += 160) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 624); ctx.stroke(); }
  box(0, 470, W, 8, '#191218');
  const fg = ctx.createLinearGradient(0, 478, 0, 624);
  fg.addColorStop(0, '#5a4030'); fg.addColorStop(1, '#3c2a1e');
  box(0, 478, W, 146, fg);
  ctx.strokeStyle = 'rgba(0,0,0,.35)';
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(i * 160 - 60, 624); ctx.lineTo(i * 160 + 30, 478); ctx.stroke(); }

  // painting (clue in plain sight: a moon, a key, four stars)
  box(458, 80, 364, 242, '#6d5320'); box(470, 92, 340, 218, '#1d2a4a');
  const sky = ctx.createLinearGradient(0, 92, 0, 310); sky.addColorStop(0, '#24365e'); sky.addColorStop(1, '#101a30');
  box(470, 92, 340, 218, sky);
  ctx.fillStyle = '#f6ead0'; ctx.beginPath(); ctx.arc(738, 150, 30, 0, 7); ctx.fill();
  ctx.fillStyle = '#24365e'; ctx.beginPath(); ctx.arc(752, 140, 26, 0, 7); ctx.fill();
  [[520, 130], [580, 108], [648, 142], [540, 196]].forEach(([x, y]) => {
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath();
    ctx.moveTo(x, y - 9); ctx.lineTo(x + 3, y - 3); ctx.lineTo(x + 9, y); ctx.lineTo(x + 3, y + 3);
    ctx.lineTo(x, y + 9); ctx.lineTo(x - 3, y + 3); ctx.lineTo(x - 9, y); ctx.lineTo(x - 3, y - 3); ctx.fill();
  });
  ctx.fillStyle = '#0d1526'; ctx.beginPath(); ctx.moveTo(470, 310); ctx.lineTo(580, 226); ctx.lineTo(680, 288); ctx.lineTo(760, 238); ctx.lineTo(810, 310); ctx.fill();
  txt('“The Hour the House Went Quiet”', 640, 340, 17, '#cbb98a', 'center');

  // clock stopped at 7:25
  ctx.fillStyle = '#4a3421'; rr(884, 76, 94, 168, 40); ctx.fill();
  ctx.fillStyle = '#f3e9d2'; ctx.beginPath(); ctx.arc(931, 132, 40, 0, 7); ctx.fill();
  ctx.strokeStyle = '#8a6d2f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(931, 132, 40, 0, 7); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    ctx.strokeStyle = '#333'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(931 + Math.sin(a) * 32, 132 - Math.cos(a) * 32); ctx.lineTo(931 + Math.sin(a) * 37, 132 - Math.cos(a) * 37); ctx.stroke();
  }
  const hand = (a, len, wdt) => { ctx.strokeStyle = '#222'; ctx.lineWidth = wdt; ctx.beginPath(); ctx.moveTo(931, 132); ctx.lineTo(931 + Math.sin(a) * len, 132 - Math.cos(a) * len); ctx.stroke(); };
  hand((7.42 / 12) * Math.PI * 2, 22, 5); hand((25 / 60) * Math.PI * 2, 32, 3);
  ctx.fillStyle = '#8a6d2f'; ctx.beginPath(); ctx.arc(931, 196, 9, 0, 7); ctx.fill();
  ctx.strokeStyle = '#8a6d2f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(931, 172); ctx.lineTo(931, 188); ctx.stroke();

  // mantel + four candles
  box(120, 292, 250, 14, '#4a3421'); box(140, 306, 26, 164, '#3c2a1a'); box(324, 306, 26, 164, '#3c2a1a');
  box(166, 330, 158, 140, '#241a20');
  const fl = Math.sin(now / 90) * 2;
  [175, 222, 269, 316].forEach((x, i) => {
    const hgt = 52 + (i % 2) * 14;
    box(x - 9, 292 - hgt, 18, hgt, '#efe3c8');
    const fg2 = ctx.createRadialGradient(x, 282 - hgt, 2, x, 282 - hgt, 26);
    fg2.addColorStop(0, 'rgba(255,214,120,.95)'); fg2.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = fg2; ctx.beginPath(); ctx.arc(x, 282 - hgt, 26, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffca6a'; ctx.beginPath(); ctx.ellipse(x + fl * (i % 2 ? 1 : -1), 284 - hgt, 5, 10, 0, 0, 7); ctx.fill();
  });
  // fireplace glow
  const fire = ctx.createRadialGradient(245, 452, 6, 245, 452, 90);
  fire.addColorStop(0, 'rgba(255,170,80,.85)'); fire.addColorStop(1, 'rgba(255,110,40,0)');
  ctx.fillStyle = fire; ctx.beginPath(); ctx.arc(245, 452, 90, 0, 7); ctx.fill();
  box(196, 452, 98, 14, '#2c1d12');

  // desk + drawer
  box(72, 378, 348, 16, '#5a4030'); box(84, 484, 18, 112, '#453023'); box(390, 484, 18, 112, '#453023');
  box(96, 394, 300, 90, S.drawerOpen ? '#2e2118' : '#4e3826', '#2c1d12');
  if (S.drawerOpen) { box(108, 404, 276, 70, '#1d140d'); txt('a torn note', 246, 446, 18, '#d8c9a3', 'center'); }
  else {
    box(112, 408, 268, 62, 'rgba(0,0,0,0)', '#33241a');
    ctx.fillStyle = '#c9a227'; ctx.beginPath(); ctx.arc(246, 439, 10, 0, 7); ctx.fill();
    box(242, 439, 8, 16, '#c9a227');
  }
  // desk props: teapot + books
  ctx.fillStyle = '#7a4a5a'; ctx.beginPath(); ctx.ellipse(150, 362, 30, 20, 0, 0, 7); ctx.fill();
  box(138, 336, 24, 8, '#5d3745');
  ['#7a3b3b', '#3b5a7a', '#4a7a3b'].forEach((c, i) => box(300 + i * 26, 340 - (i % 2) * 6, 22, 38 + (i % 2) * 6, c));

  // safe
  box(452, 428, 168, 168, '#2f3540', '#171b21');
  box(466, 442, 140, 140, S.safeOpen ? '#14181e' : '#3a414d', '#22262e');
  if (S.safeOpen) { if (!has('iron')) keyIcon(510, 500, '#d7dde6', 1.1); }
  else {
    ctx.fillStyle = '#c9a227'; ctx.beginPath(); ctx.arc(536, 486, 26, 0, 7); ctx.fill();
    ctx.fillStyle = '#2f3540'; ctx.beginPath(); ctx.arc(536, 486, 19, 0, 7); ctx.fill();
    for (let i = 0; i < 4; i++) box(492 + i * 24, 534, 16, 22, '#171b21', '#565f6e');
    txt('· · · ·', 536, 551, 16, '#9fb4c8', 'center');
  }
  txt('SAFE', 536, 420, 15, '#8d99a8', 'center', 'monospace');

  // bookshelf
  box(640, 372, 250, 224, '#453023');
  [392, 452, 512].forEach((y) => box(652, y + 40, 226, 8, '#33241a'));
  const cols = ['#7a3b3b', '#3b5a7a', '#4a7a3b', '#7a6a2f', '#5a3b7a', '#7a4a2f'];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++)
    box(658 + i * 24, 392 + r * 60 + (i % 3) * 3, 19, 40 - (i % 3) * 3, cols[(i + r * 2) % 6]);

  // rug (+ key glint before taken)
  ctx.fillStyle = '#6e2f3a'; ctx.beginPath(); ctx.ellipse(565, 592, 250, 34, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(565, 592, 228, 26, 0, 0, 7); ctx.stroke();
  if (S.rugMoved) { ctx.fillStyle = '#8a4450'; ctx.beginPath(); ctx.moveTo(330, 592); ctx.lineTo(392, 566); ctx.lineTo(396, 600); ctx.fill(); }

  // cat
  ctx.fillStyle = '#2b2b33'; ctx.beginPath(); ctx.ellipse(965, 572, 62, 24, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(1018, 556, 20, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(1004, 542); ctx.lineTo(1008, 526); ctx.lineTo(1018, 540); ctx.moveTo(1022, 540); ctx.lineTo(1032, 526); ctx.lineTo(1034, 544); ctx.fill();
  ctx.strokeStyle = '#2b2b33'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(908, 566, 22, 0.4, 2.4); ctx.stroke();
  txt('z z', 1046, 532, 18, '#9fb4c8');

  // door
  box(1040, 108, 192, 488, '#33241a');
  box(1052, 120, 168, 476, S.doorOpen ? '#0e1626' : '#5a4030');
  if (!S.doorOpen) {
    box(1072, 146, 128, 180, 'rgba(0,0,0,0)', '#453023'); box(1072, 356, 128, 180, 'rgba(0,0,0,0)', '#453023');
    ctx.fillStyle = '#c9a227'; ctx.beginPath(); ctx.arc(1188, 366, 11, 0, 7); ctx.fill();
    box(1172, 392, 32, 44, '#22262e', '#565f6e');
    ctx.fillStyle = '#c9a227'; ctx.beginPath(); ctx.arc(1188, 408, 7, 0, 7); ctx.fill(); box(1185, 408, 6, 14, '#c9a227');
  } else {
    ctx.fillStyle = '#f6ead0'; ctx.beginPath(); ctx.arc(1176, 196, 26, 0, 7); ctx.fill();
    txt('✦ ✦ ✦', 1136, 280, 20, '#ffe9a8', 'center');
  }

  // hover label
  if (S.hover && S.view === 'room') {
    const s = spots.find((p) => p.id === S.hover);
    ctx.strokeStyle = 'rgba(255,220,150,.75)'; ctx.lineWidth = 2; rr(s.x, s.y, s.w, s.h, 8); ctx.stroke();
    txt(s.label, s.x + s.w / 2, s.y - 10, 17, '#ffe2a8', 'center');
  }
}

function drawHUD(now) {
  box(0, H - HUD, W, HUD, '#191218'); box(0, H - HUD, W, 2, '#c9a227');
  txt('THE CLOCKMAKER’S STUDY', 24, H - HUD + 30, 19, '#e8d9b0');
  const secs = Math.floor((S.view === 'win' ? S.won : (now - S.t0) / 1000));
  txt(`${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`, 1216, H - HUD + 30, 19, '#9fb4c8', 'right', 'monospace');
  // message (wrap at ~95 chars)
  const words = S.msg.split(' '); let line = '', ly = H - HUD + 58;
  ctx.font = '18px Georgia, serif';
  for (const w of words) {
    if (ctx.measureText(line + w).width > 880) { txt(line, 24, ly, 18, '#f3e9d2'); line = ''; ly += 22; }
    line += w + ' ';
  }
  txt(line, 24, ly, 18, '#f3e9d2');
  // inventory
  txt('INVENTORY', 952, H - HUD + 58, 13, '#8d99a8', 'left', 'monospace');
  const items = [['brass', '#e3b341', 'brass key'], ['note', '#efe3c8', 'note'], ['iron', '#d7dde6', 'iron key'], ['gem', '#7ae0c3', 'gem']];
  items.forEach(([id, color, label], i) => {
    const x = 952 + i * 78, y = H - 34;
    rr(x, y - 20, 68, 34, 6); ctx.fillStyle = has(id) ? '#2c2430' : '#211a22'; ctx.fill();
    ctx.strokeStyle = has(id) ? color : '#3a3040'; ctx.stroke();
    if (has(id)) {
      if (id === 'note') { box(x + 10, y - 14, 20, 24, '#efe3c8'); txt('~ ~', x + 20, y + 2, 12, '#7a6a4a', 'center'); }
      else if (id === 'gem') { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x + 20, y - 15); ctx.lineTo(x + 32, y - 4); ctx.lineTo(x + 20, y + 9); ctx.lineTo(x + 8, y - 4); ctx.fill(); }
      else keyIcon(x + 12, y - 8, color, 0.62);
      txt(label, x + 46, y + 4, 10, '#cbb98a', 'center', 'monospace');
    }
  });
  txt('click · 1–9 explore · H hint', 24, H - 10, 13, '#6e6257', 'left', 'monospace');
}

function overlayPanel(title) {
  box(0, 0, W, H - HUD, 'rgba(10,8,14,.72)');
  rr(340, 90, 600, 440, 14); ctx.fillStyle = '#241c28'; ctx.fill();
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2; ctx.stroke();
  txt(title, 640, 142, 28, '#e8d9b0', 'center');
  txt('click anywhere to step back', 640, 502, 15, '#8d99a8', 'center', 'monospace');
}
function drawKeypad() {
  overlayPanel('THE WALL SAFE');
  txt('Four digits. The room already told you.', 640, 180, 18, '#cbb98a', 'center');
  for (let i = 0; i < 4; i++) {
    rr(508 + i * 70, 204, 56, 68, 8); ctx.fillStyle = '#14181e'; ctx.fill();
    ctx.strokeStyle = '#565f6e'; ctx.stroke();
    txt(S.code[i] || '·', 536 + i * 70, 250, 40, '#7ae0c3', 'center', 'monospace');
  }
  for (let n = 1; n <= 9; n++) {
    const x = 520 + ((n - 1) % 3) * 84, y = 300 + Math.floor((n - 1) / 3) * 62;
    rr(x, y, 72, 52, 8); ctx.fillStyle = '#332a3a'; ctx.fill(); ctx.strokeStyle = '#565f6e'; ctx.stroke();
    txt(String(n), x + 36, y + 36, 26, '#f3e9d2', 'center', 'monospace');
  }
  rr(520, 486 - 62, 72, 52, 8); ctx.fillStyle = '#332a3a'; ctx.fill(); txt('⌫', 556, 460, 24, '#f3e9d2', 'center');
  rr(604, 424, 72, 52, 8); ctx.fillStyle = '#332a3a'; ctx.fill(); txt('0', 640, 460, 26, '#f3e9d2', 'center', 'monospace');
  rr(688, 424, 72, 52, 8); ctx.fillStyle = '#2e5a44'; ctx.fill(); txt('OPEN', 724, 457, 18, '#d8ffe9', 'center', 'monospace');
}
function drawNote() {
  overlayPanel('A TORN NOTE');
  rr(440, 190, 400, 240, 4); ctx.fillStyle = '#efe3c8'; ctx.fill();
  txt('“The safe remembers', 640, 262, 26, '#4a3a28', 'center');
  txt('the hour the house went quiet —', 640, 302, 26, '#4a3a28', 'center');
  txt('and how many candles', 640, 342, 26, '#4a3a28', 'center');
  txt('still burn for it.”', 640, 382, 26, '#4a3a28', 'center');
  txt('— E.', 760, 420, 22, '#7a6a4a', 'center');
}
function drawPainting() {
  overlayPanel('“THE HOUR THE HOUSE WENT QUIET”');
  box(440, 180, 400, 240, '#1d2a4a');
  ctx.fillStyle = '#f6ead0'; ctx.beginPath(); ctx.arc(760, 240, 34, 0, 7); ctx.fill();
  ctx.fillStyle = '#1d2a4a'; ctx.beginPath(); ctx.arc(776, 228, 29, 0, 7); ctx.fill();
  [[500, 226], [566, 204], [638, 236], [522, 292]].forEach(([x, y]) => txt('✦', x, y, 26, '#ffe9a8', 'center'));
  ctx.fillStyle = '#0d1526'; ctx.beginPath(); ctx.moveTo(440, 420); ctx.lineTo(580, 318); ctx.lineTo(700, 392); ctx.lineTo(790, 336); ctx.lineTo(840, 420); ctx.fill();
  txt('Four stars. A crescent moon. Someone painted the clue in plain sight.', 640, 466, 18, '#cbb98a', 'center');
}
function drawWin() {
  box(0, 0, W, H - HUD, 'rgba(10,14,26,.55)');
  txt('YOU ESCAPED', 640, 250, 64, '#ffe9a8', 'center');
  const m = Math.floor(S.won / 60), s = Math.floor(S.won % 60);
  txt(`Out into the night air in ${m}:${String(s).padStart(2, '0')} — brass key, torn note, safe code, iron key.`, 640, 312, 22, '#f3e9d2', 'center');
  txt(has('gem') ? 'And a small green gem, for your trouble. The cat approves.' : 'The cat remains asleep. Somehow, that feels like approval.', 640, 350, 20, '#cbb98a', 'center');
  txt('press R to play again', 640, 420, 17, '#9fb4c8', 'center', 'monospace');
}

function frame(now) {
  ctx.save();
  if (S.shake > 0) { ctx.translate((Math.random() - 0.5) * S.shake, 0); S.shake *= 0.8; if (S.shake < 0.4) S.shake = 0; }
  drawRoom(now);
  ctx.restore();
  if (S.view === 'keypad') drawKeypad();
  else if (S.view === 'note') drawNote();
  else if (S.view === 'painting') drawPainting();
  else if (S.view === 'win') drawWin();
  drawHUD(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- input --------------------------------------------------------------------
function pos(e) {
  const r = cv.getBoundingClientRect();
  return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height];
}
cv.addEventListener('mousemove', (e) => {
  const [x, y] = pos(e);
  const s = spots.find((p) => x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h);
  S.hover = s ? s.id : null;
});
function pressCode(k) {
  if (k === '⌫') S.code = S.code.slice(0, -1);
  else if (k === 'OPEN') {
    if (S.code === CODE) {
      S.safeOpen = true; S.inv.push('iron', 'gem'); S.view = 'room';
      say('Clunk. Inside: a heavy iron key — and a small green gem. The door awaits.'); sfx.open();
    } else { say('The safe buzzes, unimpressed. Four digits: a time, then a count.'); sfx.bad(); S.code = ''; S.shake = 7; }
  } else if (S.code.length < 4) { S.code += k; tone(520 + Number(k) * 30, 0.07, 'triangle'); }
}
cv.addEventListener('click', (e) => {
  const [x, y] = pos(e);
  if (S.view === 'keypad') {
    for (let n = 1; n <= 9; n++) {
      const bx = 520 + ((n - 1) % 3) * 84, by = 300 + Math.floor((n - 1) / 3) * 62;
      if (x >= bx && x <= bx + 72 && y >= by && y <= by + 52) return pressCode(String(n));
    }
    if (x >= 520 && x <= 592 && y >= 424 && y <= 476) return pressCode('⌫');
    if (x >= 604 && x <= 676 && y >= 424 && y <= 476) return pressCode('0');
    if (x >= 688 && x <= 760 && y >= 424 && y <= 476) return pressCode('OPEN');
    if (x < 340 || x > 940 || y < 90 || y > 530) S.view = 'room';
    return;
  }
  if (S.view !== 'room') { if (S.view !== 'win') S.view = 'room'; return; }
  const s = spots.find((p) => x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h);
  if (s) act(s.id);
});
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (S.view === 'keypad') {
    if (/^[0-9]$/.test(k)) pressCode(k);
    else if (k === 'backspace') pressCode('⌫');
    else if (k === 'enter') pressCode('OPEN');
    else if (k === 'escape') S.view = 'room';
    return;
  }
  if (k === 'escape' && S.view !== 'room' && S.view !== 'win') S.view = 'room';
  else if (k === 'h') { say(HINTS[Math.min(S.hints, 2)]); S.hints++; }
  else if (k === 'r' && S.view === 'win') location.reload();
  else if (/^[1-9]$/.test(k) && S.view === 'room') act(spots[Number(k) - 1].id);
});

// screenshot states for the entry's screenshots (real renders of this code)
const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'keypad') { S.rugMoved = true; S.drawerOpen = true; S.inv = ['brass', 'note']; S.view = 'keypad'; S.code = '72'; say('The safe keypad glows. Four digits: a time, then a count.'); }
if (shot === 'note') { S.rugMoved = true; S.drawerOpen = true; S.inv = ['brass', 'note']; S.view = 'note'; say('The torn note from the drawer.'); }
if (shot === 'win') { S.rugMoved = true; S.drawerOpen = true; S.safeOpen = true; S.doorOpen = true; S.inv = ['brass', 'note', 'iron', 'gem']; S.view = 'win'; S.won = 214; say('The iron key turns. Night air. Freedom.'); }
