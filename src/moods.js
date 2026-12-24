// The four kinds of lighting every room has, in the order they go round the dial. A room may add one of its own after them.
// How strong each lamp is differs from room to room, so that part is with the room. face: the slice's colour on the dial, and its words.
const NAMED = {
  evening: { name: 'Evening', face: ['#c9682f', '#fff3dc'], water: [1.1, .7, .9], dim: [.5, .4, .52] }, // the lamps are up and the sea outside has gone to dusk
  sunrays: { name: 'Sun rays', face: ['#f6d878', '#3a2212'] },
  late: { name: 'Late night', face: ['#1f6b55', '#f6f1e4'], water: [.3, 1.35, .72], dim: [.19, .6, .47], fill: [.012, .05, .032] }, // the lamps are low and the sea glows green
  last: { name: 'Last call', face: ['#2a1712', '#ffbe72'], rays: 0, dim: [.13, .15, .2], fill: [.008, .007, .008], deep: 1.3 }, // only the small lamps are still on. deep: over 1 makes shadows darker, and leaves the lamps alone
  amber: { name: 'Amber', face: ['#d9892b', '#2a1208'], tone: [1, .62, .2], water: [.6, .7, 1], fill: [.03, .015, .006], dim: [.46, .3, .17], seaDim: [.13, .17, .27], rays: 0 },
  whiskey: { name: 'Whiskey', face: ['#a8571a', '#fff3dc'], tone: [1, .62, .2], water: [3, .75, .12], fill: [.03, .013, .004], dim: [.42, .26, .13], seaDim: [.95, .95, .95], steep: 1, honey: [.72, .17, 0], beam: [1, .4, .05] },
  candle: { name: 'Candlelight', face: ['#6b2f12', '#ffcf8a'], tone: [1, .56, .18], water: [.8, .6, .6], fill: [.022, .009, .003], dim: [.34, .19, .1], seaDim: [.09, .07, .08], rays: 0, deep: 1.1 },
};
export const moods = (room) => Object.fromEntries(Object.entries(room).map(([k, m]) => [k, { ...NAMED[k], ...m }]));
