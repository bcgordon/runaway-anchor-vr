import { island } from './island.js';
import { ride } from './ride.js';
import { burrow } from './burrow.js';
import { landing } from './landing.js';
import { bar } from './bar.js';
import { pit } from './pit.js';
import { oym } from './oym.js';
import { office } from './office.js';
import { berth } from './berth.js';
import { well } from './well.js';
import { rec } from './rec.js';
import { dive } from './dive.js';
import { shell } from './shell.js';
import { patio } from './patio.js';
import { lodge } from './lodge.js';
import { garden } from './garden.js';
import { tower } from './tower.js';

// Every place in the app. `burrow` is the way down, a rabbit hole and a slide, and `ride` is the elevator back up. `berth` and `well` are the hidden reading nooks, and `rec` is the den under the office with the games in it. `dive` is the open sea round it all, which you swim in. `shell` is the hidden room behind the office's clock, and the last four are what it turns into. `oym` is the OYM Room, which is an app of its own (oym.html). Each one has its own light, in src/light/<name>.bin.
export const PLACES = { island, ride, burrow, landing, bar, pit, office, berth, well, rec, dive, shell, patio, lodge, garden, tower, oym };
