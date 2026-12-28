import { plex, get, page } from './plex.js';

// The films and shows on the visitor's own Plex, and where you are among them. The big screen (src/wall.js) has one of these, and the bartender's little one (src/remote.js) another, so that you can look for the next thing while something is on.
const WATCHED = .9; // how much of something you have to have seen for Plex to call it watched
export const unseen = (m) => (m.leafCount || 0) - (m.viewedLeafCount || 0), done = (m) => (m.leafCount ? unseen(m) <= 0 : !!m.viewCount && !m.viewOffset); // unseen: how many episodes of a show or a season you haven't seen
export const code = (m) => (m.parentIndex != null && m.index != null ? `S${m.parentIndex} E${m.index}` : ''), spelled = (m) => [m.parentIndex ? `Season ${m.parentIndex}` : m.parentIndex === 0 && 'Specials', m.index != null && `episode ${m.index}`].filter(Boolean).join(', ');
export const name = (m, list) => (m.type === 'episode' && list?.mixed ? m.grandparentTitle : m.type === 'episode' && m.index != null ? `${m.index}. ${m.title}` : m.title);
export const under = (m, list) => {
  if (m.type === 'episode') return list?.mixed ? [code(m), m.title].filter(Boolean).join(': ') : m.duration ? `${Math.round(m.duration / 60000)} min` : '';
  if (m.type === 'season') return done(m) ? 'All watched' : m.viewedLeafCount ? `${unseen(m)} of ${m.leafCount} left` : `${m.leafCount || 0} episode${m.leafCount === 1 ? '' : 's'}`;
  return [m.year, m.type === 'show' && m.viewedLeafCount > 0 && !done(m) && `${unseen(m)} left`].filter(Boolean).join(', ');
};
const kids = async (key) => ((await get(`/library/metadata/${key}/children`, { excludeAllLeaves: 1 })).Metadata || []).filter((m) => m.ratingKey); // all of them. Without the 1, Plex puts an "All episodes" among the seasons
export async function follows(m) { // the episode after this one, in the same season or the next
  const all = await kids(m.parentRatingKey), i = all.findIndex((x) => x.ratingKey === m.ratingKey); if (i < 0) return null; if (all[i + 1]) return all[i + 1]; if (!m.parentIndex) return null; // nothing comes after the specials
  const more = (await kids(m.grandparentRatingKey)).filter((x) => x.index > m.parentIndex).sort((a, b) => a.index - b.index)[0]; return more ? (await kids(more.ratingKey))[0] || null : null;
}
const all = new Set();
export function mark(m, at, length) { // how far you got, on every screen that has it up already. Plex hears it from `report`
  const seen = length > 0 && at / length > WATCHED, first = seen && !m.viewCount, o = seen ? { viewOffset: 0, viewCount: (m.viewCount || 0) + (first ? 1 : 0) } : { viewOffset: Math.round(at * 1000) }, met = new Set([m]);
  for (const lib of all) for (const x of lib.shown()) { if (met.has(x)) continue; met.add(x); if (x.ratingKey === m.ratingKey) Object.assign(x, o); else if (first && [m.parentRatingKey, m.grandparentRatingKey].includes(x.ratingKey) && x.leafCount) x.viewedLeafCount = (x.viewedLeafCount || 0) + 1; }
  Object.assign(m, o); for (const lib of all) lib.stale();
}

// per: how many go on a page of this list. play: what to do with the one you choose. draw: something is different. idle: whether this screen is showing the list now, and not a film
export function library({ per, play, draw, idle = () => true }) {
  let tabs = [], tab = 0, trail = [], list = null, asked = 0, late = 0;
  function open(l) { list = { page: 0, items: null, total: 0, ...l }; turn(list.page); if (list.type) spell(list); }
  async function turn(n) {
    const l = list, size = per(l), mine = ++asked; l.page = n; l.items = null; l.note = ''; l.spelling = false; draw();
    try {
      const r = await l.load(n * size, size); if (mine !== asked) return; if (!r.items.length && n) { turn(0); return; }
      if (l.of && !l.wide && r.total === 1) { open(season(r.items[0], l.of)); return; } // only one season, so straight to its episodes
      l.items = r.items; l.total = r.total; if (!r.items.length) l.note = 'Nothing here yet.';
    } catch (e) { if (mine !== asked) return; l.items = []; l.note = e.say || 'That did not load. Try again.'; } draw();
  }
  // How many there are under each letter, for A to Z. As in src/music.js, it is left out if the counts don't add up to the list.
  async function spell(l) { try { const all = (await get(`/library/sections/${l.section}/firstCharacter`, { type: l.type })).Directory || []; let n = 0; l.letters = all.map((d) => { const at = n; n += Number(d.size); return { title: d.title, at }; }); l.counted = n; if (l === list) draw(); } catch { /* the list works without it */ } }
  const pickTab = (i, k = tabs[i].at || 0) => { tab = i; tabs[i].at = k; trail = []; open(tabs[i].lists[k]); };
  const into = (l) => { trail.push(list); open(l); };
  const inside = (key) => page(`/library/metadata/${key}/children`, { excludeAllLeaves: 1 });
  const season = (m, of) => ({ title: `${m.parentTitle || of.show.title}: ${m.title}`, wide: true, of, load: inside(m.ratingKey), page: of.next?.parentRatingKey === m.ratingKey ? Math.max(0, Math.floor((of.next.index - 1) / per({ wide: true }))) : 0 }); // it opens where you are in it
  async function reach(of) { try { const m = (await get(`/library/metadata/${of.show.ratingKey}`, { includeOnDeck: 1 })).Metadata?.[0]; of.next = [m?.OnDeck?.Metadata || []].flat()[0] || null; if (list?.of === of) draw(); } catch { /* you can still choose one yourself */ } } // the episode you have got to
  function choose(m) {
    if (m.type === 'show') { const of = { show: m, next: null }; into({ title: m.title, of, load: inside(m.ratingKey) }); reach(of); }
    else if (m.type === 'season') into(season(m, list.of));
    else play(m);
  }
  async function shelves() { // shows first, then movies. A kind with more than one library has a button for each, the biggest first
    try {
      const libs = ((await get('/library/sections')).Directory || []).flatMap((d) => { const type = { movie: 1, show: 2 }[d.type]; return type ? [{ title: d.title, section: d.key, type, load: page(`/library/sections/${d.key}/all`, { type, sort: 'titleSort' }) }] : []; }), count = new Map();
      await Promise.all(libs.map(async (l) => count.set(l, await l.load(0, 0).then((r) => r.total, () => 0))));
      tabs = [...[['Shows', 2], ['Movies', 1]].map(([title, type]) => ({ title, lists: libs.filter((l) => l.type === type).sort((a, b) => count.get(b) - count.get(a)).slice(0, 8) })).filter((t) => t.lists.length), { title: 'Continue Watching', lists: [{ title: 'Continue Watching', mixed: true, load: page('/library/onDeck') }] }]; pickTab(0);
    } catch (e) { list = { title: 'Videos', items: [], note: e.say || 'Your videos did not load. Try again.', load: async () => ({ items: [], total: 0 }) }; tabs = []; draw(); }
  }
  const back = () => { asked++; list = trail.pop(); if (list.items) draw(); else turn(list.page); };
  const me = { open: shelves, turn, choose, pickTab, back, get tabs() { return tabs; }, get tab() { return tab; }, get list() { return list; }, get deep() { return trail.length > 0; },
    close() { asked++; clearTimeout(late); tabs = []; list = null; trail = []; }, // signed out
    letters() { list.spelling = !list.spelling; draw(); }, get lettered() { return list?.letters?.length > 1 && list.counted === list.total; },
    shown: () => [list, ...trail].flatMap((l) => l?.items || []),
    stale() { clearTimeout(late); late = setTimeout(() => { if (!idle() || !list || plex.status !== 'in') return; if (list.mixed) turn(list.page); else if (list.of) reach(list.of); }, 1000); }, // Plex needs a moment before it can say what comes next
  };
  all.add(me); return me;
}
