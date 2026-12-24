// What people can choose about how they look. Used by the page and the stand (src/picker.js), by the people themselves (src/friend.js), and by scripts/crew.mjs, which shapes every part.
// A look is a short word: one of the six crew, or `own.` and one choice from each row, such as own.f.4.bob.1.none.coat
export const CREW = ['reader', 'captain', 'sailor', 'keeper', 'swimmer', 'diver'];
// skin, lips, and the color of the eyes
export const SKINS = [[0xf1cbaa, 0xc97a6c, 0x3f7488], [0xe6b189, 0xc4705f, 0x4e6e3a], [0xd89a6c, 0xb5614f, 0x4a2c18], [0xc08457, 0xa3513f, 0x4a2c18], [0x9c5d36, 0x9a4d3a, 0x3d2212], [0x7c4a2d, 0x8a4236, 0x2e1a10], [0x5b3421, 0x743a30, 0x26150d], [0x4a2b1d, 0x68362d, 0x1f110b]];
export const TINTS = [[0x1f1a1e, 'Black'], [0x3a2318, 'Dark brown'], [0x6e4426, 'Brown'], [0xc99a4e, 'Blond'], [0xb0501f, 'Red'], [0x8f8a86, 'Gray'], [0xe8e1d5, 'White']];
export const ROWS = [
  { key: 'gender', name: 'Gender', of: [['f', 'Woman'], ['m', 'Man']] },
  { key: 'skin', name: 'Skin', of: SKINS.map(([c], i) => [String(i), `Skin tone ${i + 1} of ${SKINS.length}`, c]) },
  { key: 'hair', name: 'Hair', of: [['short', 'Short'], ['side', 'Side part'], ['bob', 'Bob'], ['long', 'Long'], ['pony', 'Ponytail'], ['bun', 'Bun'], ['curls', 'Curls'], ['afro', 'Afro'], ['cropped', 'Cropped'], ['bald', 'Bald'], ['cap', 'Red cap']] },
  { key: 'tint', name: 'Hair color', of: TINTS.map(([c, n], i) => [String(i), n, c]) },
  { key: 'beard', name: 'Beard', of: [['none', 'None'], ['short', 'Short'], ['full', 'Full']] },
  { key: 'top', name: 'Top', of: [['coat', 'Peacoat'], ['roll', 'Roll-neck'], ['shirt', 'Sailor shirt'], ['jacket', 'Jacket']] },
];
export const TOPS = { coat: [0x27466a, 0x33597f], roll: [0xdc9a2a, 0xb98020], shirt: [0xf2ead8, 0x29496e, 0x29496e], jacket: [0xd9583f, 0x2b4a6a] }; // the sleeve at the wrist: cuff, trim, and a stripe if it has one
export const START = { gender: 'f', skin: '2', hair: 'short', tint: '1', beard: 'none', top: 'coat' };
export const write = (o) => `own.${ROWS.map((r) => o[r.key]).join('.')}`;
export function parse(look) { if (typeof look !== 'string' || !look.startsWith('own.')) return null; const p = look.split('.').slice(1); return p.length === ROWS.length && ROWS.every((r, i) => r.of.some(([k]) => k === p[i])) ? Object.fromEntries(ROWS.map((r, i) => [r.key, p[i]])) : null; }
export const known = (look) => (CREW.includes(look) || parse(look) ? look : ''); // what comes from someone else's computer is checked before it is used
