import * as THREE from 'three';

// Posters for BC's own writing, hung by the office door. Titles and the lines under them are BC's, word for word,
// from the letters at lettersfrombc.com. Only put up words that are already out in public.
const W = 800, H = 1200, CREAM = '#f3ead8', NAVY = '#14304a', INK = '#1d2b35', RED = '#c8492e', GOLD = '#efb64f';
const TYPE = '"Special Elite"';
const grad = (g, y0, y1, st) => { const q = g.createLinearGradient(0, y0, 0, y1); st.forEach(([t, k]) => q.addColorStop(t, k)); return q; };
const say = (g, text, y, size, col, font = '900', face = 'Lato', gap = 0) => { g.fillStyle = col; g.textAlign = 'center'; g.letterSpacing = gap + 'px'; g.font = `${font} ${size}px ${face}`; g.fillText(text, W / 2 + gap / 2, y); g.letterSpacing = '0px'; };
const shape = (g, col, pts, close = true) => { g.fillStyle = col; g.beginPath(); pts.forEach((p, i) => (p.length === 2 ? g[i ? 'lineTo' : 'moveTo'](...p) : p.length === 4 ? g.quadraticCurveTo(...p) : g.bezierCurveTo(...p))); if (close) g.closePath(); g.fill(); };
const disc = (g, col, x, y, r) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const box = (g, col, x, y, w, h, r = 0) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
// every poster: a cream sheet, the picture inside a margin, and the same small line at the foot
const poster = (paintIt, foot = 'LETTERS FROM BC GORDON') => () => {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = CREAM; g.fillRect(0, 0, W, H);
  g.save(); g.beginPath(); g.rect(34, 34, W - 68, H - 118); g.clip(); paintIt(g); g.restore(); say(g, foot, H - 34, 32, INK, '900', 'Lato', 5);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};

// a letter rolls up out of the typewriter and turns into the road ahead
export const letters = poster((g) => {
  g.fillStyle = grad(g, 34, 700, [[0, '#2b5f7c'], [.5, '#e9925a'], [1, '#fbd58c']]); g.fillRect(0, 0, W, H); disc(g, '#fff0bf', 400, 520, 92);
  shape(g, '#a0524a', [[0, 610], [140, 480], [250, 570], [360, 500], [480, 580], [620, 455], [800, 600], [800, 800], [0, 800]]); shape(g, '#5d5a63', [[0, 660], [180, 570, 380, 640], [600, 700, 800, 590], [800, 900], [0, 900]]); shape(g, '#2f5560', [[0, 740], [240, 640, 430, 700], [640, 760, 800, 680], [800, 1100], [0, 1100]]); shape(g, '#1f3f4b', [[0, 850], [200, 770, 400, 800], [640, 830, 800, 780], [800, 1200], [0, 1200]]);
  const road = (t) => [400 + 105 * Math.sin(t * 6.4) * (1 - t) ** .6 * Math.min(1, t * 4), 770 - 158 * t ** .8, 168 * (1 - t) ** 1.7 + 3], L = [], R = []; for (let i = 0; i <= 60; i++) { const [x, y, w] = road(i / 60); L.push([x - w, y]); R.unshift([x + w, y]); } shape(g, CREAM, [[232, 960], ...L, ...R, [568, 960]]);
  g.strokeStyle = RED; for (let i = 0; i < 9; i++) { const u = .3 + i * .075, [x, y, w] = road(u), [x2, y2] = road(u + .032); g.lineWidth = Math.max(2, w * .07); g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); }
  g.strokeStyle = '#8f8a7c'; g.lineWidth = 5; g.setLineDash([26, 9, 44, 9, 17, 9]); for (let i = 0; i < 4; i++) { g.lineDashOffset = i * 31; g.beginPath(); g.moveTo(272, 812 + i * 30); g.lineTo(i === 3 ? 430 : 530, 812 + i * 30); g.stroke(); } g.setLineDash([]);
  const m = '#9fd8c8', d = '#6fae9f'; box(g, INK, 118, 926, 564, 40, 20); disc(g, INK, 112, 946, 30); disc(g, INK, 688, 946, 30); shape(g, m, [[176, 958], [624, 958], [660, 1130], [140, 1130]]); shape(g, d, [[176, 958], [624, 958], [629, 984], [171, 984]]); for (let r = 0; r < 3; r++) for (let i = 0; i < 10 - r % 2; i++) { const x = 400 + (i - (9 - r % 2) / 2) * (43 + r * 2), y = 1012 + r * 37; disc(g, INK, x, y + 3, 16); disc(g, CREAM, x, y, 12.5); }
  say(g, 'Letters from', 142, 76, CREAM, '400', TYPE); say(g, 'BC Gordon', 242, 116, CREAM, '400', TYPE); say(g, 'Notes on living deliberately', 312, 42, '#ffe9c4', '400', TYPE); say(g, 'in the internet age', 360, 42, '#ffe9c4', '400', TYPE);
}, 'LETTERSFROMBC.COM');

// a quiet boat under a stopwatch moon
export const findEnough = poster((g) => {
  g.fillStyle = grad(g, 34, 760, [[0, '#0e2438'], [.7, '#1f5a72'], [1, '#5fa6a8']]); g.fillRect(0, 0, W, H); let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 90; i++) { g.globalAlpha = .35 + rnd() * .6; disc(g, '#fff6d8', rnd() * W, 40 + rnd() * 560, 1.4 + rnd() * 2.2); } g.globalAlpha = 1;
  const x = 400, y = 440; const glow = g.createRadialGradient(x, y, 190, x, y, 380); glow.addColorStop(0, 'rgba(255,226,150,.45)'); glow.addColorStop(1, 'rgba(255,226,150,0)'); g.fillStyle = glow; g.fillRect(0, 0, W, 860); box(g, '#d99a3c', x - 24, y - 262, 48, 50, 8); box(g, GOLD, x - 44, y - 292, 88, 38, 14); g.save(); g.translate(x, y); g.rotate(.72); box(g, '#d99a3c', -15, -248, 30, 40, 6); g.restore(); disc(g, GOLD, x, y, 216); disc(g, '#fff3d0', x, y, 190);
  g.strokeStyle = NAVY; for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30, l = i % 5 ? 12 : 30; g.lineWidth = i % 5 ? 4 : 8; g.beginPath(); g.moveTo(x + Math.sin(a) * 174, y - Math.cos(a) * 174); g.lineTo(x + Math.sin(a) * (174 - l), y - Math.cos(a) * (174 - l)); g.stroke(); } g.lineCap = 'round'; g.strokeStyle = RED; g.lineWidth = 11; g.beginPath(); g.moveTo(x, y + 34); g.lineTo(x, y - 132); g.stroke(); disc(g, NAVY, x, y, 17);
  g.fillStyle = grad(g, 760, 1120, [[0, '#2c7180'], [1, '#0f2f43']]); g.fillRect(0, 760, W, 400); g.fillStyle = 'rgba(255,226,150,.55)'; for (let i = 0; i < 8; i++) { const w = 210 - i * 9 + (i * 47 % 60); g.beginPath(); g.ellipse(x + (i * 31 % 26 - 13), 778 + i * 25, w / 2, 4.5, 0, 0, 7); g.fill(); }
  // someone leaning back in the boat, guitar across the lap
  const k = '#0b1c2b'; shape(g, k, [[236, 846], [400, 872, 566, 842], [534, 912, 470, 914], [330, 914], [262, 912, 236, 846]]); disc(g, k, 330, 748, 25); shape(g, k, [[312, 772], [346, 768], [380, 822], [452, 826], [456, 862], [312, 866]]); g.save(); g.translate(384, 806); g.rotate(-.34); g.fillStyle = '#b8652f'; g.beginPath(); g.ellipse(-16, 0, 36, 29, 0, 0, 7); g.ellipse(24, 0, 27, 22, 0, 0, 7); g.fill(); box(g, '#5a2f1a', 44, -5, 104, 10, 3); box(g, '#5a2f1a', 144, -9, 26, 18, 4); disc(g, '#3a1d10', 12, 0, 10); g.restore(); g.strokeStyle = k; g.lineWidth = 15; g.beginPath(); g.moveTo(336, 784); g.lineTo(362, 818); g.lineTo(394, 806); g.stroke();
  say(g, 'FIND ENOUGH', 1056, 94, CREAM);
});

// a flip phone, proud as a sunrise, playing Snake
export const goDumb = poster((g) => {
  g.fillStyle = '#e8793f'; g.fillRect(0, 0, W, H); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; shape(g, '#f3a04f', [[400, 720], [400 + Math.cos(a) * 1300, 720 + Math.sin(a) * 1300], [400 + Math.cos(a + Math.PI / 24) * 1300, 720 + Math.sin(a + Math.PI / 24) * 1300]]); } disc(g, '#ffd27a', 400, 720, 335);
  const b = '#20485f', l = '#2f6480'; box(g, '#16354a', 262, 434, 276, 330, 40); box(g, b, 254, 426, 276, 330, 40); box(g, INK, 284, 462, 216, 232, 12); box(g, '#b9cf8c', 294, 472, 196, 212, 6); box(g, '#16354a', 274, 744, 244, 34, 16); box(g, '#16354a', 262, 768, 276, 334, 40); box(g, l, 254, 760, 276, 334, 40);
  const p = 14, u = 294 + 7, v = 472 + 8, px = (x, y, c = '#2c3a1e') => { g.fillStyle = c; g.fillRect(u + x * p, v + y * p, p - 2, p - 2); }; [[2, 10], [3, 10], [4, 10], [4, 9], [4, 8], [4, 7], [5, 7], [6, 7], [7, 7], [8, 7], [8, 6], [8, 5], [8, 4], [9, 4], [10, 4]].forEach(([x, y]) => px(x, y)); px(11, 2, '#a33a1e');
  for (let i = 0; i < 5; i++) box(g, '#16354a', 367 + i * 11, 440, 6, 8, 3); disc(g, CREAM, 392, 822, 36); disc(g, l, 392, 822, 17); box(g, '#6fae5f', 282, 806, 54, 28, 14); box(g, RED, 448, 806, 54, 28, 14); g.textAlign = 'center'; '123456789*0#'.split('').forEach((q, i) => { const x = 312 + i % 3 * 80, y = 884 + Math.floor(i / 3) * 49; box(g, CREAM, x - 33, y - 17, 66, 36, 13); g.fillStyle = INK; g.font = '900 27px Lato'; g.fillText(q, x, y + 11); });
  say(g, 'SMART ENOUGH', 150, 86, CREAM); say(g, 'TO GO DUMB', 256, 104, NAVY); say(g, '30 days hoping to prove dumbphones', 322, 37, INK, '700'); say(g, 'are the smart choice', 366, 37, INK, '700');
});

// someone at the edge of a still lake, and the same someone looking back
export const meetYourself = poster((g) => {
  const lake = 700, land = () => { g.fillStyle = grad(g, 300, lake, [[0, '#f8d9a0'], [1, '#f3a877']]); g.fillRect(0, 0, W, lake); disc(g, '#fff4d2', 560, 500, 66); shape(g, '#8fa9b5', [[0, 620], [130, 470], [210, 540], [330, 400], [460, 560], [560, 500], [690, 590], [800, 520], [800, lake], [0, lake]]); shape(g, '#fdf6e6', [[330, 400], [368, 446], [340, 440], [322, 462], [300, 436]]); shape(g, '#4f7f86', [[0, 610], [120, 580, 240, 640], [420, 690, 560, 640], [700, 590, 800, 640], [800, lake], [0, lake]]);
    for (let i = 0; i < 15; i++) { const x = i < 8 ? 16 + i * 25 : 610 + (i - 8) * 30, h = 90 + (i * 53 % 60); for (let j = 0; j < 3; j++) shape(g, i % 2 ? '#1f4a4f' : '#285b5c', [[x, lake - h + j * h * .2], [x + 15 + j * 6, lake - h * .55 + j * h * .24], [x - 15 - j * 6, lake - h * .55 + j * h * .24]]); } };
  const who = () => { const k = '#17293a'; disc(g, k, 400, 508, 23); shape(g, RED, [[376, 540], [400, 526, 424, 540], [432, 622], [368, 622]]); shape(g, k, [[372, 618], [428, 618], [424, lake + 1], [405, lake + 1], [400, 640], [395, lake + 1], [376, lake + 1]]); g.strokeStyle = RED; g.lineWidth = 13; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(400 + s * 23, 546); g.lineTo(400 + s * 33, 616); g.stroke(); } };
  land(); who(); g.save(); g.beginPath(); g.rect(0, lake, W, H); g.clip(); g.translate(0, lake * 2); g.scale(1, -1); land(); who(); g.restore(); g.fillStyle = grad(g, lake, 1116, [[0, 'rgba(38,98,116,.35)'], [.55, 'rgba(24,72,92,.72)'], [1, 'rgba(14,44,62,.96)']]); g.fillRect(0, lake, W, H); g.fillStyle = 'rgba(255,244,214,.5)'; for (let i = 0; i < 16; i++) { g.beginPath(); g.ellipse(90 + i * 167 % 640, lake + 24 + i * 15, 26 + i * 29 % 50, 2.6, 0, 0, 7); g.fill(); } g.fillStyle = '#f8d9a0'; g.fillRect(340, lake - 3, 120, 8);
  g.fillStyle = grad(g, 34, 330, [[0, '#f8d9a0'], [1, 'rgba(248,217,160,0)']]); g.fillRect(0, 0, W, 330); say(g, 'MEET YOURSELF', 152, 84, NAVY); say(g, 'WHERE YOU ARE', 246, 83, RED);
});
