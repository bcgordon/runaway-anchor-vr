import made from './skins.json' with { type: 'json' };
// What everything in the dream house is made of: photographs of real surfaces, the same as in The Meadows (scripts/dreamskins.py). They all lie on top of each other in one picture, so that a whole room of different things is still drawn in one go. Each corner of a shape knows its skin, and its colour comes from the shape itself, times the light.
// from: which surface. size: how many metres one picture of it covers. k: how strong it is (1 is as photographed). own: the shape has its own layout for it. uvm: it may have one, in metres
const S = (name, from, size, k = 1, o = {}) => ({ name, from, size, k, ...o });
export const SKINS = [
  S('plain', 'plaster', .9, .22), S('wall', 'plaster', 2.6, .24), S('paint', 'oak', .9, .38), S('oak', 'oak', 1.1), S('walnut', 'walnut', 1.0, 1.5), S('mahog', 'sapele', 1.1, 1.25, { uvm: true }), S('floor', 'herring', 1.7), S('planks', 'planks', 2), S('oldfloor', 'oldfloor', 2.2),
  S('brick', 'brick', 1.75), S('linen', 'linen', .42, 1.3), S('velour', 'velour', .5, 1.5), S('leather', 'leather', .5, 1.1, { uvm: true }), S('tiles', 'tiles', 1.3), S('stone', 'stone', 2.2), S('slab', 'plaster', 1.3, 1.05), S('rock', 'rock', 1.9, 1), S('grass', 'grass', 1.5), S('duff', 'duff', 2.4), S('bark', 'bark', .95), S('crown', 'crown', 1.5, .95), S('fir', 'fir', 1.9), S('shingle', 'shingle', 1.45), S('china', 'plaster', 1.2, .12), S('paper', 'linen', .5, .4),
  S('potted', 'potted', 0, 1, { own: true }), S('stem', 'stem', 0, 1, { own: true }), S('pachira', 'pachira', 0, 1, { own: true }), S('calathea', 'calathea', 0, 1, { own: true }), S('armchair', 'armchair', 0, 1, { own: true, mono: true }), S('chair', 'chair', 0, 1, { own: true }), S('table', 'table', 0, 1, { own: true }), S('side', 'side', 0, 1, { own: true }),
  S('blade', 'calathea', 0, .8, { own: true, mono: true }), // one leaf, for all the leaves that are a strip with a fold
  S('twig', 'twig', 0, 1, { own: true }), S('branch', 'branch', 0, 1, { own: true }), S('fern', 'fern', 0, 1, { own: true }), S('tuft', 'tuft', 0, 1, { own: true }), // with air round them: these are cut out
  S('bare', 'plaster', 1, 0),
];
export const ID = Object.fromEntries(SKINS.map((s, i) => [s.name, i])), LAYERS = made.layers, FROM = made.from, CARDS = ['twig', 'branch', 'fern', 'tuft'];
// for the headset: [which picture, how strong, the lightest it gets, 0] and which way the colour leans, for every skin
export const table = () => SKINS.map((s) => { const f = FROM[s.from]; return { a: [f.layer ?? 0, s.k, f.top, s.mono ? 1 : 0], b: f.axis.map((v) => (s.mono ? 0 : v * Math.min(1, s.k))) }; });
export const mean = (name) => FROM[SKINS[ID[name]].from].mean;
// where on its picture a shape's own layout lies, for the ones that share a picture
export const place = (name) => FROM[SKINS[ID[name]].from].at || [0, 0, 1];
