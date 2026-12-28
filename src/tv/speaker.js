// Plays the console's sound as it arrives, left and right by turns. A little is kept in hand, so a late piece isn't heard as a crackle.
class Speaker extends AudioWorkletProcessor {
  constructor({ processorOptions: { hold = .04, most = .15 } = {} } = {}) { // hold: how much is kept in hand, and most: the most there may be, in seconds
    super(); this.start = sampleRate * hold * 2; this.ring = new Float32Array(1 << Math.ceil(Math.log2(Math.max(32768, sampleRate * most * 2 + 1)))); this.from = 0; this.held = 0; this.going = false;
    this.port.onmessage = ({ data }) => { const n = this.ring.length, room = sampleRate * most * 2; if (this.held + data.length > room) return; for (let i = 0; i < data.length; i++) this.ring[(this.from + this.held + i) % n] = data[i]; this.held += data.length; };
  }

  process(_, [[left, right]]) {
    if (!this.going && this.held > this.start) this.going = true; if (this.held < left.length * 2) this.going = false; if (!this.going) return true; // two values to each moment
    for (let i = 0; i < left.length; i++) { left[i] = this.ring[this.from]; (right || left)[i] = this.ring[this.from + 1]; this.from = (this.from + 2) % this.ring.length; } this.held -= left.length * 2; return true;
  }
}
registerProcessor('tv-speaker', Speaker);
