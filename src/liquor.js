import * as THREE from 'three';

// BC's own liquor cabinet, on the shelves either side of the bar's window: every bottle in it whose name could be read, by its shape, its glass, what is in it and its name.
// The labels are ours (src/liquorpics.js). No maker's logo, lettering or label art is copied, and none should be: only the names.
// Sizes are in millimetres, as near the real bottles as could be told. After a change here, bake the bar again in every lighting, set out both ways; for a label's words or colours alone there is nothing to bake.

const GREEN = 0x2f7a36, DARKGREEN = 0x1f4a2c, BLACK = 0x15120f, BROWN = 0x4a2412; // glass
const STRAW = 0xe8b04a, GOLD = 0xe29a2c, AMBER = 0xc8701e, COPPER = 0xa8481a, RED = 0x8f2416, COLA = 0x3a160c, WATER = null; // what is in it. WATER is as clear as the glass
const WOOD = 0xc79a66, INK = '#1d1814', CREAM = '#f3e7cc', WHITE = '#f8f4ea', NAVY = '#1c2b4a', BRASS = '#c99a3f';

// Half of a bottle's outline, from the foot up, as [half the width, height]. w: half its width. sh: where the shoulder starts. nb: where the neck starts. nw: half the neck. top: the lip. round: 0 slopes down from the neck, 1 is a full, square shoulder. bulb: how far the neck swells
const outline = ({ w, sh, nb, nw = 15, top, round = .5, bulb = 0, foot = w }) => [[foot * .9, 0], [foot, 5], [w, sh], ...[.22, .45, .68, .87].map((t) => [nw + (w - nw) * ((1 - round) * (.5 + .5 * Math.cos(Math.PI * t)) + round * Math.sqrt(1 - t * t)), sh + (nb - sh) * t]), [nw, nb], ...(bulb ? [[nw + bulb, nb + (top - nb) * .3], [nw, nb + (top - nb) * .62]] : []), [nw, top]];

// n: the name. k: what it is. body: its outline, or `p`, the outline point by point. flat: how deep it is for its width. sq: how square it is seen from above (2 is round), or `sides`, for one with flat sides.
// glass and in: their colours. full: how high it is filled. coat: a bottle you can't see into. cap: [colour, half the width, height, kind]. band: [colour, from, to], the sleeve round the neck.
// label: [shape, from, to, how far round it goes in degrees, paper, ink, trim]
export const SHELVES = [ // each side from the top shelf down, and each shelf from left to right
  [
    [
      { n: 'Skrewball', k: 'Peanut butter whiskey', body: { w: 28, sh: 100, nb: 130, nw: 14, top: 150, round: .7 }, in: AMBER, full: 112, cap: [0xf2eee4, 15.5, 26], band: [0xf2eee4, 132, 148], label: ['rect', 16, 88, 62, WHITE, INK, '#a8712e'] },
      { n: 'Laird’s Applejack', k: 'Apple brandy', body: { w: 41, sh: 178, nb: 222, nw: 16, top: 278, round: .55, bulb: 2.5 }, in: AMBER, full: 150, cap: [BLACK, 17, 22], label: ['arch', 32, 122, 60, CREAM, '#7a2a18', '#7a2a18'] },
      { n: 'Brother Justus', k: 'American single malt', body: { w: 35, sh: 126, nb: 152, nw: 16, top: 190, round: .85 }, coat: 0x2a2928, matte: true, cap: [WOOD, 18, 15], label: ['rect', 22, 112, 58, '#2a2928', '#e2a045', '#e2a045'] },
      { n: 'Buffalo Trace', k: 'Bourbon cream', body: { w: 42, sh: 166, nb: 214, nw: 15, top: 272, round: .55, bulb: 5 }, coat: BLACK, cap: [0xd8772a, 17, 32], band: [0xe9a060, 246, 270], label: ['point', 38, 128, 60, CREAM, INK, '#c8682a'] },
      { n: 'Mr Black', k: 'Coffee liqueur', body: { w: 44, sh: 172, nb: 192, nw: 17, top: 226, round: .6 }, sq: 7, in: 0x1c0f0a, full: 164, cap: [BLACK, 20, 17], band: [0x1b1917, 196, 222], label: ['point', 26, 82, 42, CREAM, INK, BRASS] },
      { n: 'Frangelico', k: 'Hazelnut liqueur', p: [[33, 0], [36, 5], [33, 50], [28, 92], [38, 106], [41, 124], [35, 160], [22, 184], [16, 200], [16, 222]], flat: .8, glass: BROWN, in: 0x7a3c14, full: 170, cap: [BLACK, 22, 34, 'dome'], band: [0x1b1917, 200, 216], label: ['rect', 10, 84, 56, CREAM, '#8a1f1a', BRASS] },
      { n: 'Nocello', k: 'Walnut liqueur', p: [[30, 0], [35, 4], [46, 46], [51, 88], [47, 128], [32, 164], [18, 192], [14, 214], [13, 236]], flat: .75, glass: BLACK, in: 0x2a140c, full: 170, cap: [BLACK, 15, 8, 'walnut'], band: [0xc7a25a, 200, 232], label: ['oval', 20, 100, 60, '#d8bd84', INK, '#5a3a1c'] },
    ], [
      { n: 'Evan Williams', k: 'Kentucky bourbon', body: { w: 42, sh: 164, nb: 212, nw: 16, top: 272, round: .75 }, sq: 4, in: COPPER, full: 142, cap: [BLACK, 18, 15], band: [0x1b1917, 226, 270], label: ['arch', 18, 128, 50, '#211d1a', CREAM, BRASS] },
      { n: 'Buffalo Trace', k: 'Kentucky bourbon', body: { w: 44, sh: 140, nb: 196, nw: 15, top: 262, round: .55, bulb: 6 }, in: COPPER, full: 150, cap: [0x1f4a38, 17, 24], band: [0x1f4a38, 236, 260], label: ['point', 34, 112, 60, '#ead9a8', '#3a2412', '#a8642a'] },
      { n: 'Woodford Reserve', k: 'Double oaked bourbon', body: { w: 53, sh: 108, nb: 160, nw: 16, top: 208, round: .85 }, flat: .6, sq: 2.6, in: AMBER, full: 122, cap: [0x4a2416, 18, 17], band: [0x3a2218, 164, 186], label: ['rect', 24, 88, 46, '#efe6d2', '#3a2016', '#8a3c1c'] },
      { n: 'Four Roses', k: 'Kentucky bourbon', body: { w: 43, sh: 166, nb: 212, nw: 16, top: 272, round: .65 }, in: AMBER, full: 148, cap: [WOOD, 17, 12], band: [0xf0e0c0, 226, 270], label: ['scoop', 26, 128, 60, '#f0dfbb', INK, '#a5231f'] },
      { n: 'Larceny', k: 'Wheated bourbon', p: [[40, 0], [44, 5], [39, 46], [40, 78], [47, 128], [46, 150], [36, 172], [20, 186], [16, 194], [16, 240]], flat: .62, sq: 3.4, in: AMBER, full: 128, cap: [BLACK, 19, 15], band: [0x1b1917, 200, 236], label: ['rect', 26, 124, 46, WHITE, INK, '#b06a3a'] },
      { n: 'Evan Williams', k: 'Bottled in bond', body: { w: 42, sh: 164, nb: 212, nw: 16, top: 272, round: .75, bulb: 2 }, sq: 4, in: AMBER, full: 138, cap: [BLACK, 18, 15], label: ['arch', 18, 128, 50, WHITE, INK, '#28503a'] },
      { n: 'Rittenhouse', k: 'Rye whiskey', body: { w: 43, sh: 176, nb: 208, nw: 16, top: 278, round: .85 }, in: COPPER, full: 136, cap: [BLACK, 18, 20], band: [0x1b1917, 226, 276], label: ['oval', 36, 130, 62, '#7c1f2a', '#f6e8c6', '#e0b869'] },
    ], [
      { n: 'Jameson', k: 'Irish whiskey', body: { w: 39, sh: 188, nb: 234, nw: 15, top: 296, round: .55 }, glass: GREEN, in: 0x5a5a18, full: 176, cap: [0xa8221c, 16.5, 22], band: [0x1d4a34, 256, 294], label: ['arch', 42, 142, 60, '#f1e3bd', '#1d4a34', '#a8221c'] },
      { n: 'Tullamore Dew', k: 'Irish whiskey', p: [[34, 0], [38, 5], [46, 118], [47, 152], [42, 172], [26, 190], [18, 204], [15, 248]], flat: .66, sq: 3.6, in: GOLD, full: 132, cap: [0x1f4a38, 18, 26], label: ['rect', 64, 134, 48, '#23543c', '#f2e2ae', '#d9b45c'] },
      { n: 'Powers', k: 'Irish whiskey', p: [[42, 0], [46, 6], [46, 142], [44, 154], [38, 164], [38, 170], [22, 190], [16, 206], [15, 236]], in: GOLD, full: 140, cap: [BLACK, 19, 15], label: ['diamond', 24, 142, 66, WHITE, '#1d1814', '#c8302a'] },
      { n: 'Glenfiddich', k: '14 year single malt', body: { w: 38, sh: 182, nb: 226, nw: 16, top: 290, round: .6 }, sq: 2.6, in: GOLD, full: 160, cap: [WOOD, 17, 12], label: ['rect', 22, 104, 62, WHITE, '#22418a', BRASS] },
      { n: 'Iwai 45', k: 'Japanese whisky', p: [[36, 0], [39, 5], [38, 148], [43, 164], [44, 182], [38, 202], [20, 218], [16, 230], [16, 268]], in: AMBER, full: 156, cap: [0x2a2422, 18, 22], label: ['rect', 28, 130, 62, '#1e4638', '#f2e2ae', '#c9973c'] },
      { n: 'Réviseur', k: 'Cognac VS', body: { w: 42, sh: 142, nb: 170, nw: 16, top: 220, round: .8 }, in: COPPER, full: 146, cap: [0x26231f, 18, 14], label: ['rect', 28, 116, 58, WHITE, '#2b3440', '#7f8b94'] },
      { n: 'Hennessy', k: 'Very special cognac', p: [[40, 0], [44, 6], [49, 104], [48, 132], [38, 158], [24, 178], [16, 194], [14, 274]], in: 0x7a2c10, full: 140, cap: [BLACK, 16, 16], band: [0xcfa65c, 214, 272], label: ['scoop', 30, 112, 60, '#f4ecd6', INK, '#b08a45'] },
    ], [
      { n: 'Amaro Meletti', k: 'Bitter liqueur', body: { w: 38, sh: 192, nb: 240, nw: 14, top: 300, round: .45 }, in: COLA, full: 212, cap: [0xeeeae0, 15.5, 16], band: [0xeeeae0, 262, 300], label: ['rect', 44, 146, 62, '#e07a24', WHITE, '#a01f1a'] },
      { n: 'Amaro Amorino', k: 'Bitter liqueur', body: { w: 42, sh: 138, nb: 166, nw: 15, top: 204, round: .85 }, in: 0x6a2412, full: 122, cap: [0xd9b083, 18, 18], label: ['rect', 28, 108, 62, CREAM, INK, '#c86a2a'] },
      { n: 'Amaro Montenegro', k: 'Bitter liqueur', p: [[31, 0], [34, 4], [35, 40], [45, 52], [45, 62], [41, 74], [38, 146], [35, 164], [20, 184], [20, 224], [15, 250], [14, 300]], glass: GREEN, in: 0x35300e, full: 156, cap: [0xc9a45a, 16, 14], band: [0xf0d9a8, 258, 284], label: ['rect', 78, 146, 64, '#f0d9a8', '#5a2418', '#a8221c'] },
      { n: 'Cynar', k: 'Artichoke amaro', body: { w: 44, sh: 204, nb: 248, nw: 14, top: 300, round: .6 }, glass: GREEN, in: 0x3a300c, full: 190, cap: [0xb8261e, 16, 18], band: [0xc8302a, 262, 300], label: ['diamond', 34, 168, 66, '#c4281f', WHITE, '#2f7a36'] },
      { n: 'Amaro Lucano', k: 'Bitter liqueur', body: { w: 40, sh: 190, nb: 236, nw: 15, top: 298, round: .5 }, in: COLA, full: 196, cap: [0xa8221c, 16.5, 20], band: [0xe8c25a, 262, 296], label: ['arch', 40, 146, 62, '#f0cf72', '#7a1a16', '#a8221c'] },
      { n: 'Ramazzotti', k: 'Amaro', body: { w: 40, sh: 182, nb: 212, nw: 15, top: 280, round: .75 }, in: COLA, full: 184, cap: [0x1c2b4a, 16.5, 26], band: [0x1c2b4a, 252, 278], label: ['rect', 36, 150, 62, '#a82a26', WHITE, NAVY] },
      { n: 'Bénédictine', k: 'Herbal liqueur', p: [[33, 0], [37, 5], [43, 56], [50, 122], [47, 146], [34, 176], [22, 208], [16, 240], [14, 296]], glass: DARKGREEN, in: 0x3a3a10, full: 160, cap: [0x1b1917, 16, 18], band: [0x2a2724, 270, 294], seal: [0xb5201c, 168], label: ['oval', 26, 106, 58, WHITE, INK, '#8a6a34'] },
    ],
  ], [
    [
      { n: 'Peychaud’s', k: 'Bitters', body: { w: 23, sh: 108, nb: 136, nw: 10, top: 164, round: .6 }, in: 0x9a1c1c, full: 118, cap: [BLACK, 12, 17], label: ['rect', 18, 98, 66, WHITE, '#7a1a16', INK] },
      { n: 'Heering', k: 'Cherry liqueur', body: { w: 42, sh: 164, nb: 200, nw: 16, top: 262, round: .85, bulb: 3 }, sq: 4, coat: 0x1c100e, cap: [BLACK, 18, 18], band: [0x2a1a14, 236, 260], label: ['arch', 18, 112, 48, '#f0dfb4', '#8a1c1a', BRASS] },
      { n: 'Mathilde Cassis', k: 'Blackcurrant liqueur', body: { w: 33, sh: 150, nb: 184, nw: 14, top: 224, round: .6 }, sq: 4, in: 0x2c0a1c, full: 130, cap: [0xeeeae0, 16, 20], label: ['rect', 24, 120, 48, WHITE, '#3f2a63', '#7d6fae'] },
      { n: 'Disaronno', k: 'Amaretto', body: { w: 43, sh: 132, nb: 150, nw: 15, top: 184, round: .6 }, sq: 8, in: COPPER, full: 124, cap: [BLACK, 21, 24, 'square'], label: ['rect', 28, 110, 40, CREAM, '#3a2016', BRASS] },
      { n: 'St. Elizabeth', k: 'Allspice dram', p: [[34, 0], [36.5, 5], [36.5, 148], [33, 186], [25, 232], [17, 264], [14, 288], [14, 304]], glass: GREEN, in: 0x2a0f0a, full: 172, cap: [0x1b1917, 15.5, 6], band: [0x1b1917, 262, 304], label: ['rect', 26, 92, 64, '#eadfc8', '#3a2418', '#8a6a34'] },
      { n: 'Romana', k: 'Black sambuca', body: { w: 40, sh: 162, nb: 206, nw: 15, top: 262, round: .6 }, coat: 0x121014, cap: [BLACK, 17, 22], band: [0x8a6a34, 246, 254], label: ['point', 40, 120, 60, '#1b181c', WHITE, '#c8302a'] },
      { n: 'Absinthe Ordinaire', k: 'Absinthe', body: { w: 43, sh: 116, nb: 164, nw: 17, top: 220, round: .75, bulb: 2.5 }, glass: DARKGREEN, in: 0x46480f, full: 110, cap: [0xb9bcbc, 20, 16], label: ['rect', 18, 100, 60, '#f0e0b0', '#27563f', '#c9973c'] },
    ], [
      { n: 'Dos Maderas', k: '5+5 triple aged rum', body: { w: 45, sh: 156, nb: 202, nw: 16, top: 258, round: .65 }, in: RED, full: 142, cap: [0x7a2a1c, 19, 18], band: [0x6a3322, 214, 256], label: ['rect', 30, 112, 58, '#d9b869', '#3a1c12', '#7a2a1c'] },
      { n: 'Goslings', k: 'Black Seal rum', body: { w: 38, sh: 184, nb: 226, nw: 15, top: 282, round: .65 }, in: 0x3a0d0a, full: 164, cap: [BLACK, 17, 24], band: [0x1b1917, 236, 280], label: ['rect', 42, 140, 60, '#161a24', '#f0dfb4', '#b5282a'] },
      { n: 'Sailor Jerry', k: 'Spiced rum', body: { w: 40, sh: 174, nb: 214, nw: 16, top: 278, round: .65, bulb: 3 }, in: AMBER, full: 150, cap: [BLACK, 17.5, 26], label: ['rect', 24, 126, 60, '#f0dcab', INK, '#b5282a'] },
      { n: 'Angostura 7', k: 'Caribbean rum', p: [[42, 0], [45, 8], [38, 54], [40, 92], [45, 134], [42, 162], [28, 182], [17, 194], [16, 238]], in: RED, full: 146, cap: [0xc02a26, 18, 18], band: [0xb0302a, 206, 236], label: ['oval', 44, 140, 60, '#f0e2bd', INK, '#c02a26'] },
      { n: 'Kōloa', k: 'Kauaʻi dark rum', body: { w: 39, sh: 184, nb: 234, nw: 15, top: 294, round: .5 }, in: 0x5a1a0c, full: 172, cap: [0xeeeae0, 16.5, 18], label: ['arch', 30, 134, 62, '#efe6cc', '#23412f', '#6a4a8a'] },
      { n: 'Ron del Barrilito', k: 'Puerto Rican rum', body: { w: 40, sh: 184, nb: 244, nw: 15, top: 302, round: .4 }, in: AMBER, full: 170, cap: [0xeeeae0, 16, 12], band: [0xeee6d2, 268, 300], label: ['rect', 28, 140, 62, WHITE, INK, BRASS] },
      { n: 'Malibu', k: 'Coconut rum', p: [[33, 0], [38, 8], [39, 56], [37, 104], [40, 138], [38, 168], [25, 208], [16, 236], [14, 282]], coat: 0xf4f1ea, cap: [BLACK, 15.5, 22], band: [0x1b1917, 262, 281], label: ['rect', 42, 146, 58, '#f4f1ea', INK, '#e8862a'] },
    ], [
      { n: 'Absolut Citron', k: 'Lemon vodka', body: { w: 42, sh: 162, nb: 184, nw: 17, top: 220, round: .85 }, in: 0xe8d44a, full: 154, cap: [0xb9bcbc, 20, 17], label: ['rect', 46, 128, 58, '#f2dc4e', '#23418a', WHITE] },
      { n: '1800', k: 'Blanco tequila', p: [[39, 0], [42, 5], [32, 184], [27, 196], [16, 206], [15, 232]], sq: 8, in: WATER, full: 172, cap: [0x7f88a4, 23, 24, 'square'], label: ['rect', 44, 130, 40, '#1f4fa8', WHITE, '#bcd0f0'] },
      { n: 'Roku', k: 'Japanese gin', body: { w: 43, sh: 164, nb: 186, nw: 16, top: 214, round: .35 }, sides: 6, in: WATER, full: 158, cap: [0x26282c, 18, 18], band: [0x26282c, 190, 206], label: ['rect', 74, 142, 88, '#f3ecda', INK, '#b5282a'] },
      { n: 'RumChata Limón', k: 'Rum cream', p: [[33, 0], [37, 6], [44, 74], [47, 126], [45, 160], [32, 198], [19, 220], [17, 232]], flat: .7, coat: 0xf3e14a, cap: [0xc9973c, 20, 40], label: ['rect', 70, 150, 54, '#f3e14a', '#6a4c18', '#a8862a'] },
      { n: 'Rumple Minze', k: 'Peppermint schnapps', body: { w: 42, sh: 188, nb: 232, nw: 15, top: 276, round: .6 }, flat: .66, sq: 4.5, in: WATER, full: 178, cap: [BLACK, 17, 24], band: [0x1b1917, 246, 274], label: ['point', 24, 140, 46, '#17171c', WHITE, '#c8302a'] },
      { n: 'Cointreau', k: 'Orange liqueur', body: { w: 41, sh: 156, nb: 190, nw: 16, top: 232, round: .85 }, sq: 7, glass: 0x8a3c10, in: 0x7a300c, full: 150, cap: [0xb9693a, 19, 32], label: ['rect', 18, 120, 40, WHITE, '#a04a1a', '#d8662a'] },
      { n: 'Phillips', k: 'Peach schnapps', body: { w: 43, sh: 194, nb: 238, nw: 15, top: 298, round: .65 }, in: WATER, full: 170, cap: [BLACK, 18, 18], band: [0xf4efe4, 250, 294], label: ['rect', 42, 136, 60, WHITE, '#b5282a', '#f0a05a'] },
    ], [
      { n: 'Licor 43', k: 'Spanish liqueur', body: { w: 41, sh: 152, nb: 214, nw: 15, top: 288, round: .5 }, in: GOLD, full: 142, cap: [BLACK, 16.5, 22], band: [0x7a1c1c, 238, 262], label: ['oval', 26, 116, 60, '#2a1412', '#f4e2a8', '#c9973c'] },
      { n: 'Galliano', k: 'L’Autentico', p: [[27, 0], [30, 5], [28, 76], [22, 150], [17, 206], [15, 236], [15, 274]], sides: 12, in: 0xe8c81e, full: 138, cap: [0xeeeae0, 18, 28], band: [0xe9e2d0, 244, 272], label: ['rect', 28, 108, 72, WHITE, '#a5231f', BRASS] },
      { n: 'Midori', k: 'Melon liqueur', body: { w: 41, sh: 158, nb: 222, nw: 15, top: 286, round: .45 }, in: 0x3fae32, full: 162, cap: [BLACK, 17, 20], band: [0x1b1917, 240, 284], label: ['point', 48, 126, 58, '#17201a', WHITE, '#7fd04a'] },
      { n: 'St-Germain', k: 'Elderflower liqueur', p: [[29, 0], [33, 5], [29, 62], [34, 142], [36, 170], [27, 192], [15, 212], [13, 246]], sides: 8, in: STRAW, full: 162, cap: [0xc9a45a, 17, 24], label: ['rect', 58, 142, 66, '#1f3358', '#f2dfae', '#c9973c'] },
      { n: 'Ferrand', k: 'Dry curaçao', body: { w: 41, sh: 192, nb: 232, nw: 15, top: 272, round: .75 }, flat: .66, sq: 5, in: STRAW, full: 176, cap: [BLACK, 17, 24], band: [0xb8332c, 252, 270], label: ['rect', 24, 164, 44, '#f3ead0', '#5a3a1c', '#d8742a'] },
      { n: 'Velvet Falernum', k: 'Barbados liqueur', body: { w: 38, sh: 136, nb: 206, nw: 16, top: 280, round: .5 }, in: 0xe6cf86, full: 140, cap: [0x1f4a38, 17, 14], band: [0xf4efe4, 254, 280], label: ['rect', 34, 122, 60, '#f3ecd6', '#23543c', '#7fa04a'] },
      { n: 'Drillaud', k: 'Apricot liqueur', body: { w: 38, sh: 176, nb: 236, nw: 15, top: 298, round: .45 }, in: 0xe08a2e, full: 170, cap: [0x26201c, 16.5, 14], band: [0x8f1f2a, 262, 298], label: ['arch', 36, 136, 62, '#f6eeda', '#8f1f2a', '#e08a2e'] },
    ],
  ],
];
export const LIQUOR = SHELVES.flat(2); // all fifty-six, in the order their labels are painted in
export const SHELF = { y: [2.4735, 2.0535, 1.6335, 1.241], z: -3.838, in: 2.27, out: 3.31, size: 1.1 }; // the top of each shelf from the top one down, how far in the bottles stand, and where a shelf begins and ends. size: a touch over life, so that the names can be read from the stools
export const SHEET = { across: 10, down: 6 }; // how the labels lie on their sheet

const RAD = Math.PI / 180, V = (r, y) => new THREE.Vector2(r, y), lerp = (a, b, t) => a + (b - a) * t;
const eased = (p) => p.flatMap((a, i) => { const c = p[i + 1]; if (i < 1 || i > p.length - 3 || c[1] - a[1] < 14) return [a]; const o = p[i - 1], d = p[i + 2]; return [a, [(9 * (a[0] + c[0]) - o[0] - d[0]) / 16, (a[1] + c[1]) / 2]]; }), made = new Map(); // one more ring between those that are far apart, so that a curve stays a curve
const lines = (q) => { if (!made.has(q)) made.set(q, q.p ? eased(q.p) : outline(q.body)); return made.get(q); }, width = (p, y) => { for (let i = 1; i < p.length; i++) if (y <= p[i][1]) return lerp(p[i - 1][0], p[i][0], (y - p[i - 1][1]) / (p[i][1] - p[i - 1][1] || 1)); return p.at(-1)[0]; };
// Which way out from the middle the glass is, seen from above, a round from the front. The neck is always round; the body is as square and as flat as it says.
function section(q, p) {
  const widest = Math.max(...p.map(([r]) => r)), neck = p.at(-1)[0], pow = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  return (a, r) => { const k = Math.min(1, Math.max(0, (r - neck) / (widest - neck)) * 1.7), d = lerp(1, q.flat || 1, k);
    if (q.sides) { const w = Math.PI * 2 / q.sides, off = ((a + w / 2) % w + w) % w - w / 2, s = lerp(1, Math.cos(w / 2) / Math.cos(off), k); return [Math.sin(a) * r * s, Math.cos(a) * r * s * d]; }
    const e = 2 / lerp(2, q.sq || 2, k); return [pow(Math.sin(a), e) * r, pow(Math.cos(a), e) * r * d]; };
}
// Skin stretched over rings: how many points round, how many rings, and where each goes
function skin(n, m, at) {
  const pos = [], uv = [], idx = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const [x, y, z, u = 0, v = 0] = at(i, j); pos.push(x / 1000, y / 1000, z / 1000); uv.push(u, v); if (i && j) { const q = j * (n + 1) + i, w = q - n - 1; idx.push(w - 1, w, q, w - 1, q, q - 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// How far up and down a label goes at each point across it, x from -1 to 1. The label is cut to shape, so nothing has to be see-through
export const CUT = {
  rect: () => [0, 1], arch: (x) => [0, .84 + .16 * Math.sqrt(Math.max(0, 1 - x * x))], scoop: (x) => [0, 1 - .1 * (1 - x * x)], oval: (x) => { const h = Math.sqrt(Math.max(0, 1 - x * x)) / 2; return [.5 - h, .5 + h]; },
  diamond: (x) => { const h = (1 - Math.abs(x) * .94) / 2; return [.5 - h, .5 + h]; }, point: (x) => { const c = .16 * Math.abs(x) ** 1.6; return [c, 1 - c]; },
};
export const face = (q) => (q.sides ? { 6: .44, 8: .74, 12: .66 }[q.sides] : q.sq >= 3 ? .86 : .68); // how much of a label looks straight at you, for its words
const across = (q) => { const [, y0, y1, round] = q.label, p = lines(q), at = section(q, p), y = (y0 + y1) / 2, r = width(p, y); return Array.from({ length: 25 }, (_, i) => at((i / 12 - 1) * round * RAD, r)); };
export const labelSize = (q) => { const c = across(q); let l = 0; for (let i = 1; i < c.length; i++) l += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]); return [l, q.label[2] - q.label[1]]; }; // in millimetres, laid out flat

const FACES = [2.4, -1.7]; // the spot in front of each set of shelves that the labels are turned towards: [x, z]
const FRONT = [-152, -112, -88, -66, -45, -30, 0, 22, 45, 66, 88, 112, 152, 208].map((a) => a * RAD); // where the points go round a bottle: close together at the front, and few at the back, which nobody sees
const around = (q) => { if (!q.sides) return FRONT; const w = 360 / q.sides, out = []; for (let c = -180 + w / 2; c < 180; c += w) out.push(c, c); return [...out.slice(1), 180 + w / 2].map((a) => a * RAD); }; // each corner twice, so that the sides stay flat

// Where each of them stands: { q, id, p, ry }
export function stands() {
  const out = [], { y: ys, z, size } = SHELF; let id = 0;
  SHELVES.forEach((side, s) => side.forEach((row, r) => {
    const wide = row.map((q) => Math.max(...lines(q).map(([w]) => w)) / 500 * size), gap = (SHELF.out - SHELF.in - wide.reduce((a, w) => a + w)) / row.length; let x = (s ? SHELF.in : -SHELF.out) + gap / 2;
    row.forEach((q, i) => { const X = x + wide[i] / 2; out.push({ q, id, ry: Math.atan2((s ? 1 : -1) * FACES[0] - X, FACES[1] - z) + (((id * 5) % 7) - 3) * .015, p: [X, ys[r], z + ((id * 3) % 5 - 2) * .003] }); id++; x += wide[i] + gap; });
  })); return out;
}
// Stands every bottle on its shelf. b: the bar's Baker. It gets a list, b.stood, of which corners of the room each one is made of, so that one can be taken away again (src/bottles.js): { surface: [the first, how many] }
export function stock(b) {
  const pane = new THREE.Color(b.hue ? b.hue[1] : 0xffc27c), { size } = SHELF, many = (list) => list.reduce((n, { geo }) => n + geo.attributes.position.count, 0), bins = b.bins || {}; b.stood = [];
  for (const { q, id, p, ry } of stands()) {
    const before = Object.fromEntries(Object.entries(bins).map(([k, list]) => [k, list.length])); one(b, q, id, new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(size, size, size)).setPosition(...p), pane);
    b.stood[id] = Object.fromEntries(Object.entries(bins).filter(([k, list]) => list.length > (before[k] || 0)).map(([k, list]) => [k, [many(list.slice(0, before[k] || 0)), many(list.slice(before[k] || 0))]]));
  }
}
export const reach = (q) => { const p = lines(q), [, , h, kind] = q.cap; return { r: Math.max(...p.map(([w]) => w)) / 1000 * SHELF.size, lip: p.at(-1)[1] / 1000 * SHELF.size, tall: (p.at(-1)[1] + h + (kind === 'walnut' ? 34 : 0)) / 1000 * SHELF.size }; }; // in metres: half its width, how high its lip is, and how high it is with its stopper in
// held: made to be carried about. Then you can see through the glass above the drink, which gets a surface called `clear`
export function one(b, q, id, at, pane, held = false) {
  const p = lines(q), of = section(q, p), top = p.at(-1)[1], round = around(q), n = round.length - 1, back = new THREE.Matrix4().copy(at).invert(), v = new THREE.Vector3(), full = q.coat ? 0 : q.full;
  // the glass. You can't really see through it: what you'd see is painted on, the lit wall behind the empty part and the drink in the rest, darker towards the edges where there is more to look through
  const rings = p.map(([r, y]) => [r, y]); if (full) for (const y of [full - 7, full - 1.2, full + 1.2]) rings.push([width(p, y), y]); rings.sort((a, c) => a[1] - c[1]);
  const drink = q.in ? new THREE.Color(q.in) : pane.clone().lerp(new THREE.Color(0xffffff), .3), glass = q.glass && new THREE.Color(q.glass), coat = q.coat !== undefined && new THREE.Color(q.coat), c = new THREE.Color(), pale = new THREE.Color(0xfff4dc);
  const paint = (X, Y, Z) => {
    v.set(X, Y, Z).applyMatrix4(back).multiplyScalar(1000); const r = width(p, Math.min(top, Math.max(0, v.y))), edge = Math.min(1, Math.abs(v.x) / r), shine = v.z > 0 && Math.abs(v.x / r + .5) < .1 ? .16 : 0; // shine: a line of light down one side
    if (coat) return c.copy(coat).lerp(pale, shine * .5).toArray();
    if (v.y < full) { c.copy(drink).multiplyScalar((1.3 - .85 * edge ** 2) * (.82 + .3 * v.y / full)); if (v.y < 4) c.lerp(pale, .12); if (v.y > full - 2) c.lerp(pale, .22); } // the thick glass of the foot, and the light on top of the drink
    else { c.copy(pane).multiplyScalar(.78 - .5 * edge ** 2); if (glass) c.copy(glass).multiplyScalar(1.5 - .8 * edge ** 2); }
    return c.lerp(pale, shine).toArray();
  };
  const wall = (list) => skin(n, list.length - 1, (i, j) => { const [r, y] = list[j], [x, z] = of(round[i], r); return [x, y, z]; });
  if (held && full) { b.add(wall([[0, 0], ...rings.filter(([, y]) => y <= full), [0, full - 1.2]]), paint, { at, mat: 'flask' }); b.add(wall(rings.filter(([, y]) => y >= full - 1.5)), q.glass || 0xe6f1f4, { at, mat: 'clear' }); }
  else b.add(wall(held ? [[0, 0], ...rings] : rings), paint, { at, mat: q.matte ? 'plain' : 'flask', emit: coat ? .015 : .3, house: true });
  // sleeve and stopper
  const turned = (list, color, o = {}, seg = 12) => b.add(new THREE.LatheGeometry(list.map(([r, y]) => V(r / 1000, y / 1000)), seg), color, { at, ...o });
  if (q.band) { const [color, y0, y1] = q.band; turned([[width(p, y0) + .7, y0], [width(p, y1) + .7, y1]], color, { mat: 'enamel' }); }
  const [color, w, h, kind] = q.cap, wood = [WOOD, 0xd9b083, 0x4a2416, 0x7a2a1c].includes(color);
  if (kind === 'square') b.add(new THREE.BoxGeometry(w * 1.8 / 1000, h / 1000, w * 1.8 / 1000).translate(0, (top + h / 2) / 1000, 0), color, { at, mat: 'enamel' });
  else turned(kind === 'dome' ? [[w * .9, top], [w, top + 3], [w, top + h * .6], [w * .7, top + h * .9], [0, top + h]] : [[w, top - 1], [w, top + h - 1.5], [w - 1.5, top + h], [0, top + h]], color, { mat: wood ? 'plain' : 'enamel' });
  if (kind === 'walnut') { // a real nut on the real one. Its wrinkles are painted, in the square after the last label
    const g = new THREE.SphereGeometry(1, 16, 12), P = g.attributes.position, U = g.attributes.uv, k = LIQUOR.length, { across: A, down: D } = SHEET; for (let i = 0; i < P.count; i++) { const [x, y, z] = [P.getX(i), P.getY(i), P.getZ(i)], r = Math.abs(y) < .1 ? 1.05 : 1; U.setXY(i, (k % A + .5 + x * .46) / A, 1 - (Math.floor(k / A) + .5 - y * .46) / D); P.setXYZ(i, x * r * .0225, y * r * .0185, z * r * .0195); }
    g.computeVertexNormals(); b.add(g.translate(0, (top + h + 17) / 1000, 0), 0xffffff, { at, mat: 'spirits', ownUV: true }); }
  if (q.seal) { const [color, y] = q.seal, [, d] = of(0, width(p, y)); b.add(new THREE.CylinderGeometry(.0125, .014, .004, 14).rotateX(Math.PI / 2 - .62).translate(0, y / 1000, (d + .5) / 1000), color, { at, mat: 'enamel' }); } // red wax
  // the label, cut to shape and laid round the front. Its picture is one square of the sheet
  const [shape, y0, y1, turn] = q.label, { across: A, down: D } = SHEET, cut = CUT[shape], edge = across(q), turns = q.sides ? [-1, ...Array.from({ length: q.sides }, (_, i) => (i + .5 - q.sides / 2) * 360 / q.sides / turn).filter((v) => Math.abs(v) < .98), 1] : Array.from({ length: 11 }, (_, i) => i / 5 - 1), far = [0]; for (let i = 1; i < edge.length; i++) far.push(far[i - 1] + Math.hypot(edge[i][0] - edge[i - 1][0], edge[i][1] - edge[i - 1][1]));
  b.add(skin(turns.length - 1, 3, (i, j) => { const a = turns[i] * turn * RAD, k = (turns[i] + 1) * 12, u = lerp(far[Math.floor(k)], far[Math.ceil(k)], k % 1) / far[24], [lo, hi] = cut(u * 2 - 1), t = lerp(lo, hi, j / 3), y = lerp(y0, y1, t), [x, z] = of(a, width(p, y) + .9); return [x, y, z, (id % A + u) / A, 1 - (Math.floor(id / A) + 1 - t) / D]; }), 0xffffff, { at, mat: 'spirits', ownUV: true, emit: .05 });
}
