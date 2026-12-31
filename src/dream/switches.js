// The lamps of the dream house, each with a switch of its own, and the little boards on the walls that work them all. Used where the house is made (src/dream/places), where its light is worked out (scripts/bake.mjs), and by src/dream/lights.js, which switches them.
// at: where to point, and how far round it still counts: [x, y, z, r]. day: also lit in the morning, because no window reaches there. rooms: where you can see it from (seen, in doors.js).
const UP = 3, LOW = -2.95, PI = Math.PI;
export const LAMPS = {
  living: { label: 'The lamp by the armchairs', at: [[-4.3, 1.5, .8, .3]], rooms: ['main'] },
  table: { label: 'The lamp over the table', at: [[3.55, 1.84, 1.78, .32]], rooms: ['main'] },
  kitchen: { label: 'The kitchen lamp', at: [[3.62, 2.08, -1.55, .28]], rooms: ['main'] },
  desk: { label: 'The desk lamp', at: [[-2.21, 1.11, 6.62, .22]], rooms: ['main'] },
  office: { label: 'The office lamp', at: [[-2.85, 2.08, 5.3, .28]], rooms: ['main'] },
  piano: { label: 'The lamp on the piano', at: [[-1.75, 1.29, 2.12, .22]], rooms: ['main'] },
  books: { label: 'The lamps over the bookshelves', at: [[-1.95, 1.56, -1.4, .2], [-3.02, 2.38, -1.4, .2]], rooms: ['main'] },
  stairs: { label: 'The lamp on the stairs', at: [[-.95, -.88, -2.88, .22]], rooms: ['shaft', 'low'], day: true },
  hall: { label: 'The hall lamps', at: [[-2.55, UP + 2.12, -1.02, .26], [-3.42, UP + 1.78, -.2, .2]], rooms: ['hall'], day: true },
  bedleft: { label: 'The lamp by the bed', at: [[-4.21, UP + .82, .28, .22]], rooms: ['bed'] },
  bedright: { label: 'The lamp by the bed', at: [[-1.89, UP + .82, .28, .22]], rooms: ['bed'] },
  reading: { label: 'The reading lamp', at: [[3.18, UP + 1.44, 1.76, .28]], rooms: ['bed'] },
  bedroom: { label: 'The bedroom lamp', at: [[-1.2, UP + 2.13, 2.2, .3]], rooms: ['bed'] },
  vanity: { label: 'The lamps by the mirror', at: [[1.71, UP + 1.76, -2.12, .2], [1.71, UP + 1.76, -.98, .2]], rooms: ['bath'] },
  bathroom: { label: 'The bathroom lamp', at: [[3.0, UP + 2.12, -.55, .28]], rooms: ['bath'] },
  fire: { label: 'The fire', at: [[-4.3, LOW + .4, .7, .42]], rooms: ['low'], day: true },
  shelf: { label: 'The lamp on the shelf', at: [[-3.05, LOW + 1.67, -1.77, .24]], rooms: ['low'], day: true },
  chess: { label: 'The lamp over the chess table', at: [[1.55, LOW + 1.84, 1.3, .32]], rooms: ['low'], day: true },
  denwall: { label: 'The wall lamps', at: [[.9, LOW + 1.78, -2.89, .2], [2.49, LOW + 1.78, -.2, .2], [1.35, LOW + 1.78, 3.29, .2], [-2.75, LOW + 1.78, 3.29, .2]], rooms: ['low'], day: true },
  porch: { gain: 5, label: 'The porch lantern', at: [[3.56, 1.88, 4.42, .25]], rooms: ['yard'] },
  path: { gain: 2.2, label: 'The lanterns along the path', at: [], rooms: ['yard'] },
  backporch: { gain: 5, label: 'The lantern at the back', at: [[1.57, 1.88, -3.3, .25]], rooms: ['pool'] },
  patio: { label: 'The patio lights', at: [], rooms: ['pool'] },
  pool: { label: 'The pool lights', at: [], rooms: ['pool'] },
  tub: { label: 'The hot tub', at: [[4.75, .1, -8.7, .17]], rooms: ['pool'], tub: true }, // its light goes with the bubbles
};
// The boards on the walls. house: morning or night, and all the lamps at once. pool: what is out at the back
export const PLATES = [
  { kind: 'house', p: [3.62, 1.36, 4.1], ry: PI, rooms: ['main'] }, { kind: 'house', p: [-.33, UP + 1.36, .08], ry: 0, rooms: ['bed'] }, { kind: 'house', p: [.42, LOW + 1.4, -3], ry: 0, rooms: ['low'] },
  { kind: 'pool', p: [1.57, 1.3, -3.2], ry: PI, rooms: ['pool'] },
];
export const PLATE = { house: [.36, .27], pool: [.36, .36] };
export const MAC = { x: -2.85, y: 1.115, z: 6.64, w: .74, h: .505 }; // the screen on the office desk
export const PIANO = { x: -1.75, z: 2.15 }; // where the keys begin, near enough. The tail is at z - 1.15, and you play with your back to the office
export const CHAIRS = [{ x: -3.78, z: -.02, a: PI / 2 - .52 }, { x: -3.78, z: 1.62, a: PI / 2 + .52 }]; // the armchairs by the window. a: which way they face
export const SCREEN = { x: 3.9, y: 1.46, z: -13.34, k: 1.6 }; // the big screen out at the back, seen from the jacuzzi. k: so many times the size of the one indoors (TV in src/dream/hifi.js)
export const SUN = [-.8, .52, .14], MOON = [.32, .82, -.47];
// How much of each sort of light there is by morning and by night. All of it is worked out once at full strength (scripts/bake.mjs) and mixed when the house is packed (scripts/dream.mjs), so this can be changed without working it out again. self: what glows and isn't a lamp. fill: a little everywhere
// INSIDE: what is in the rooms gets this much more of it, the way your eyes open up when you come in from the garden.
export const INSIDE = { morning: 3.4, night: 1.1 };
export const MIXES = {
  morning: { sun: [1.08, 1, .84], sky: [1.12, 1.06, 1], self: [1, 1, 1], fill: [.085, .08, .07] },
  night: { moon: [.15, .2, .31], sky: [.024, .036, .064], self: [.62, .62, .66], fill: [.010, .012, .018] },
};
