import { island } from './island.js';
import { ride } from './ride.js';
import { burrow } from './burrow.js';
import { landing } from './landing.js';
import { bar } from './bar.js';
import { pit } from './pit.js';
import { office } from './office.js';
import { berth } from './berth.js';
import { well } from './well.js';
import { rec } from './rec.js';
import { shell } from './shell.js';
import { patio } from './patio.js';
import { lodge } from './lodge.js';
import { course } from './course.js';
import { train } from './train.js';
import { garden } from './garden.js';

// Every place in the app. `burrow` is the way down, a rabbit hole and a slide, and `ride` is the elevator back up. `berth` and `well` are the hidden reading nooks, and `rec` is the den under the office with the games in it. `shell` is the hidden room behind the office's clock, and the last three are what it turns into. Each one has its own light, in src/light/<name>.bin.
export const PLACES = { island, ride, burrow, landing, bar, pit, office, berth, well, rec, shell, patio, lodge, course, train, garden };
