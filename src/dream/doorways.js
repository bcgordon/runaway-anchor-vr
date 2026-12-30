// Where each magic door is in the house, shut. hinge: the side it hangs from. open: how far it swings into the room. ry: which way it faces. s: how big the door is there, against its size in the place behind it. flat: a hatch in the ceiling. rooms: where in the house you can see it from (seen, in doors.js).
const PI = Math.PI;
export const DOORS = {
  jungle: { p: [.87, 0, -3], ry: 0, s: 1, color: 0x5d8a4a, hinge: 1, open: 1.66, rooms: ['main'] },
  brook: { p: [-4.6, 0, -1.15], ry: PI / 2, s: 1, color: 0xe2b04a, hinge: -1, open: 1.7, rooms: ['main'] },
  canal: { p: [1.4, 3, -1.02], ry: -PI / 2, s: 1, color: 0x9a86c4, hinge: 1, open: 1.56, rooms: ['hall'] },
  spring: { p: [4.6, 3, .3], ry: -PI / 2, s: 1, color: 0x6fb3cf, hinge: -1, open: 1.75, rooms: ['bath'] },
  falls: { p: [2.6, -2.95, -2.3], ry: -PI / 2, s: 1, color: 0x2f7a80, hinge: -1, open: 1.58, rooms: ['low'] },
  attic: { p: [.45, 5.8, -1.15], ry: 0, s: 1, flat: true, color: 0x6fb0c4, rooms: ['hall'] },
};
// ordinary doors: onto the porch, out to the pool (that one has glass in it), and into the bedroom and the bathroom
export const PLAIN = {
  front: { p: [2.78, 0, 4.1], ry: PI, s: 1, color: 0x2f5f78, hinge: -1, open: 1.62, plain: true, rooms: ['main', 'yard'] },
  back: { p: [2.35, 0, -3], ry: 0, s: 1, color: 0x2f5f78, hinge: 1, open: 1.62, plain: true, glass: true, rooms: ['main', 'pool'] },
  bed: { p: [-1.2, 3, .08], ry: 0, s: 1, color: 0xf4ecdc, hinge: -1, open: 1.5, plain: true, rooms: ['bed', 'hall'] },
  bath: { p: [1.6, 3, .67], ry: PI / 2, s: 1, color: 0xf4ecdc, hinge: -1, open: 1.6, plain: true, rooms: ['bath', 'bed'] },
};
export const LID = { y: -.075, open: 1.72 }; // the hatch: how far under the boards of the porch it lies, and how far it drops
export const DW = .9, DH = 2.08; // the opening
