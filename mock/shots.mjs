export const SHOTS = {
  now_office: { room: 'office', from: [.6, 1.55, 1.2], at: [-.6, 1.6, -2], fov: 72, mood: 'sunrays' },
  now_office2: { room: 'office', from: [.3, 1.6, -.2], at: [2.4, 1.65, -.2], fov: 70, mood: 'sunrays' },
  now_bar: { room: 'bar', from: [0, 1.6, 0], at: [6, 1.7, 1.4], fov: 60, mood: 'sunrays' },
  now_barback: { room: 'bar', from: [0, 1.6, 1.5], at: [0, 1.8, -4], fov: 60, mood: 'sunrays' },
  now_lobby: { room: 'landing', from: [0, 1.6, -1.9], at: [0, 1.5, -5], fov: 60, mood: 'sunrays' },
  now_pit: { room: 'pit', from: [0, 1.5, 1], at: [0, 1.6, -4], fov: 70, mood: 'sunrays' },
};
for (const s of ['carved', 'smooth', 'natural']) { const add = (n, o) => { SHOTS[`${s}_${n}`] = { ...SHOTS[`now_${n}`], sea: s, ...o }; }; for (const n of ['office', 'office2', 'bar', 'barback', 'lobby']) add(n); }
SHOTS.seat = { room: 'office', from: [-.75, 1.4, .3], at: [-6, 1.75, -1.6], fov: 60, mood: 'sunrays', sea: 'smooth' };

for (let i = 0; i < 12; i++) { const t = 6 + i * 13; for (const [v, from, at] of [['L', [-.9, 1.62, .3], [-6, 1.9, -1.2]], ['F', [0, 1.62, -.4], [.4, 1.95, -6]], ['R', [.7, 1.62, .1], [6, 1.9, -.9]]]) SHOTS[`c${v}${i}`] = { room: 'office', from, at, fov: 62, mood: 'sunrays', sea: 'smooth', t, skip: true }; }

for (const s of [undefined, 'carved', 'smooth', 'natural']) { const k = s || 'now', o = { room: 'office', mood: 'sunrays', sea: s, skip: true };
  SHOTS[`x1_${k}`] = { ...o, from: [-1.2, 1.6, .4], at: [-6, 2.35, -1.7], fov: 40, t: 71 }; SHOTS[`x2_${k}`] = { ...o, from: [0, 1.62, -.6], at: [-.6, 2.0, -6], fov: 50, t: 8 }; SHOTS[`x3_${k}`] = { ...o, from: [-1.0, 1.6, .3], at: [-6, 1.9, -.3], fov: 45, t: 97 }; SHOTS[`x4_${k}`] = { ...o, from: [.7, 1.62, .1], at: [6, 1.9, -.6], fov: 45, t: 58 }; }

for (const m of ['evening', 'late', 'last']) SHOTS[`m_${m}`] = { ...SHOTS.x1_smooth, mood: m };
