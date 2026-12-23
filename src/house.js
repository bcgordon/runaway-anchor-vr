import reel from './house/reel.webm?inline'; import low from './house/low-tide.mp3?inline'; import lamp from './house/lamplight.mp3?inline'; import last from './house/last-boat.mp3?inline';

// What plays before anyone signs in. All of it was made for this bar: the film is the elevator ride, the tunes are written by scripts/tunes.py.
const blob = (data) => { const [head, body] = data.split(','); return URL.createObjectURL(new Blob([Uint8Array.from(atob(body), (c) => c.charCodeAt(0))], { type: head.slice(5).split(';')[0] })); };
const lazy = (o, data) => Object.defineProperty(o, 'url', { get: () => (o._url ??= blob(data)) });
export const FILM = lazy({ house: true, title: 'The ride down' }, reel);
export const TUNES = [['Low Tide', low], ['Lamplight', lamp], ['Last Boat', last]].map(([title, data]) => lazy({ house: true, title, by: 'House tune', ratingKey: `house-${title}` }, data));
