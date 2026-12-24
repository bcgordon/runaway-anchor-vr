import { island } from './island.js';
import { ride } from './ride.js';
import { landing } from './landing.js';
import { bar } from './bar.js';
import { pit } from './pit.js';
import { office } from './office.js';
import { berth } from './berth.js';
import { well } from './well.js';

// Every place in the app. The last two are the hidden reading nooks. Each one has its own light, in src/light/<name>.bin.
export const PLACES = { island, ride, landing, bar, pit, office, berth, well };
