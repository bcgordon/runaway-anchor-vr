// How a movement travels: a few whole numbers, so that twenty people's fit in one small packet. src/oym/party.js sends them about twelve times a second.
// Somebody is a head and up to two hands. Each is a place, in half millimetres, and a turn, of which the largest of the four numbers is left out, since the other three say what it was.
const STEP = 2000, FULL = 32767, ROOT = Math.SQRT2; // STEP: how many to the metre

function putTurn(v, at, a, i) {
  const l = Math.hypot(a[i], a[i + 1], a[i + 2], a[i + 3]) || 1, q = [a[i] / l, a[i + 1] / l, a[i + 2] / l, a[i + 3] / l]; let big = 0; for (let k = 1; k < 4; k++) if (Math.abs(q[k]) > Math.abs(q[big])) big = k;
  const s = q[big] < 0 ? -1 : 1, rest = [0, 1, 2, 3].filter((k) => k !== big).map((k) => Math.round((q[k] * s * ROOT + 1) / 2 * 16383)); // three of 14 bits, and which one is missing in the bits left over
  v.setUint16(at, rest[0] << 2 | big, true); v.setUint16(at + 2, rest[1] << 2, true); v.setUint16(at + 4, rest[2] << 2, true);
}
function getTurn(v, at) {
  const a = v.getUint16(at, true), big = a & 3, r = [a >> 2, v.getUint16(at + 2, true) >> 2, v.getUint16(at + 4, true) >> 2].map((n) => (n / 16383 * 2 - 1) / ROOT), q = [0, 0, 0, 0]; let k = 0; for (let i = 0; i < 4; i++) if (i !== big) q[i] = r[k++]; q[big] = Math.sqrt(Math.max(0, 1 - r[0] * r[0] - r[1] * r[1] - r[2] * r[2])); return q;
}
const putPlace = (v, at, a) => { for (let i = 0; i < 3; i++) v.setInt16(at + i * 2, Math.max(-FULL, Math.min(FULL, Math.round(a[i] * STEP))), true); }, getPlace = (v, at) => [0, 1, 2].map((i) => v.getInt16(at + i * 2, true) / STEP);

export const MOST = 41; // the most bytes one can take
// pose: { h, r, l: seven numbers each, and an eighth for the shape of a hand; f: the floor; m: muted }, as in src/friend.js. n: counts them, so an old one that comes late is left out
export function pack(pose, n) {
  const b = new Uint8Array(MOST), v = new DataView(b.buffer), { h, r, l } = pose; b[0] = n & 255; b[1] = (r ? 1 : 0) | (l ? 2 : 0) | (pose.m ? 4 : 0); b[2] = (r?.[7] || 0) & 7 | ((l?.[7] || 0) & 7) << 3; v.setInt16(3, Math.round(Math.max(-16, Math.min(16, pose.f || 0)) * STEP), true);
  let at = 5; for (const a of [h, r, l]) if (a) { putPlace(v, at, a); putTurn(v, at + 6, a, 3); at += 12; } return b.subarray(0, at);
}
export const length = (flags) => 17 + (flags & 1 ? 12 : 0) + (flags & 2 ? 12 : 0);
// b: the bytes, from `at` on. Nothing if there are too few of them
export function unpack(b, at = 0) {
  if (b.length < at + 17 || b.length < at + length(b[at + 1])) return null; const v = new DataView(b.buffer, b.byteOffset + at), flags = b[at + 1]; let q = 5; const part = (sign) => { const a = [...getPlace(v, q), ...getTurn(v, q + 6)]; q += 12; if (sign !== undefined) a.push(sign); return a; };
  const h = part(); return { n: b[at], h, r: flags & 1 ? part(b[at + 2] & 7) : null, l: flags & 2 ? part(b[at + 2] >> 3 & 7) : null, f: v.getInt16(3, true) / STEP, b: null, c: null, m: !!(flags & 4), size: q };
}
// Whether number a comes after number b, where they go round: 255 is followed by 0
export const after = (a, b, round = 256) => { const d = (a - b + round) % round; return d > 0 && d < round / 2; };
