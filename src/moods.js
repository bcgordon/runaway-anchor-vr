// The five kinds of lighting every room has, in the order they go round the dial. A room may add one of its own after them.
// How strong each lamp is differs from room to room, so that part is with the room. face: the slice's colour on the dial, and its words.
const NAMED = {
  whiskey: { name: 'Whiskey', face: ['#a8571a', '#fff3dc'], tone: [1, .75, .43], water: [2.6, .95, .32], fill: [.027, .016, .008], dim: [.4, .29, .19], honey: 1 }, // a dark amber room, with the sea outside like whiskey in a glass. tone: the colour every lamp in the room takes on. honey: how far the sea turns to amber (sea/honey.js)
  sunrays: { name: 'Sun rays', face: ['#f6d878', '#3a2212'] },
  late: { name: 'Late night', face: ['#1f6b55', '#f6f1e4'], water: [.3, 1.35, .72], dim: [.19, .6, .47], fill: [.012, .05, .032] }, // the lamps are low and the sea glows green
  last: { name: 'Last call', face: ['#2a1712', '#ffbe72'], rays: 0, dim: [.13, .15, .2], fill: [.008, .007, .008], deep: 1.3 }, // only the small lamps are still on. deep: over 1 makes shadows darker, and leaves the lamps alone
  blue: { name: 'Blue', face: ['#3448b8', '#f6f1e4'], water: [.7, .9, 1.6], dim: [.42, .5, .88], hue: [0x2a40ff, 0x6a7cff, 3] }, // deep blue all round, with the small lamps by the seats left warm. hue: see baker.js
  movie: { name: 'Movie', face: ['#17141c', '#e9d9b8'], rays: 0, dim: [.13, .14, .19], fill: [.011, .01, .013], ember: .16, lit: .03, plate: .4 }, // for watching the big screen, and only in the two rooms that have one, as the last on their dials: everything turned down very low, but nothing quite dark. ember: how much is left of the glow of the lamps themselves, 1 being the usual. lit: how bright a picture under its own lamp is. plate: the same for the dial, the holiday lights and their switch
};
// The colour the sea turns to in Whiskey: the first for its darker parts, and the second added where it is bright. For the shader (sea/honey.js) and the bake (scripts/bake.mjs).
export const HONEY = [[.63, .22, .035], [.33, .19, .04]];
// Out of doors the sky does the work, so Whiskey there is the last hour of the sun: no amber lamps, and no amber sea.
export const SUNDOWN = { tone: null, water: null, honey: 0, dim: [1, 1, 1] };
// The lighting every room has when you first come in. Its light files are the ones fetched before you arrive (openLights and fetchLights in place.js).
export const FIRST = 'blue';
export const moods = (room) => Object.fromEntries(Object.entries(room).map(([k, m]) => [k, { ...NAMED[k], ...m }]));
