// The Holiday 2026 menu, from runawayanchor.com/seasonal-menu.
// `notes` are BC's own words from that page. Change drinks here and the board, card and glass all follow.
// glass: coupe | rocks | mug | toddy    liquid/garnish: what sits in it
export const MENU = {
  season: 'Holiday 2026',
  sections: [
    { title: 'Cocktails', drinks: [
      { name: 'Spiced Cranberry Margarita', with: 'Tequila, Orange Liqueur, Cranberry, Lime, Cinnamon',
        notes: 'The Spiced Cranberry Margarita returns from Holiday 2024.', glass: 'coupe', liquid: 0xc2364a, garnish: 'lime' },
      { name: 'Wild Irish Rose', band: 'tan', with: 'Irish Whiskey, Honey, Lemon, All Spice, Cherry Heering',
        notes: 'It’s inspired by the Wildest Redhead, swaps the Scotch for Irish whiskey, and was a hit at a recent Center for Irish Music event.', glass: 'coupe', liquid: 0xb4502e, garnish: 'cherry' },
      { name: 'You’ll Shoot Your Eye Out', with: 'Aged Rum, Benedictine, Becherovka Herbal Liqueur, Cinnamon Simple Syrup, Ango',
        notes: 'You’ll Shoot Your Eye Out, our nod to A Christmas Story, is back from last year with aged rum, Benedictine and Becherovka.', glass: 'rocks', liquid: 0xa85a1c, garnish: 'stick' },
      { name: 'Hot Buttered Rum (by the mug)', band: 'tan', with: 'Black Rum, Butter, Brown Sugar, Cinnamon, Clove, Allspice, Vanilla Extract, Cinnamon Stick',
        notes: 'Hot Buttered Rum, served by the mug, has been on every holiday menu since our first in 2023.', glass: 'mug', liquid: 0xd9a860, garnish: 'stick' },
    ] },
    { title: 'Runaway Original Cocktails', drinks: [
      { name: 'Linus’s Folly (BC creation)', band: 'blue', with: 'Rum, Averna, Spiced Simple, Ginger, Cardamom',
        notes: 'Linus’s Folly debuted this past Halloween and takes over the dessert-drink spot usually held by the Golden Cadillac.', glass: 'coupe', liquid: 0x7a3f22, garnish: null },
      { name: 'Wallace and Davis (BC creation)', band: 'blue', with: 'Bourbon, Cherry Heering, Chocolate Bitters',
        notes: 'Wallace and Davis, named for the song-and-dance pair in White Christmas, was on our very first holiday menu in 2023.', glass: 'rocks', liquid: 0x9a3a20, garnish: 'cherry' },
    ] },
    { title: 'The Runaway Godfather Cocktail', drinks: [
      // The menu picture lists gin and hot green tea; the page text lists these. BC to confirm.
      { name: 'Shoddy Toddy', band: 'tan', with: 'Bourbon, Benedictine, Lemon, Demerara, Angostura',
        notes: 'Our Godfather’s Cocktail is an Anders Erickson original. It’s made for cold nights.', glass: 'toddy', liquid: 0xc98a35, garnish: 'lemon' },
    ] },
    { title: 'Mocktail', drinks: [
      { name: 'Hygge (BC creation)', with: 'Chai Syrup, Cinnamon Syrup, Cream',
        notes: 'We’ve learned it also goes beautifully with aquavit: add 1 to 2 oz and it becomes the Handwarmer.', glass: 'mug', liquid: 0xe6cba6, garnish: null },
    ] },
  ],
};
