// Where you arrive in each place, and where you can sit. y: how high the seat is. face: which way you look, 0 being away from the door you came in by. look: a little up, or down. floor: how high the floor is there.
import { PIANO, CHAIRS } from './switches.js';
const PI = Math.PI, UP = 3, LOW = -2.95, seat = (x, y, z, face, look = -.08, floor = 0) => ({ x, y, z, face, look, floor }), ry = (a) => a + PI;
export const NAMES = { home: 'Home', jungle: 'The jungle pool', spring: 'The spring', falls: 'Behind the waterfall', brook: 'The willow brook', canal: 'The canal town', attic: 'The porch above the clouds' };
export const START = { home: [.3, 2.85, .12], jungle: [0, -1.1, 0], spring: [0, -1.1, 0], falls: [0, -1.1, 0], brook: [0, -1.1, 0], canal: [0, -1.1, 0], attic: [0, -1.25, 0] };
export const SEATS = {
  home: [/* round the big screen: three on the couch, the round cushion, and the two armchairs by the window */ ...[-.33, .25, .83].map((x) => seat(x, .54, .5, PI - (x - .3) * .22, .1)), seat(1.78, .39, 2.2, PI - .66, .14), ...CHAIRS.map((c) => seat(c.x, .46, c.z, ry(c.a), -.02)),
    /* the table for two */ ...[-.3, -.3 + PI].map((a) => seat(3.55 + Math.sin(a) * .8, .47, 1.78 + Math.cos(a) * .8, ry(a + PI))),
    /* at the piano */ seat(PIANO.x, .52, PIANO.z + .74, 0),
    /* the office */ seat(-2.85, .47, 5.68, PI, -.02),
    /* upstairs: the bed, the window, the chair by the lamp */ seat(-2.67, 3.62, .74, PI, -.04, UP), seat(3.66, 3.505, 3.8, PI / 2, -.08, UP), seat(3.95, 3.46, 2.02, ry(-.62), -.08, UP),
    /* the basement: the couch, by the fire, the chess table */ ...[-1.15, -.6, -.05].map((x) => seat(x, LOW + .55, .32, PI, -.02, LOW)), seat(-3.05, LOW + .52, 1.75, ry(PI + 1.05), -.12, LOW), ...[.35, .35 + PI].map((a) => seat(1.55 + Math.sin(a) * .8, LOW + .47, 1.3 + Math.cos(a) * .8, ry(a + PI), -.16, LOW)),
    /* outside */ seat(.1, .4, 5.5, PI + .16), seat(1.5, .4, 5.5, PI - .16), seat(-6.7, .2, 10.7, ry(.5)),
    /* out at the back: the porch, the long chairs in the sun, and the jacuzzi, up to your chest: */ seat(.35, .4, -4.75, .14), seat(1.7, .4, -4.75, -.14), ...[-2.35, -.55].map((x) => seat(x, .09, -12.72, PI, -.08, -.33)), /* three of them facing the big screen, one looking back at the house */ ...[-.9, 0, .9].map((a) => seat(4.2 + Math.sin(a) * .72, -.4, -9.7 + Math.cos(a) * .72, .06 + a * .13, .16, -.33)), seat(4.2, -.4, -10.42, PI, -.06, -.33)],
  jungle: [seat(2.75, .73, -3.2, .3)], spring: [seat(-.45, .29, -3.35, .5), seat(1.15, .27, -3.45, -.5), /* on the bench under the water, up to your chest */ ...[-.3, .3].map((e) => seat(-2.86 + Math.cos(.95) * e, -.95, -5.0 + Math.sin(.95) * e, -.95, .02, -1.55))], brook: [seat(-.62, .22, -3.7, .35), seat(.75, .22, -3.75, -.35), seat(2.75, .66, -2.25, -.09)],
  falls: [seat(-2.2, .47, -2.61, 0), seat(-1.3, .47, -2.61, 0), seat(-.4, .47, -2.61, 0), seat(-3.95, .47, -4.1, ry(PI / 2 + .35)), seat(3.75, .51, -4.3, ry(-PI / 2 - .5))], canal: [seat(2.35, .51, -1.35, ry(-PI / 2 + .1))],
  attic: [seat(-1.85, .65, -1.35, 0)],
};
