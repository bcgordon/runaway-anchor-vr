// A friend's voice, coming from where they are standing.
// On a screen it is played the ordinary way, and only gets quieter with distance: that is what lets the browser take it back out of a laptop's microphone, so nobody hears themselves.
// In a headset it is placed around you. Browsers built on Chrome forget to cancel sound that has been placed like that, so it takes a short trip through a connection from this page to itself, after which it counts as an ordinary call again.
const quiet = (el) => el.play().catch(() => {});
export async function roundTrip(stream) {
  const a = new RTCPeerConnection(), b = new RTCPeerConnection(), out = new Promise((ok) => { b.ontrack = (e) => ok(new MediaStream([e.track])); }); a.onicecandidate = (e) => { if (e.candidate) b.addIceCandidate(e.candidate).catch(() => {}); }; b.onicecandidate = (e) => { if (e.candidate) a.addIceCandidate(e.candidate).catch(() => {}); };
  a.addTrack(stream.getAudioTracks()[0], stream); await a.setLocalDescription(); await b.setRemoteDescription(a.localDescription); const answer = await b.createAnswer(); answer.sdp = answer.sdp.replace(/(a=fmtp:\d+ .*useinbandfec=1)/g, '$1;stereo=1;sprop-stereo=1;maxaveragebitrate=96000'); await b.setLocalDescription(answer); await a.setRemoteDescription(answer);
  return { stream: await out, close() { a.close(); b.close(); } };
}
export function voice(track, receiver) {
  const el = Object.assign(new Audio(), { srcObject: new MediaStream([track]), autoplay: true }); quiet(el); let around = null, shut = false;
  async function placeAround() {
    around = { ready: false }; const mine = around, ctx = mine.ctx = new AudioContext({ latencyHint: 'interactive' }), from = ctx.createMediaStreamSource(new MediaStream([track])), pan = mine.pan = new PannerNode(ctx, { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 1.2, rolloffFactor: .8 }), vol = mine.vol = ctx.createGain(), end = ctx.createMediaStreamDestination(); from.connect(pan).connect(vol).connect(end); await ctx.resume().catch(() => {});
    try { mine.trip = await roundTrip(end.stream); if (shut || around !== mine) { mine.trip.close(); return; } mine.el = Object.assign(new Audio(), { srcObject: mine.trip.stream, autoplay: true }); await mine.el.play(); } catch { if (shut || around !== mine) return; vol.connect(ctx.destination); } // if the trip fails, better an echo than silence
    mine.ready = true;
  }
  const leaveRoom = () => { const was = around; around = null; if (!was) return; if (was.el) was.el.srcObject = null; was.trip?.close(); was.ctx.close().catch(() => {}); };
  return {
    // where: the friend's mouth. ears: { p, ahead, up }. vr: in a headset. on: whether you are in the same room
    place(where, ears, vr, on) {
      if (vr && !around) placeAround().catch(() => {}); if (!vr && around) leaveRoom();
      const placed = !!around?.ready, d = Math.hypot(where.x - ears.p.x, where.y - ears.p.y, where.z - ears.p.z); el.volume = placed || !on ? 0 : 1.2 / Math.max(1.2, 1.2 + .5 * (d - 1.2)); if (el.paused) quiet(el); if (!placed) return;
      const { ctx, pan, vol } = around, L = ctx.listener, t = ctx.currentTime + .03, set = (o, k, v) => o[k].linearRampToValueAtTime(v, t); vol.gain.value = on ? 1 : 0; for (const [k, a] of [['X', 'x'], ['Y', 'y'], ['Z', 'z']]) { set(pan, `position${k}`, where[a]); set(L, `position${k}`, ears.p[a]); set(L, `forward${k}`, ears.ahead[a]); set(L, `up${k}`, ears.up[a]); }
    },
    get loud() { const l = receiver.getSynchronizationSources?.()[0]?.audioLevel || 0; return l < .004 ? 0 : Math.min(1, l * 5); }, // how loud they are talking right now, for the mouth
    get around() { return !!around?.ready; }, el, close() { shut = true; leaveRoom(); el.srcObject = null; },
  };
}
