# The Runaway Anchor VR

A walk-in version of the Runaway Anchor Cocktail and Mocktail Bar for Meta Quest 3. Not a game: a place to sit down and have a look at the menu. You land on a desert island, find the door hidden in the big tree, and ride the elevator down through the sea to a submarine lounge. One door leads to the bar, with the office behind it. The other leads to the Own Your Media Club listening room.

It runs in the Quest's own browser, so there is nothing to install. It also opens in any ordinary browser.

## Getting around
| | Quest 3 | Computer or phone |
|---|---|---|
| Move | Point at the ground and pull the trigger (or pinch). Left stick glides. | Click the ground. Arrow keys or WASD walk. |
| Turn | Turn your head, or flick the right stick | Drag |
| Doors and the elevator | Point and pull the trigger. Pull it again during the ride to skip it. | Click. Click again to skip the ride. |
| Sit | Point at a stool, chair or couch | Click it |
| Order | Point at a drink on the menu | Click a drink on the menu |
| Lights (bar, office, listening room) | Point at a setting on the brass dial. In the bar it is by the lobby door. | Click the dial, or the Lights button |
| Videos | Press Videos under the big menu on the wall | Same |
| Music | Go behind the bar, or press the back of the little screen on it to be taken there | Same |
| Records in the listening room | Hold the trigger on a sleeve and let go over the turntable, or just press it. Press a crate's arrows to flip through it. | Click a sleeve, or a crate's arrows |
| Little menus on the tables | Point at one and hold the trigger. Point your other hand at a drink to order it to that table. | Click one to read it, then click a drink |
| Pick up the drink | Point at it and hold the trigger. Let go to put it down. | |

## Videos and music
The wall and the music player play from the visitor's own Plex, the same library myStereo uses. Pressing *Sign in to Plex* shows a short code to type at plex.tv/link on a phone. The sign-in is kept in that browser only. **There is no account, key or address in this code, and none should be added.** Before anyone signs in there is a sample film and three house tunes, all made for this bar (`scripts/tunes.py` writes the tunes).
- `src/plex.js`: signing in, finding the server, and asking it for things. `src/wall.js`: the wall screen. `src/music.js`: the player. `src/panel.js`: buttons and lists drawn on a screen.
- Files a browser can't play are converted by the Plex server on the way.

## Where everything is
The lobby submarine lies side on, seven metres out from the bar, with a walkway between the two doors. `src/outside.js` lays it out from the lobby's own measurements, so what you see through the bar's portholes is where it should be. The lobby's portholes look back at the bar and the listening room.

## Changing things
- `src/menu.js`: the drinks. The wall menu, the little menus, the card and the glass all follow it.
- `src/places/`: one file for each place (`island`, `ride`, `landing`, `bar`, `pit`, `office`), in metres, with its doors and seats. `kit.js` has the parts they share. The bar's own furniture is in `src/layout.js`. **After any change here, run `npm run bake -- landing`** (or whichever place you changed; up to two minutes) so the light matches.
- The office and the listening room each have four kinds of lighting (`MOODS`, at the top of `src/places/office.js` and `src/places/pit.js`) and the bar three (in `src/layout.js`). Each has its own light file: run `npm run bake -- office sunrays`, then `lamps`, `sea` and `blue`, `npm run bake -- pit club`, then `sunrays`, `sea` and `needle`, or `npm run bake -- bar evening`, then `sunrays` and `late`.
- `src/records.js`: the listening room's records, crates, needle and controls. Signed in to Plex, the wall holds the visitor's 60 most played albums and the crates hold the rest. Until then the sleeves are made up and play the house tunes. The bar and the listening room share one music player (`src/music.js`).
- `src/fixtures.js`: the lamps you can see, shared by the bar and the office (ship's lanterns, glass globes, table domes, the ship's wheel). Each needs a `b.lamp()` beside it for the light it throws.
- `src/light/`: the light and shadow, made by `scripts/bake.mjs`. Working it out ahead of time is what keeps the headset fast.
- `src/place.js`: surfaces, reflections and where pictures go. `src/room.js` does the same for the bar.
- `src/instruments.js`: BC's guitars, ukuleles and amp. Fronts are painted, the rest is built. No makers' names on them either.
- `src/typewriters.js`: the typewriters in the office, built from one function with different settings. No makers' names on them.
- `src/posters.js`: the four office posters, for the letters at lettersfrombc.com. Titles and lines are BC's own published words; keep unpublished work off this wall.
- `src/paint.js`, `src/pictures.js`, `src/deep.js`: everything drawn in 2D, such as signs, record sleeves, the menu and the sea. `src/portrait.svg`, if it is there, is the picture by the office door (4 by 3); without it a view of the sea hangs in its place.
- `src/main.js`: moving, pointing, doors, the elevator, picking up, going into VR.

`npm install`, then `npm run dev`. A headset only allows VR on an https address, so test there from the published page. Add `#bar`, `#pit`, `#landing` or `#office` to the address to start there.
