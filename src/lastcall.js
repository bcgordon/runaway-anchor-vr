// Last Call, the game on the arcade machine in the den: the rules and the picture, with no machine round it (that is src/arcade.js). Our own game from start to finish, and not a copy of any other.
// Empty glasses slide by on trays that come down the wall. One button pours the coral drink, for the coupes, and the other the amber one, for the mugs. A tall glass wants some of each. A tray that reaches the bar with a glass still on it costs a cherry, and there are three.
export const W = 160, H = 130; // in dots
const BAR = 114, TOP = 15, SLOT = 22, LONG = SLOT * 8, STEP = 19, POUR = 150, CORAL = 1, AMBER = 2; // BAR: the top of the bar. LONG: how long a tray is before it comes round again. STEP: from one tray to the next. POUR: how fast a pour goes up, in dots a second
export const LEFT = 1, RIGHT = 2, A = 4, B = 8; // what `step` is told is held down
const C = { night: '#070d22', far: '#16274d', tray: '#2a4378', white: '#fff6e0', gold: '#ffd257', coral: '#ff6a5a', amber: '#ffb23e', dimCoral: '#7d3340', dimAmber: '#7a5826', glass: '#cfe6ff', wood: '#7a4526', edge: '#c98a4a', red: '#d8322b', green: '#5aa04a', steel: '#c4ced9', dark: '#8fa0b4', whale: '#6fb7d8', belly: '#d8f0f8' };

// ---- the pictures. a and b are the two drinks, bright once they are poured
const COUPE = ['o.......o', 'oaaaaaaao', '.oaaaaao.', '..ooooo..', '....o....', '....o....', '..ooooo..'], MUG = ['ooooooo..', 'obbbbbooo', 'obbbbbo.o', 'obbbbbo.o', 'obbbbbooo', 'obbbbbo..', 'ooooooo..'], TALL = ['.o.....o.', '.obbbbbo.', '.obbbbbo.', '.obbbbbo.', '.oaaaaao.', '.oaaaaao.', '.ooooooo.'];
const KIND = [{ rows: COUPE, wants: CORAL }, { rows: MUG, wants: AMBER }, { rows: TALL, wants: CORAL | AMBER }];
const SHAKER = ['..ww..', '..ww..', '.wwww.', 'dddddd', 'wwwwww', 'wwwwww', 'wwwwww', 'dwwwwd', '.wwww.', '.dddd.'], CHERRY = ['..g.', '.g..', 'rrr.', 'rwr.', 'rrr.'], TIP = ['.ggg.', 'gwggg', 'ggggg', 'ggggg', '.ggg.'], WHALE = ['..........p.p.', '...........p..', '..www......w.w', '.wwwwwww...www', 'wkwwwwwwww.ww.', 'wwwwwwwwwwwww.', '.bbbbbwwwww...', '..bbbbbb......'];
const INK = { coral: { o: '#ffb3a6' }, amber: { o: '#ffdc9a' }, both: { o: C.glass } };
const FONT = { A: 'ehvhh', B: 'uhuhu', C: 'fgggf', D: 'uhhhu', E: 'vgugv', F: 'vgugg', G: 'fgjhf', H: 'hhvhh', I: 'e444e', J: '722ic', K: 'hisih', L: 'ggggv', M: 'hrlhh', N: 'hpljh', O: 'ehhhe', P: 'uhugg', Q: 'ehlid', R: 'uhuih', S: 'fge1u', T: 'v4444', U: 'hhhhe', V: 'hhha4', W: 'hhlrh', X: 'ha4ah', Y: 'ha444', Z: 'v248v', 0: 'ejlpe', 1: '4c44e', 2: 'u1egv', 3: 'u1e1u', 4: 'iiv22', 5: 'vgu1u', 6: 'eguhe', 7: 'v1244', 8: 'ehehe', 9: 'ehf1e', '.': '00004', '!': '44404', '-': '00e00', '+': '04e40', ':': '04040', '’': '44000' }; // five dots by five: each row is one digit in base 32

export function lastCall({ best = 0, noise = () => {}, names = ['A', 'B'], rnd = Math.random } = {}) {
  const s = { state: 'title', score: 0, best, lives: 3, round: 0, x: W / 2, combo: 0, trays: [], pours: [], tips: [], bits: [], words: [], whale: null, names }; let wait = 0, held = 0, cool = 0, t = 0, next = 0, kick = 0; // state: title (it plays by itself), ready (a round is about to start), play, over
  const mult = () => Math.min(5, 1 + Math.floor(s.combo / 5)), spot = (tray, i) => ((tray.x + i * SLOT) % LONG + LONG) % LONG - (LONG - W) / 2, say = (text, x, y, c = C.white) => s.words.push({ text: String(text), x, y, c, left: .8 });
  const burst = (x, y, c, n = 8) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.28, v = 18 + rnd() * 34; s.bits.push({ x, y, u: Math.cos(a) * v, v: Math.sin(a) * v - 14, c, left: .35 + rnd() * .3 }); } };
  function gain(n, x, y) { s.score += n; if (s.state === 'title') return; say(n, x, y, n > 40 ? C.gold : C.white); }
  function round(n) { // the trays of a round, one above the other, out of sight at first
    s.round = n; s.trays = []; s.pours = []; s.tips = []; const many = Math.min(9, 2 + n), full = Math.min(.8, .42 + n * .05), tall = n < 3 ? 0 : Math.min(.35, .08 * (n - 1));
    for (let r = 0; r < many; r++) { const g = Array.from({ length: 8 }, () => (rnd() < full ? { k: rnd() < tall ? 2 : rnd() < .5 ? 0 : 1, has: 0, jolt: 0 } : null)); if (!g.some(Boolean)) g[Math.floor(rnd() * 8)] = { k: r % 2, has: 0, jolt: 0 }; s.trays.push({ g, x: rnd() * LONG, y: TOP - 8 - r * STEP, v: (r % 2 ? -1 : 1) * (9 + n * 2.4 + rnd() * 5) }); }
    wait = 1.7; next = 9 + rnd() * 9; s.whale = null; if (s.state !== 'title') { s.state = 'ready'; noise('round'); }
  }
  function begin() { Object.assign(s, { state: 'ready', score: 0, lives: 3, combo: 0, x: W / 2, bits: [], words: [] }); round(1); }
  function title() { Object.assign(s, { state: 'title', score: 0, combo: 0, lives: 3, bits: [], words: [] }); round(2 + Math.floor(rnd() * 3)); }
  function pour(drink) { if (cool > 0 || s.pours.length > 2) return; cool = .16; kick = .1; s.pours.push({ x: s.x, y: BAR - 12, drink }); noise('pour'); }
  function land(p) { // whether this pour met something
    if (s.whale && p.y < TOP + 4 && Math.abs(p.x - s.whale.x) < 9) { gain(200, s.whale.x, TOP + 6); burst(s.whale.x, TOP, C.whale, 14); s.whale = null; noise('whale'); return true; }
    for (const tray of s.trays) { if (p.y > tray.y + 6 || p.y < tray.y - 4 || tray.y < 6) continue;
      for (let i = 0; i < 8; i++) { const g = tray.g[i]; if (!g) continue; const x = spot(tray, i); if (Math.abs(x - p.x) > 5.5) continue; const { wants } = KIND[g.k];
        if (!(wants & p.drink) || g.has & p.drink) { s.combo = 0; g.jolt = .3; tray.y += 4; burst(x, tray.y, p.drink === CORAL ? C.coral : C.amber, 6); noise('wrong'); return true; } // the wrong drink: it splashes, and the tray sinks a little
        g.has |= p.drink; if (g.has !== wants) { noise('half'); return true; }
        s.combo++; gain((g.k === 2 ? 30 : 10) * mult(), x, tray.y - 2); burst(x, tray.y + 2, p.drink === CORAL ? C.coral : C.amber); noise('serve', Math.min(12, s.combo)); tray.g[i] = null; if (rnd() < .16) s.tips.push({ x, y: tray.y + 4 }); return true; } }
    return false;
  }
  function crash(tray) { for (let i = 0; i < 8; i++) if (tray.g[i]) burst(spot(tray, i), BAR - 4, C.glass, 7); s.trays.splice(s.trays.indexOf(tray), 1); for (const q of s.trays) q.y -= 26; s.combo = 0; if (s.state === 'title') return; s.lives--; noise('crash'); if (s.lives < 1) { s.state = 'over'; wait = 1.2; s.fresh = s.score > s.best; s.best = Math.max(s.best, s.score); noise('over'); } }
  function pilot() { // how the machine plays by itself while it waits for somebody
    let to = null; for (const tray of s.trays) { if (tray.y < 10 || (to && tray.y < to.y)) continue; for (let i = 0; i < 8; i++) { const g = tray.g[i]; if (!g) continue; const x = spot(tray, i) + tray.v * (BAR - 12 - tray.y) / POUR; if (x < 6 || x > W - 6) continue; if (!to || tray.y > to.y || Math.abs(x - s.x) < Math.abs(to.x - s.x)) to = { x, y: tray.y, drink: KIND[g.k].wants & ~g.has & CORAL || AMBER }; } }
    if (!to) return 0; const d = to.x - s.x; if (Math.abs(d) > 1.6) return d < 0 ? LEFT : RIGHT; return s.pours.length ? 0 : to.drink === CORAL ? A : B;
  }
  function step(dt, keys = 0) {
    dt = Math.min(.05, dt); t += dt; cool -= dt; kick -= dt; if (s.state === 'title') keys = pilot(); const down = keys & ~held; held = s.state === 'title' ? 0 : keys;
    for (const b of s.bits) { b.left -= dt; b.x += b.u * dt; b.y += b.v * dt; b.v += 90 * dt; } s.bits = s.bits.filter((b) => b.left > 0); for (const w of s.words) { w.left -= dt; w.y -= 9 * dt; } s.words = s.words.filter((w) => w.left > 0);
    if (s.state === 'over') { if ((wait -= dt) < 0 && down & (A | B)) begin(); return; }
    s.x = Math.max(5, Math.min(W - 5, s.x + ((keys & RIGHT ? 1 : 0) - (keys & LEFT ? 1 : 0)) * 92 * dt)); if (s.state === 'ready') { if ((wait -= dt) < 0) s.state = 'play'; return; }
    if (down & A) pour(CORAL); else if (down & B) pour(AMBER);
    const low = Math.max(...s.trays.map((q) => q.y)), fall = (2.6 + s.round * .55) * (low < TOP + 20 ? 6 : 1); for (const tray of s.trays) { tray.y += fall * dt; tray.x += tray.v * dt; for (const g of tray.g) if (g?.jolt > 0) g.jolt -= dt; }
    s.pours = s.pours.filter((p) => { p.y -= POUR * dt; if (land(p)) return false; if (p.y > 8) return true; s.combo = 0; return false; }); for (const tray of [...s.trays]) { if (!tray.g.some(Boolean)) s.trays.splice(s.trays.indexOf(tray), 1); else if (tray.y > BAR - 9) { crash(tray); if (s.state === 'over') return; } }
    s.tips = s.tips.filter((q) => { q.y += 38 * dt; if (q.y > BAR - 11 && Math.abs(q.x - s.x) < 7) { gain(25 * mult(), q.x, BAR - 16); noise('tip'); return false; } return q.y < BAR; });
    if (s.whale) { s.whale.x += s.whale.v * dt; if (Math.abs(s.whale.x - W / 2) > W / 2 + 12) s.whale = null; } else if ((next -= dt) < 0) { next = 14 + rnd() * 10; const way = rnd() < .5 ? 1 : -1; s.whale = { x: W / 2 - way * (W / 2 + 10), v: way * 26 }; noise('swim'); }
    if (!s.trays.length) { if (s.state === 'title') round(2 + Math.floor(rnd() * 3)); else { s.score += 100 * s.round; round(s.round + 1); s.bonus = 100 * (s.round - 1); } }
  }

  // ---- drawing it, on a canvas of any size
  const kept = new Map(); function sprite(name, rows, ink, flip) { let c = kept.get(name); if (c) return c; c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length; const g = c.getContext('2d'); rows.forEach((r, y) => [...r].forEach((k, x) => { if (!ink[k]) return; g.fillStyle = ink[k]; g.fillRect(flip ? c.width - 1 - x : x, y, 1, 1); })); kept.set(name, c); return c; }
  const glass = (g) => sprite(`glass ${g.k} ${g.has}`, KIND[g.k].rows, { o: [INK.coral, INK.amber, INK.both][g.k].o, a: g.has & CORAL ? C.coral : C.dimCoral, b: g.has & AMBER ? C.amber : C.dimAmber });
  function draw(g) {
    const k = g.canvas.width / W, box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, put = (c, x, y, big = 1) => g.drawImage(c, Math.round(x - c.width * big / 2), Math.round(y), c.width * big, c.height * big), wide = (str, big) => (str.length * 6 - 1) * big;
    const text = (str, x, y, { c = C.white, big = 1, at = 0 } = {}) => { str = String(str); x = Math.round(x - wide(str, big) * at); g.fillStyle = c; for (const ch of str) { const f = FONT[ch]; if (f) for (let r = 0; r < 5; r++) { const bits = parseInt(f[r], 32); for (let i = 0; i < 5; i++) if (bits & 16 >> i) g.fillRect(x + i * big, y + r * big, big, big); } x += 6 * big; } }, mid = (str, y, c, big) => { text(str, W / 2 + big, y + big, { c: C.night, big, at: .5 }); text(str, W / 2, y, { c, big, at: .5 }); };
    g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingEnabled = false; box(0, 0, W, H, C.night); for (let i = 0; i < 40; i++) box((i * 47 + 9) % W, ((i * 31 + 5 - t * (2 + i % 3)) % 104 + 104) % 104 + 11, 1, 1, C.far); // bubbles, a long way off
    g.save(); g.beginPath(); g.rect(0, 11, W, BAR - 9); g.clip();
    for (const tray of s.trays) { if (tray.y < 2) continue; const y = Math.round(tray.y); box(0, y + 7, W, 1, C.tray); for (let i = 0; i < 12; i++) box(((tray.x + i * 16) % LONG + LONG) % LONG - 8, y + 7, 3, 1, C.dark); for (let i = 0; i < 8; i++) if (tray.g[i]) put(glass(tray.g[i]), spot(tray, i) + (tray.g[i].jolt > 0 ? Math.sin(t * 60) : 0), y); }
    if (s.whale) put(sprite(`whale ${s.whale.v > 0}`, WHALE, { w: C.whale, b: C.belly, k: C.night, p: C.glass }, s.whale.v > 0), s.whale.x, TOP - 4 + Math.sin(t * 3));
    for (const p of s.pours) { box(Math.round(p.x) - 1, Math.round(p.y), 2, 4, p.drink === CORAL ? C.coral : C.amber); box(Math.round(p.x), Math.round(p.y) + 5, 1, 2, p.drink === CORAL ? C.coral : C.amber); } for (const q of s.tips) put(sprite('tip', TIP, { g: C.gold, w: C.white }), q.x, q.y - 5); for (const b of s.bits) box(Math.round(b.x), Math.round(b.y), 1, 1, b.c); for (const w of s.words) text(w.text, w.x, Math.round(w.y), { c: w.c, at: .5 }); g.restore();
    box(0, BAR, W, H - BAR, C.wood); box(0, BAR, W, 1, C.edge); for (let i = 0; i < 6; i++) box(i * 31 - 4, BAR + 4 + i % 3 * 4, 22, 1, '#693a1f'); if (s.state !== 'over') put(sprite('shaker', SHAKER, { w: C.steel, d: C.dark }), s.x, BAR - 10 + (kick > 0 ? 1 : 0));
    box(0, 0, W, 10, '#0c1636'); text(String(s.score).padStart(5, '0'), 3, 3); if (s.state === 'title') text(`BEST ${s.best}`, W - 3, 3, { c: C.gold, at: 1 }); else { for (let i = 0; i < s.lives; i++) put(sprite('cherry', CHERRY, { r: C.red, w: '#ffc9c0', g: C.green }), W - 6 - i * 7, 3); if (mult() > 1) text(`X${mult()}`, W / 2, 3, { c: C.gold, at: .5 }); }
    const card = (y, h) => { g.globalAlpha = .82; box(10, y, W - 20, h, C.night); g.globalAlpha = 1; box(10, y, W - 20, 1, C.gold); box(10, y + h - 1, W - 20, 1, C.gold); };
    if (s.state === 'title') { card(62, 36); mid('LAST CALL', 68, C.gold, 2); if (t % 1.4 < .95) mid('PRESS TO PLAY', 86, C.white, 1); }
    if (s.state === 'ready') { const first = s.round < 3, tall = s.round === 3; card(32, first ? 58 : tall ? 46 : 32); mid(`ROUND ${s.round}`, 38, C.gold, 2); if (first) { [[COUPE, 0, CORAL, s.names[0], C.coral, 'COUPES'], [MUG, 1, AMBER, s.names[1], C.amber, 'MUGS']].forEach(([, n, has, name, c, what], i) => { put(glass({ k: n, has }), 34, 56 + i * 15); text(`${name} FILLS`, 48, 57 + i * 15, { c }); text(what, 96, 57 + i * 15, { c }); }); } else if (tall) { put(glass({ k: 2, has: 3 }), 30, 59); text('TALL ONES WANT BOTH', 38, 60, { c: C.white }); } else mid(`BONUS ${s.bonus || 0}`, 54, C.white, 1); }
    if (s.state === 'over') { card(30, 62); mid('LAST CALL!', 36, C.gold, 2); mid(`SCORE ${s.score}`, 54, C.white, 1); mid(s.fresh ? 'A NEW BEST!' : `BEST ${s.best}`, 65, s.fresh ? C.gold : C.white, 1); if (wait < 0 && t % 1.2 < .85) mid(`${s.names[0]} TO PLAY AGAIN`, 79, C.coral, 1); }
  }
  title(); return { s, step, draw, begin, title, spot, wants: (g) => KIND[g.k].wants & ~g.has, BAR, POUR };
}
