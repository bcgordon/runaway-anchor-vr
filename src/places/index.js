import { island } from './island.js';
import { ride } from './ride.js';
import { landing } from './landing.js';
import { bar } from './bar.js';
import { pit } from './pit.js';
import { office } from './office.js';
import { berth } from './berth.js';
import { well } from './well.js';
import { shell } from './shell.js';
import { patio } from './patio.js';
import { lodge } from './lodge.js';
import { course } from './course.js';

// Every place in the app. `berth` and `well` are the hidden reading nooks. `shell` is the hidden room behind the office's clock, and the last three are what it turns into. Each one has its own light, in src/light/<name>.bin.
export const PLACES = { island, ride, landing, bar, pit, office, berth, well, shell, patio, lodge, course };
