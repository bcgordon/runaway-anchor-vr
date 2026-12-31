// Introduces two browsers to each other: whoever comes in under a name can leave an offer or an answer for another name, and nothing else. Speaks the way PeerJS's server does (see src/link.js in the app).
// It keeps nothing: the names are only there for as long as their lines are open.
import { DurableObject } from 'cloudflare:workers';
const HOMES = ['https://lifeinthemeadow.com', 'https://www.lifeinthemeadow.com', 'https://bcgordon.github.io'], near = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/; // the pages that may use it, and one you are working on
const NAME = /^(ra|tm|oym)[0-9a-f]{32}$/, TOKEN = /^[0-9a-f]{32}$/, BEAT = '{"type":"HEARTBEAT"}', QUIET = 20000, LONGEST = 65536, MOST = 1000, SAME = 24; // QUIET, in ms: after that long without a heartbeat (one comes every 5 s) a line counts as dead. SAME: how many may come in under one name, since all the guests of one invitation share one

export default {
  async fetch(req, env) {
    const url = new URL(req.url), home = req.headers.get('Origin') || '';
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('The introduction service for Runaway Anchor is on.\n', { headers: { 'content-type': 'text/plain; charset=utf-8', 'access-control-allow-origin': '*' } });
    if (!HOMES.includes(home) && !near.test(home)) return new Response('Not from here', { status: 403 });
    if (url.pathname !== '/peerjs' || !NAME.test(url.searchParams.get('id')) || !TOKEN.test(url.searchParams.get('token'))) return new Response('Not a proper name', { status: 400 });
    return env.HALL.get(env.HALL.idFromName('hall')).fetch(req);
  },
};

export class Hall extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(BEAT, BEAT)); } // answers heartbeats without having to wake up
  alive(ws) { const last = Math.max(ws.deserializeAttachment()?.at || 0, this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() || 0); return ws.readyState === 1 && Date.now() - last < QUIET; }
  async fetch(req) {
    const q = new URL(req.url).searchParams, id = q.get('id'), token = q.get('token'), [mine, theirs] = Object.values(new WebSocketPair()), no = (m) => { theirs.accept(); theirs.send(JSON.stringify(m)); theirs.close(1000); return new Response(null, { status: 101, webSocket: mine }); };
    if (this.ctx.getWebSockets().length >= MOST) return no({ type: 'ERROR', payload: { msg: 'Server has reached its concurrent user limit' } });
    const same = this.ctx.getWebSockets(id).filter((w) => w.readyState === 1); if (same.some((w) => w.deserializeAttachment().token !== token)) return no({ type: 'ID-TAKEN', payload: { msg: 'ID is taken' } });
    const old = same.filter((w) => !this.alive(w)), live = same.filter((w) => this.alive(w)).sort((a, b) => a.deserializeAttachment().at - b.deserializeAttachment().at); for (const w of [...old, ...live.slice(0, Math.max(0, live.length - SAME + 1))]) w.close(1000);
    this.ctx.acceptWebSocket(theirs, [id]); theirs.serializeAttachment({ id, token, at: Date.now() }); theirs.send('{"type":"OPEN"}'); return new Response(null, { status: 101, webSocket: mine });
  }
  webSocketMessage(ws, d) {
    if (d === BEAT) return; let m; try { m = typeof d === 'string' && d.length <= LONGEST ? JSON.parse(d) : null; } catch { m = null; }
    const p = m?.payload, s = p?.sdp; if (!m || !['OFFER', 'ANSWER'].includes(m.type) || !NAME.test(m.dst) || typeof p?.connectionId !== 'string' || p.connectionId.length > 100 || s?.type !== m.type.toLowerCase() || typeof s.sdp !== 'string' || !s.sdp.startsWith('v=0')) { ws.close(1000); return; }
    const src = ws.deserializeAttachment().id, to = this.ctx.getWebSockets(m.dst).filter((w) => this.alive(w)); if (!to.length) { ws.send(JSON.stringify({ type: 'EXPIRE', src: m.dst, dst: src, payload: '' })); return; }
    const note = JSON.stringify({ type: m.type, src, dst: m.dst, payload: { sdp: { type: s.type, sdp: s.sdp }, type: 'media', connectionId: p.connectionId } }); for (const w of to) try { w.send(note); } catch { /* it has just gone */ }
  }
  webSocketClose(ws) { try { ws.close(1000); } catch { /* closed already */ } }
  webSocketError(ws) { try { ws.close(1011); } catch { /* closed already */ } }
}
