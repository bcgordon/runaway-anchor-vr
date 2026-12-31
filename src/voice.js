// Your friends' voices, each coming from where they are standing.
// On a screen they are played the ordinary way, and only get quieter with distance: that is what lets the browser take them back out of a laptop's microphone, so nobody hears themselves.
// In a headset they are placed around you. Browsers built on Chrome forget to cancel sound that has been placed like that, so it takes a short trip through a connection from this page to itself, after which it counts as an ordinary call again. All the voices make that trip together (`hall`), however many there are.
const quiet = (el) => el.play().catch(() => {});
export async function roundTrip(stream) {
  const a = new RTCPeerConnection(), b = new RTCPeerConnection(), out = new Promise((ok) => { b.ontrack = (e) => ok(new MediaStream([e.track])); }); a.onicecandidate = (e) => { if (e.candidate) b.addIceCandidate(e.candidate).catch(() => {}); }; b.onicecandidate = (e) => { if (e.candidate) a.addIceCandidate(e.candidate).catch(() => {}); };
  a.addTrack(stream.getAudioTracks()[0], stream); await a.setLocalDescription(); await b.setRemoteDescription(a.localDescription); const answer = await b.createAnswer(); answer.sdp = answer.sdp.replace(/(a=fmtp:\d+ .*useinbandfec=1)/g, '$1;stereo=1;sprop-stereo=1;maxaveragebitrate=96000'); await b.setLocalDescription(answer); await a.setRemoteDescription(answer);
  return { stream: await out, close() { a.close(); b.close(); } };
}

let hall = null; // the one place in which every voice is put, for as long as anybody is in it
function enter() {
  if (hall) { hall.many++; return hall; } const ctx = new AudioContext({ latencyHint: 'interactive' }), end = ctx.createMediaStreamDestination(), mine = hall = { ctx, end, many: 1, ready: false, at: 0, trip: null, el: null, straight: false, aloud: new Set() };
  (async () => {
    await ctx.resume().catch(() => {}); try { mine.trip = await roundTrip(end.stream); if (hall !== mine) { mine.trip.close(); return; } mine.el = Object.assign(new Audio(), { srcObject: mine.trip.stream, autoplay: true }); await mine.el.play(); } catch { if (hall !== mine) return; mine.straight = true; mine.aloud.forEach((f) => f()); } // if the trip fails, better an echo than silence
    mine.ready = true;
  })(); return mine;
}
function leave(mine) { if (--mine.many) return; if (hall === mine) hall = null; if (mine.el) mine.el.srcObject = null; mine.trip?.close(); mine.ctx.close().catch(() => {}); }

export function voice(track, receiver) {
  const el = Object.assign(new Audio(), { srcObject: new MediaStream([track]), autoplay: true }); quiet(el); let around = null, was = 0, came = 0; // was, came: the last bit of their voice that arrived, and when
  function placeAround() {
    const h = enter(), { ctx } = h, from = ctx.createMediaStreamSource(new MediaStream([track])), pan = new PannerNode(ctx, { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 1.2, rolloffFactor: .8 }), vol = ctx.createGain(), aloud = () => vol.connect(ctx.destination); from.connect(pan).connect(vol).connect(h.end); if (h.straight) aloud(); else h.aloud.add(aloud); around = { h, from, pan, vol, aloud };
  }
  const leaveRoom = () => { const was = around; around = null; if (!was) return; was.h.aloud.delete(was.aloud); for (const n of [was.from, was.pan, was.vol]) n.disconnect(); leave(was.h); };
  return {
    track,
    // where: the friend's mouth. ears: { p, ahead, up }. vr: in a headset. on: whether you are in the same room
    place(where, ears, vr, on) {
      if (vr && !around) placeAround(); if (!vr && around) leaveRoom();
      const placed = !!around?.h.ready, d = Math.hypot(where.x - ears.p.x, where.y - ears.p.y, where.z - ears.p.z); el.volume = placed || !on ? 0 : 1.2 / Math.max(1.2, 1.2 + .5 * (d - 1.2)); if (el.paused) quiet(el); if (!placed) return;
      const { h, pan, vol } = around, { ctx } = h, L = ctx.listener, t = ctx.currentTime + .03, set = (o, k, v) => o[k].linearRampToValueAtTime(v, t), first = h.at !== ctx.currentTime; h.at = ctx.currentTime; vol.gain.value = on ? 1 : 0; for (const [k, a] of [['X', 'x'], ['Y', 'y'], ['Z', 'z']]) { set(pan, `position${k}`, where[a]); if (first) { set(L, `position${k}`, ears.p[a]); set(L, `forward${k}`, ears.ahead[a]); set(L, `up${k}`, ears.up[a]); } } // your ears are the same for all of them
    },
    get loud() { const s = receiver.getSynchronizationSources?.()[0], l = s?.audioLevel || 0, now = performance.now(); if (s && s.rtpTimestamp !== was) { was = s.rtpTimestamp; came = now; } if (now - came > 400) return 0; return l < .004 ? 0 : Math.min(1, l * 5); }, // how loud they are talking right now, for the mouth
    get around() { return !!around?.h.ready; }, el, close() { leaveRoom(); el.srcObject = null; },
  };
}
