// The visitor's own collection, from myShelf (Own Your Media's app for the books, films, tapes, CDs and records on your shelves at home).
// THERE IS NO SHELF, ADDRESS OR KEY IN THIS CODE, and none should be added. They come in a private link the owner opens once in this browser:
//   #shelf=<project>.<publishable key>.<share number>     #shelf=off forgets it
// It is the look-only door that myShelf's own Share My Shelf link uses: titles, makers and formats, never notes. Nothing is ever written there.
// Without a link, every title on the shelves is made up. Turning sharing off in myShelf empties these shelves too.
const KEY = 'anchor-shelf', FORMATS = ['Books', 'Blu-ray', 'DVD', 'VHS', 'CD', 'Vinyl'], heard = [];
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const keep = (v) => { mine = v; try { if (v.link) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch { /* a private window: it lasts as long as the page does */ } };
let mine = read(), news = '';
const tell = () => heard.forEach((f) => f());

export const onShelf = (f) => heard.push(f);
export const shelfNews = () => news; // something to say about the link that was just opened
// [title, maker] of everything the visitor has in these formats, in the order a library would keep it: by maker's last name, then by series and its number, then title
const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^(the|a|an) /, ''), last = (s) => plain(s.replace(/\(.*?\)/g, '').split(/,| & | and /)[0].trim().replace(/ (jr|sr|ii|iii)\.?$/i, '').split(' ').at(-1) || '');
export function owned(byMaker, ...formats) { return (mine.items || []).filter((i) => formats.includes(i[2])).map(([t, m, , series, no]) => [t, m, `${byMaker && m ? (byMaker === 'last' ? `${last(m)} ${plain(m)}` : plain(m)) : plain(t)}  ${series ? `${plain(series)}  ${String(no ?? 999).padStart(5, '0')}` : ''}${plain(t)}`]).sort((a, b) => (a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : 0)).map(([t, m]) => [t, m]); }

{ // a link in the address is put away at once, so it isn't left there to be copied along with the page's own
  const m = /^#shelf=(?:off|([a-z0-9]{15,30})\.(sb_publishable_[\w-]{10,80})\.([a-f0-9]{24}))$/.exec(location.hash);
  if (location.hash.startsWith('#shelf=')) { history.replaceState(null, '', location.pathname + location.search); if (!m) news = 'That shelf link is not complete. Open it again from where you got it.'; else if (!m[1]) { keep({}); news = 'The shelves are back to made-up titles.'; } else { keep({ link: m.slice(1, 4) }); news = 'Fetching your shelf…'; } }
}
// Asks for the shelf as it is today. What it said last time is on the shelves already.
export async function freshShelf() {
  if (!mine.link) return news; const [project, key, p_id] = mine.link, first = !mine.items;
  try {
    const r = await fetch(`https://${project}.supabase.co/rest/v1/rpc/shelf_shared`, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_id }) }); if (!r.ok) throw new Error(r.status); const got = await r.json();
    if (!got?.found) { keep({}); tell(); return 'That shelf is not shared any more, so the titles are made up again.'; }
    const note = / *\((expanded|coffee table|og|\d+ discs?|1st [^)]*)\)$/i, text = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 160), items = got.items.filter((i) => FORMATS.includes(i.format) && text(i.title)).slice(0, 5000).map((i) => [text(i.title).replace(note, ''), text(i.artist_director), i.format, text(i.series), i.series_no ?? null]); // note: what an owner jots after a title, which no spine would say
    if (JSON.stringify(items) !== JSON.stringify(mine.items)) { keep({ link: mine.link, items }); tell(); } return first ? `Your shelf is here: ${items.length} titles.` : '';
  } catch (e) { console.warn('shelf', e.message); return first ? 'Your shelf could not be reached. It will be tried again next time.' : ''; }
}
