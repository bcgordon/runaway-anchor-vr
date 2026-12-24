# The Runaway Anchor VR

A walk-in version of the Runaway Anchor Cocktail and Mocktail Bar for Meta Quest 3. Not a game: a place to sit down and have a look at the menu. You land on a desert island, find the door hidden in the big tree, and ride the elevator down through the sea to a submarine lounge. One door leads to the bar, with the office behind it. The other leads to the Own Your Media Club listening room. There are also two hidden reading nooks, which are not on the list of places.

It runs in the Quest's own browser, so there is nothing to install. It also opens in any ordinary browser.

## Getting around
| | Quest 3 | Computer or phone |
|---|---|---|
| Move | Push either thumbstick to 12 o'clock to aim, let go to jump there. Or point at the ground and pull the trigger (or pinch). | Click the ground. Arrow keys or WASD walk. |
| Turn | Turn your head, or push either thumbstick left or right | Drag |
| Doors | Point and pull the trigger | Click |
| Find the elevator | The door is round the back of the big tree. There is no handle: the low branch beside it, the one that sways and chimes when you come near, opens it. | Click the branch |
| Ride the elevator | Step in and press up or down. Pull the trigger during the ride to skip it. | Click a button. Click again to skip the ride. |
| Sit | Point at any stool, chair, couch or bench, or aim a jump at it. Your eyes end up where they would be on that seat, whether you are really sitting or standing. | Click it |
| Order | Point at a drink on the menu. Its card goes when you press it, or when you put the drink down. | Click a drink on the menu. Click the card to put it away. |
| Lights (every room) | Point at a setting on the brass dial: Whiskey, Sun rays, Late night or Last call. It is on the wall by the door; in the submarine lobby it is under the porthole beside the bar's door, and in the Book Well it is on the shelf beside the way out. | Click the dial, or the Lights button |
| Holiday lights (until January 1, 2027) | Point at the small switch under the lighting dial, in the lobby or the bar. It works both rooms. | Click it |
| Hide the big screen | Press the red button on the wall beside it. A piece of wall comes down over it, with a picture on it; press again to take it up. A film pauses. The little menus on the tables and the bar still work. | Click it |
| Videos | Press Videos under the big menu on the wall | Same |
| Music | Go behind the bar, or press the back of the little screen on it to be taken there | Same |
| Albums, on any music screen | Signed in to Plex, press *Albums* for the covers, eight at a time. *A to Z* jumps to a letter. Press a cover for its songs, then a song, *Play album* or *Shuffle*. Press what is playing, at the bottom left, to open its album. | Same |
| Search for music | Press *Search* and point at the letters, with either hand. The closest artist, album and song come up as you type; *All* opens the rest. | Click the letters, or just type. Escape leaves. |
| Records in the listening room | Hold the trigger on a sleeve and let go over the turntable, or just press it. Press a crate's arrows to flip through it. | Click a sleeve, or a crate's arrows |
| The hidden reading nooks | One is behind the bar's back wall: turn the little porthole by the bottles. The other is behind the left speaker in the listening room: pull it open. Then point at the way through. They close behind you. | Click the porthole or the speaker, then the way through |
| Little menus on the tables | Point at one and hold the trigger. Point your other hand at a drink to order it to that table. | Click one to read it, then click a drink |
| Pick things up | Reach for any drink, or the two otters in the office, and hold the grip or the trigger; from further off, point and hold the trigger. Let go to put it down. Your hand closes around it, and a glass stays upright until you tip it back. Drinks come with you from room to room. | Click an otter to look at it up close |
| Music in the office | Press play on the little screen by the record player | Same |
| Your Mac on the office computer | Press Connect my Mac on its screen, then follow the two lines it shows | Same |
| Your own keyboard | With the Mac on the office computer, press See my keyboard under its picture. A window opens in the desk onto your real one. Hold the trigger on its brass edge to slide it. Put the controllers down and their pointers go after four seconds; pick one up, or touch a button on it, and it is back. With bare hands, raise one to point. | Needs a headset |
| Have a friend over | Press *Invite a friend* on the small stand in the lobby, across from the lighting dial | The Meet a friend button |
| Music controls in the listening room | A or X opens and closes them | The Music button, or click the turntable |

## Videos and music
The wall and the music player play from the visitor's own Plex, the same library myStereo uses. Pressing *Sign in to Plex* shows a short code to type at plex.tv/link on a phone. The sign-in is kept in that browser only. **There is no account, key or address in this code, and none should be added.** Before anyone signs in there is a sample film and three house tunes, all made for this bar (`scripts/tunes.py` writes the tunes).
- `src/plex.js`: signing in, finding the server, and asking it for things. `src/wall.js`: the wall screen. `src/music.js`: the player, with its albums and search. `src/panel.js`: buttons and lists drawn on a screen.
- Search asks Plex for names with those letters in them, the most played first. *A to Z* only shows if Plex's count for each letter adds up to the whole list.
- Files a browser can't play are converted by the Plex server on the way.

## A friend in the lobby
Two people can meet in the lobby and talk, one of them or both in a headset. Press *Invite a friend* on the stand, or *Meet a friend* on the page. You get a link and a ten-letter code, made fresh each time. Your friend opens the link, or types the code under *Meet a friend* on the page, and knocks. A bell rings, and they come in only if you let them.
- You see each other's head, chest and hands. Someone on a laptop walks with the keyboard, and their hands hang at their sides. The mouth moves with the voice.
- You see and hear each other in the lobby only. In any other room your voice and your movements are not sent, and your friend isn't told where you are.
- **Turn on the microphone on the page before you go into VR**, the first time. A browser can't show its question inside a headset. After that the stand can do it by itself.
- Voices and movements go straight from one to the other, encrypted (WebRTC), and nothing is recorded. The introduction works the way the office Mac's does, through the free public PeerJS server: it can read how to reach each side, but never gets the code, a name, a voice or a movement. The guest's knock and everything after it goes over their own connection, once the two have proved to each other that they know the code. **There is no account or key here.** There is also no relay yet, so two homes whose internet connections block direct calls can't reach each other. On one Wi-Fi it should usually work.
- `src/meet.js`: the invitation, the door and the connection. `src/voice.js`: the voice, placed around you in a headset and played as an ordinary call on a screen, so the browser can cancel the echo. `src/friend.js`: the person you see. `src/stand.js`: the stand and the card on the page. `TOGETHER` in `src/main.js` lists the rooms you share.
- The people are our own low-poly designs, in `scripts/crew/people.js`. After a change there, run `npm run crew` to shape and light them again. Until someone chooses a look, whoever invites is the captain and a guest is one of the other five.
- **How you look:** press *How you look* on the page, or *How I look* on the stand. Choose a gender, skin, eyes, hair and its color, a beard, glasses, earrings and a top, in any mix. The stand shows them on two pages, *Head* and *Extras*. This browser remembers it, your own hands match it, and a friend who is with you sees a change at once. `src/looks.js` lists the choices, `src/picker.js` is the picker, and the parts are shaped at the end of `scripts/crew/people.js`.

## Your own hands
In a headset you see your own hands in every room, alone or not: the ones a friend sees on you, so the captain's until you choose a look. They follow the controllers, or your bare hands if the headset is tracking those, and they open and close; the fingers don't move one by one.
- `src/hands.js`: the hands, and how each thing sits in them. How far up a hand takes each kind of glass is `hold` in `src/drink.js`.
- A pointer goes when its controller has been still for four seconds, in any room. `LULL`, `NUDGE`, `WANDER` and `TWIST` in `src/main.js` say how still and for how long. With the Mac on the office computer the hand goes too, so nothing is left lying in view while you type.
- With the Mac on and you in a chair, a bare hand well below your eyes is taken to be on a keyboard and doesn't point or press (`LOW` in `src/main.js`).

## A Mac on the office computer
The office computer can show a Mac's screen, live. In the office, press *Connect my Mac*: it shows an address and a code. On the Mac, open that address (`/mac` on this site) in Chrome, type the code, press *Share my screen* and pick a screen. The first time, macOS asks to let Chrome record the screen. After that the office remembers the code, so only the button on the Mac is needed. Keep both on the same Wi-Fi.
- It can only be watched. Nobody can click or type on the Mac through it, and the Mac's sound stays on the Mac.
- The picture goes straight from the Mac to the headset, encrypted (WebRTC). The free public [PeerJS](https://peerjs.com) server passes the two introductions along. **It only accepts real offers and answers in its own standard form, and hangs up on anything else**, so it can read how to reach each side, but never gets the code. Once connected, the two prove to each other that they know the code (`prove` in `src/link.js`), and no picture is sent before that. A public Google STUN server tells each side its own address. There is no relay for networks that keep the two apart; PeerJS's public one no longer exists.
- If it doesn't connect, the Mac page says which step failed and what to try. A likely cause is macOS: Chrome needs to be on under System Settings, Privacy & Security, Local Network. Chrome can pile up there as dozens of entries that no longer work; macOS 27.2 and later can remove them. Safari doesn't need that permission. Nothing is contacted until someone presses *Connect my Mac*. **There is no account or key here either.**
- **The window in the desk** (`src/desk.js`) needs a mixed reality visit, because only then does the headset show its cameras behind the page. *See my keyboard* ends the visit you are in and starts that kind in the office chair. If the headset won't start it by itself, there is a *See my keyboard* button on the page. The page never gets the camera picture. The headset may not show its own boundary in this kind of visit, so if you move about a meter from where you sat down, the whole view turns into your real room. A hand over the window is taken to be typing, not pointing.
- `src/computer.js`: the screen in the office. `mac.html` and `src/mac.js`: the page on the Mac. `src/link.js`: the code, the lock and the introduction. Set `VITE_LINK` when building to use a PeerJS server of your own, and `VITE_ICE` (a JSON list) for your own STUN and TURN servers.

## Where everything is
The lobby submarine lies side on, seven metres out from the bar, with a walkway between the two doors. `src/outside.js` lays it out from the lobby's own measurements, so what you see through the bar's portholes is where it should be. The lobby's portholes look back at the bar and the listening room.

## Changing things
- `src/menu.js`: the drinks. The wall menu, the little menus, the card and the glass all follow it.
- `src/places/`: one file for each place (`island`, `ride`, `landing`, `bar`, `pit`, `office`, and the nooks `berth` and `well`), in metres, with its doors and seats. `kit.js` has the parts they share. The bar's own furniture is in `src/layout.js`. `LONG` there is the captain's table, `ROUND` the round ones and `BENCH` the ones along the wall; the little menus follow them by themselves. **After any change here, run `npm run bake -- landing whiskey`** (or whichever place you changed; up to two minutes) so the light matches.
- Every room has the same four kinds of lighting: `whiskey`, `sunrays`, `late` and `last`. `src/moods.js` has their names and what they share (for `whiskey` that includes the colour every lamp takes on, and turning the sea amber, which `src/sea/honey.js` does); each room adds how bright its own lamps are (`MOODS`, at the top of `landing.js`, `pit.js`, `office.js`, `berth.js` and `well.js` in `src/places/`, and in `src/layout.js` for the bar). The office also has `blue` and the listening room `needle`. Each has its own light file, so after a change run the bake once for each, such as `npm run bake -- office last`. The island is outdoors, so it has just the one.
- `src/lightat.js`: how bright the room is at any one spot. Things that move, such as the otters, the drinks and everybody's hands, aren't in the baked light, so they take theirs from here. It reads the same light files, so there is nothing more to bake.
- `src/records.js`: the listening room's records, crates, needle and controls. Signed in to Plex, the wall holds the visitor's 60 most played albums and the crates hold the rest. Until then the sleeves are made up and play the house tunes. The bar, the listening room and the office share one music player (`src/music.js`), which plays from the room it was started in and is quieter through the walls. `src/deck.js` is the office's record player and its screen.
- `src/players.js`: the two record players, built to the measurements of the ones in myStereo: OYM in the listening room, the Typewriter Player in the office. It also has where the needle sits for how far along the music is, and how the arm lifts, crosses and lowers. `src/playertops.js` paints their tops, with art from myStereo in `src/decks/`. Changing a shape needs a bake of that room; changing what is painted does not.
- `src/places/nookkit.js`: what the two nooks share, such as books, curtains and the reading lamp. `src/nookpics.js` paints the backs of the books; the titles are in a list at the top, all old enough to belong to everybody.
- The hidden doors: `secret` at the end of `pit.js` and `bar.js` in `src/places/` says where each one is and how it opens, and `src/main.js` works them. Shapes marked `flap:` and `wheel:` move. While a door is open the nook itself is stood behind it, so what you see is what you walk into; shapes marked `shut:` in a nook are left out of that view.
- `src/cover.js`: the piece of wall that comes down over the bar's screen. Its picture is `src/godfather.svg` (4 by 5) and the gold words are `TITLE`, at the top; changing those needs no bake. Its shapes are `cover:` in `src/layout.js`. They are lit where the wall ends up, and throw no shadow, since it is not always there.
- `src/cheer.js`: the holiday decorations in the lobby and the bar. They are not part of the baked light, so they need no bake. They disappear by themselves after the day in `UNTIL`, at the top; for another year, change that date.
- `src/clocks.js`: the clock in each room, and in the office the hands of the grandfather clock and the figures on the desk. They show the visitor's own time, from their headset or computer. They are not part of the baked light either: `HANG`, at the top, says where each one is and what kind it is, and moving one needs no bake.
- `src/thanks.js`: the thank-you plaque beside the elevator in the lobby, naming what inspired this place. The words are at the top. It is not part of the baked light, so changing them needs no bake.
- `src/carry.js`: picking things up, carrying them and putting them down on whatever is underneath.
- `src/oldworld.js`: the office furniture: the buttoned leather chairs, the footstool and the bench, the grandfather clock, the desk's and the cabinet's drawers and mouldings, and the lamps. `src/grand.js` is the baby grand. Both are our own designs, with no makers' names. Studs, buttons and folds are real shapes, but kept to very few triangles.
- The grandfather clock stands on a panel that can swing open (shapes marked `flap:` in `office.js`), for a room that isn't there yet. For now it stays shut. `under` in `office.js` keeps the clock's shadow off the floor it would swing away from.
- `src/otters.js`: the two otters on the office piano. Their shapes are in `src/otters.bin`, made by `node scripts/otters.mjs`.
- `src/sounds.js`: the chimes of the branch and the hidden doors, and the button's click, made on the spot. The tunes are the short lists of notes under `PIECES`.
- `src/fixtures.js`: the lamps you can see, shared by the bar and the office (ship's lanterns, glass globes, table domes, the ship's wheel). Each needs a `b.lamp()` beside it for the light it throws.
- `src/light/`: the light and shadow, made by `scripts/bake.mjs`. Working it out ahead of time is what keeps the headset fast.
- `src/place.js`: surfaces, reflections and where pictures go. `src/room.js` does the same for the bar.
- `src/instruments.js`: BC's guitars, ukuleles and amp. Fronts are painted, the rest is built. No makers' names on them either.
- `src/typewriters.js`: the typewriters in the office, built from one function with different settings. No makers' names on them.
- `src/posters.js`: the four office posters, for the letters at lettersfrombc.com. Titles and lines are BC's own published words; keep unpublished work off this wall.
- `src/sea/`: everything alive outside the windows. `kit.js` has the shapes and the water's light, `fish.js`, `big.js` (turtle and ray), `whale.js` and `reef.js` make the creatures and the coral, `life.js` says what swims where in each room, and `neighbors.js` is the bar and the listening room as you see them from the lobby's portholes. None of it is baked, so you can move a fish without working out the light again.
- `src/paint.js`, `src/pictures.js`, `src/deep.js`: everything drawn in 2D, such as signs, record sleeves, the menu and the sea. `src/portrait.svg`, if it is there, is the picture by the office door (4 by 3); without it a view of the sea hangs in its place.
- `src/main.js`: moving, pointing, doors, the elevator, picking up, going into VR.

`npm install`, then `npm run dev`. A headset only allows VR on an https address, so test there from the published page. Add `#bar`, `#pit`, `#landing` or `#office` to the address to start there.

## Checking it
`npm run check` puts on a pretend Quest 3 (iwer, Meta's emulator) and goes through every room with the controllers: seat heights, thumbsticks, the branch and the elevator, drinks, your own hands, every room's lights, the hidden nooks, the wall over the bar's screen, music, the record players, albums and search on a pretend Plex (`scripts/plex.mjs`, a made-up library), a pretend Mac on the office computer, a friend on a pretend laptop, the clocks, and the holiday lights. Add a word from a heading to run just that part: `npm run check -- lights`. It needs [Playwright](https://playwright.dev) with Chromium, which is not installed with the rest. It does not replace a look in a real headset.
