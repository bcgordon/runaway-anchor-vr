// What people can choose about how they look. Used by the page and the stand (src/picker.js), by the people themselves (src/friend.js), and by scripts/crew.mjs, which shapes every part.
// A look is a short word: one of the six crew, or `own.` and one choice from each row, such as own.f.4.1.bob.1.none.none.none.coat
export const CREW = ['reader', 'captain', 'sailor', 'keeper', 'swimmer', 'diver'];
// skin and lips
export const SKINS = [[0xf1cbaa, 0xc97a6c], [0xecb498, 0xc66f64], [0xe6b189, 0xc4705f], [0xd89a6c, 0xb5614f], [0xc08457, 0xa3513f], [0x9c5d36, 0x9a4d3a], [0x7c4a2d, 0x8a4236], [0x5b3421, 0x743a30], [0x4a2b1d, 0x68362d]];
export const EYES = [[0x26150d, 'Dark brown'], [0x5a3218, 'Brown'], [0x7a6a34, 'Hazel'], [0x5f7a4c, 'Green'], [0x5f7079, 'Gray'], [0x4f86a3, 'Blue']];
export const TINTS = [[0x1f1a1e, 'Black'], [0x3a2318, 'Dark brown'], [0x5e4029, 'Brown'], [0x7b6350, 'Light brown'], [0xb08f62, 'Dark blond'], [0xc99a4e, 'Blond'], [0xb0501f, 'Red'], [0x8f8a86, 'Gray'], [0xc9c4bd, 'Silver'], [0xe8e1d5, 'White']];
const colors = (list) => list.map(([c, n], i) => [String(i), n, c]);
// `page` is which of the two pages on the stand a row is on.
export const ROWS = [
  { key: 'gender', page: 0, name: 'Gender', of: [['f', 'Woman'], ['m', 'Man']] },
  { key: 'skin', page: 0, name: 'Skin', of: SKINS.map(([c], i) => [String(i), `Skin tone ${i + 1} of ${SKINS.length}`, c]) },
  { key: 'eyes', page: 0, name: 'Eyes', of: colors(EYES) },
  { key: 'hair', page: 0, name: 'Hair', of: [['short', 'Short'], ['side', 'Side part'], ['thin', 'Thinning'], ['cropped', 'Cropped'], ['bald', 'Bald'], ['bob', 'Bob'], ['layers', 'Layered'], ['long', 'Long'], ['pony', 'Ponytail'], ['bun', 'Bun'], ['curls', 'Short curls'], ['ringlets', 'Long curls'], ['afro', 'Afro'], ['cap', 'Red cap']] },
  { key: 'tint', page: 0, name: 'Hair color', of: colors(TINTS) },
  { key: 'beard', page: 1, name: 'Beard', of: [['none', 'None'], ['short', 'Short'], ['chin', 'Gray chin'], ['full', 'Full']] },
  { key: 'glasses', page: 1, name: 'Glasses', of: [['none', 'None'], ['dark', 'Dark'], ['gold', 'Gold'], ['up', 'Pushed up']] },
  { key: 'ears', page: 1, name: 'Earrings', of: [['none', 'None'], ['hoops', 'Hoops'], ['drops', 'Drops']] },
  { key: 'top', page: 1, name: 'Top', of: [['coat', 'Peacoat'], ['roll', 'Roll-neck'], ['shirt', 'Sailor shirt'], ['jacket', 'Jacket'], ['parka', 'Parka'], ['knit', 'Patterned knit'], ['apron', 'Apron'], ['olive', 'Olive shirt']] },
];
export const PAGES = ['Head', 'Extras'];
export const TOPS = { coat: [0x27466a, 0x33597f], roll: [0xdc9a2a, 0xb98020], shirt: [0xf2ead8, 0x29496e, 0x29496e], jacket: [0xd9583f, 0x2b4a6a], parka: [0x7a6a35, 0x25305a], knit: [0x4d5d66, 0x414e56, 0x8fb3bd], apron: [0x5a4840, 0x4c3d36], olive: [0x4c5a2e, 0x5f713a] }; // the sleeve, its hem, and a stripe if it has one
// Arms end halfway down the upper arm, and the hands go by themselves: what would be between them, elbows and all, is left to the imagination.
// SHOULDER: where a sleeve turns, from the middle of the head, in metres, on somebody one wide. WIDE: how wide each of us is
export const SHOULDER = [.158, -.252, -.016], WIDE = { f: .84, m: 1.02, reader: .86, captain: 1.02, sailor: 1, keeper: .92, swimmer: .84, diver: 1.04 };
export const wideOf = (look) => WIDE[parse(look)?.gender ?? look] ?? 1;
export const START = { gender: 'f', skin: '3', eyes: '1', hair: 'short', tint: '1', beard: 'none', glasses: 'none', ears: 'none', top: 'coat' };
export const write = (o) => `own.${ROWS.map((r) => o[r.key]).join('.')}`;
export function parse(look) { if (typeof look !== 'string' || !look.startsWith('own.')) return null; const p = look.split('.').slice(1); return p.length === ROWS.length && ROWS.every((r, i) => r.of.some(([k]) => k === p[i])) ? Object.fromEntries(ROWS.map((r, i) => [r.key, p[i]])) : null; }
export const known = (look) => (CREW.includes(look) || parse(look) ? look : ''); // what comes from someone else's computer is checked before it is used
