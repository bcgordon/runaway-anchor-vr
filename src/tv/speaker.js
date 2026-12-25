// Plays the console's sound as it arrives, left and right by turns. A little is kept in hand, so a late piece isn't heard as a crackle.
class Speaker extends AudioWorkletProcessor {
  constructor() {
    super(); this.ring = new Float32Array(32768); this.from = 0; this.held = 0; this.going = false;
    this.port.onmessage = ({ data }) => { const n = this.ring.length, room = sampleRate * .3; if (this.held + data.length > room) return; for (let i = 0; i < data.length; i++) this.ring[(this.from + this.held + i) % n] = data[i]; this.held += data.length; };
  }

  process(_, [[left, right]]) {
    if (!this.going && this.held > sampleRate * .08) this.going = true; if (this.held < left.length * 2) this.going = false; if (!this.going) return true; // .08: forty milliseconds, two values to each moment
    for (let i = 0; i < left.length; i++) { left[i] = this.ring[this.from]; (right || left)[i] = this.ring[this.from + 1]; this.from = (this.from + 2) % this.ring.length; } this.held -= left.length * 2; return true;
  }
}
registerProcessor('tv-speaker', Speaker);
