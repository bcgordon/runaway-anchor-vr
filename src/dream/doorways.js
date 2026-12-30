// Where each magic door is in the house. ry: which way it faces. s: how big the door is there, against its size in the place behind it. flat: a hatch in the ceiling.
const PI = Math.PI;
export const DOORS = {
  spring: { p: [-1.25, 0, -3], ry: 0, s: 1, color: 0x6fb3cf, hinge: -1, open: 1.95 },
  jungle: { p: [.62, 0, -3], ry: 0, s: 1, color: 0x5d8a4a, hinge: 1, open: 1.95 },
  small: { p: [-.315, .1, -3], ry: 0, s: .25, color: 0xc4574a, hinge: -1, open: 2.1 },
  brook: { p: [-4.6, 0, -1.75], ry: PI / 2, s: 1, color: 0xe2b04a, hinge: 1, open: 1.75 },
  falls: { p: [4.6, 0, -1.2], ry: -PI / 2, s: 1, color: 0x2f7a80, hinge: -1, open: 1.75 },
  canal: { p: [-3.0, 0, -3], ry: 0, s: 1, color: 0x9a86c4, hinge: -1, open: 1.95 },
  attic: { p: [1.5, 2.8, 1.0], ry: 0, s: 1, flat: true, color: 0x6fb0c4 },
};
export const DW = .9, DH = 2.08; // the opening
