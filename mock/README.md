# Solid sea life (mockup, made against v0.18)
- `sea/kit.js`: shape builder, the underwater paint and light (one shader), many of one kind in one draw. `fish.js`: five fish in three looks (carved, smooth, natural). `big.js`: turtle and spotted ray. `reef.js`: sand, rocks, coral, kelp. `sea.js`: puts it all outside a room that `buildPlace` made. `water.js`: `src/deep.js` without the painted life.
- To run: copy these into `mock/` of the repo, `npm ci`, make `mock/out/`, then `node mock/shoot.mjs draft x1_smooth` (pictures) or `npx vite build --config mock/live/vite.config.js` (the page, one html and one js file).
- Counts at "Whole room" in the office: 193,000 triangles and 54 draws now; 392,000 and 53 with Smooth; carved is about 94,000 lighter. The bar today is 428,000 and 51. Not measured on a Quest. The reef is the heaviest part.
- The lobby's round window shows black at top and bottom today; the larger water behind it here fixes that.
