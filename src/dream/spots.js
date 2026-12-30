// Where you arrive in each place, and where you can sit. y: how high the seat is. face: which way you look, 0 being away from the door you came in by. look: a little up, or down.
const PI = Math.PI, seat = (x, y, z, face, look = -.08) => ({ x, y, z, face, look }), ry = (a) => a + PI;
export const NAMES = { home: 'Home', jungle: 'The jungle pool', spring: 'The spring', falls: 'Behind the waterfall', brook: 'The willow brook', small: 'The garden after rain', canal: 'The canal town', attic: 'The porch above the clouds' };
export const START = { home: [.2, 2.4, .12], jungle: [0, -1.1, 0], spring: [0, -1.1, 0], falls: [0, -1.1, 0], brook: [0, -1.1, 0], small: [0, -1.1, 0], canal: [0, -1.1, 0], attic: [0, -1.25, 0] };
export const SEATS = {
  home: [seat(-3.79, .47, .15, -PI / 2), seat(-3.79, .47, .8, -PI / 2), seat(-3.79, .47, 1.45, -PI / 2 - .35), seat(-1.75, .52, 2.55, ry(PI + .75)), ...[-1.2, 2.1].map((a) => seat(2.55 + Math.sin(a) * .78, .49, 1.05 + Math.cos(a) * .78, ry(a + PI))), seat(-2.95, .6, 5, 0),
    seat(.1, .4, 5.5, PI + .16), seat(1.5, .4, 5.5, PI - .16), seat(-6.7, .2, 10.7, ry(.5))],
  jungle: [seat(2.75, .73, -3.2, .3)], spring: [seat(-.45, .29, -3.35, .5), seat(1.15, .27, -3.45, -.5)], brook: [seat(-.62, .22, -3.7, .35), seat(.75, .22, -3.75, -.35), seat(2.75, .66, -2.25, -.09)],
  falls: [seat(-2.2, .47, -2.61, 0), seat(-1.3, .47, -2.61, 0), seat(-.4, .47, -2.61, 0), seat(-3.95, .47, -4.1, ry(PI / 2 + .35)), seat(3.75, .51, -4.3, ry(-PI / 2 - .5))], canal: [seat(2.35, .51, -1.35, ry(-PI / 2 + .1))],
  small: [seat(-2.6, .5, -2.85, .2), seat(-1.55, .4, -3.2, 0)], attic: [seat(-1.85, .65, -1.35, 0)],
};
