// The four kinds of lighting every room has, in the order they go round the dial. A room may add one of its own after them.
// How strong each lamp is differs from room to room, so that part is with the room. face: the slice's colour on the dial, and its words.
const NAMED = {
  evening: { name: 'Evening', face: ['#f6e7b0', '#3a2212'] },
  sunrays: { name: 'Sun rays', face: ['#e8a64c', '#3a2212'] },
  late: { name: 'Late night', face: ['#2b4f86', '#f6f1e4'], water: [.5, .85, 1.5], dim: [.42, .56, .78] },
  last: { name: 'Last call', face: ['#2a1712', '#ffbe72'], rays: 0, dim: [.13, .15, .2], fill: [.008, .007, .008], deep: 1.3 }, // only the small lamps are still on. deep: over 1 makes shadows darker, and leaves the lamps alone
};
export const moods = (room) => Object.fromEntries(Object.entries(room).map(([k, m]) => [k, { ...NAMED[k], ...m }]));
