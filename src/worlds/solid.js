// What is solid out in the wide views, for flying past it: buildings, pines, a bridge. There are thousands, so they are kept by the square of ground they
// stand on, and only the few round about are asked. Each one is a question: is this point in you?
export function solids(cell = 40) {
  const squares = new Map(), key = (x, z) => Math.floor(x / cell) * 4096 + Math.floor(z / cell);
  const put = (x0, z0, x1, z1, test) => { for (let i = Math.floor(x0 / cell); i <= Math.floor(x1 / cell); i++) for (let j = Math.floor(z0 / cell); j <= Math.floor(z1 / cell); j++) { const k = i * 4096 + j; if (!squares.has(k)) squares.set(k, []); squares.get(k).push(test); } };
  const wide = (x, z) => Math.min(1.5, .3 + Math.hypot(x, z) * .02); // how far off you are kept: further out you go faster, and see it later
  return {
    box([a, b, c, d, e, f]) { const m = wide((a + d) / 2, (c + f) / 2); put(a - m, c - m, d + m, f + m, (x, y, z) => x > a - m && x < d + m && y > b - m && y < e + m && z > c - m && z < f + m); },
    cone(x0, y0, z0, r, h) { put(x0 - r, z0 - r, x0 + r, z0 + r, (x, y, z) => y > y0 && y < y0 + h && Math.hypot(x - x0, z - z0) < r * (1 - (y - y0) / h)); },
    into: (to, from) => (squares.get(key(to.x, to.z)) || []).some((q) => q(to.x, to.y, to.z) && !q(from.x, from.y, from.z)), // what you are already in, you can always leave
  };
}
