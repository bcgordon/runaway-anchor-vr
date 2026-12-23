# Writes the bar's three house tunes to src/house. Needs numpy and ffmpeg. Run with: python3 scripts/tunes.py
import numpy as np, subprocess, pathlib
SR, OUT = 32000, pathlib.Path(__file__).parent.parent / 'src/house'; rng = np.random.default_rng(7)
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
def note(n, dur, kind):
    t = np.arange(int(SR * dur)) / SR; f = hz(n)
    if kind == 'keys': return sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * d) for k, a, d in [(1, 1, 2.2), (2, .35, 3.4), (3, .12, 5), (7, .05, 16)]) * np.minimum(1, t / .006) * np.minimum(1, (dur - t) / .06)
    if kind == 'bass': return (np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 2.4) * np.minimum(1, t / .008) * np.minimum(1, (dur - t) / .05)
    return (np.sin(2 * np.pi * f * t + .8 * np.sin(2 * np.pi * 4.8 * t) * np.minimum(1, t)) + .25 * np.sin(4 * np.pi * f * t)) * np.minimum(1, t / .05) * np.minimum(1, (dur - t) / .12) * .7   # a soft lead
def tune(name, bpm, swing, chords, lead, seed):
    rng = np.random.default_rng(seed); beat = 60 / bpm; bars = len(chords) * 2; total = int(SR * (bars * 4 * beat + 2.5)); L, R = np.zeros(total), np.zeros(total)
    def put(sig, at, vol, pan=0):
        i = int(at * SR); n = min(len(sig), total - i); L[i:i + n] += sig[:n] * vol * (1 - pan) ** .5; R[i:i + n] += sig[:n] * vol * (1 + pan) ** .5
    for b in range(bars):
        root, shape = chords[b % len(chords)]; t0 = b * 4 * beat
        for k, off in enumerate([0, 7, 12, 7] if bpm > 80 else [0, 0, 7, 0]):
            if bpm > 80 or k != 1: put(note(root - 24 + off, beat * 1.1, 'bass'), t0 + k * beat, .34)
        for at in ([0, 1.5 + swing, 3] if bpm > 80 else [0, 2 + swing]):
            for i, s in enumerate(shape): put(note(root + s, beat * 1.9, 'keys'), t0 + (at + i * .02) * beat, .085, -.35 + .15 * i)
        for at, step, length in lead[b % len(lead)]:
            if b >= 2: put(note(root + 12 + shape[step % len(shape)] + (12 if step >= len(shape) else 0), beat * length, 'lead' if b >= len(chords) else 'keys'), t0 + at * beat, .13, .25)
        for k in range(8):   # brushes
            n = int(SR * .09); h = np.diff(rng.standard_normal(n + 1)) * np.exp(-np.arange(n) / SR * (34 if k % 2 else 60)); put(h, t0 + (k * .5 + (swing * .5 if k % 2 else 0)) * beat, .035 if k % 4 != 2 else .06, .4)
    mix = np.stack([L, R]); wet = np.zeros_like(mix)
    for d, g in [(.031, .3), (.047, .25), (.083, .2), (.127, .14), (.211, .1)]: k = int(d * SR); wet[:, k:] += mix[::-1, :-k] * g
    mix += wet; k = int(SR * 2.2); mix[:, -k:] *= np.linspace(1, 0, k) ** 1.5; mix = np.tanh(mix / np.abs(mix).max() * 1.1) * .8
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '80k', str(OUT / f'{name}.mp3')], input=(mix.T * 32767).astype('<i2').tobytes(), check=True)
M7, m7, D7, m9 = [0, 4, 7, 11], [0, 3, 7, 10], [0, 4, 7, 10], [0, 3, 10, 14]
tune('low-tide', 72, .12, [(60, M7), (57, m7), (62, m7), (55, D7), (64, m7), (57, m7), (62, m9), (55, D7)], [[(0, 2, 1.5), (2, 3, 1)], [(.5, 4, 1), (2, 2, 2)], [(0, 1, 1), (1.5, 3, .8), (3, 2, 1)], [(0, 5, 2.5)]], 3)
tune('lamplight', 92, .16, [(58, M7), (55, m7), (60, m7), (53, D7), (62, m7), (55, D7), (60, m9), (53, D7)], [[(0, 4, .7), (1, 3, .7), (2.16, 2, 1.4)], [(1, 5, .8), (2, 4, .8), (3, 2, .8)], [(0, 1, 1.8), (2.5, 3, 1)], [(.5, 2, .6), (1.5, 4, 2)]], 5)
tune('last-boat', 104, .14, [(57, m7), (62, D7), (55, M7), (60, M7), (54, m7), (59, D7), (64, m9), (64, m7)], [[(0, 3, .5), (.66, 4, .5), (1.5, 5, 1.6)], [(0, 4, 1), (2, 2, 1), (3, 1, .7)], [(1, 3, 2.4)], [(0, 2, .6), (1, 4, .6), (2, 6, 1.6)]], 9)
