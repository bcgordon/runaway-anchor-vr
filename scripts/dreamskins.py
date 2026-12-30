# Makes the surfaces of the dream house out of photographs of real ones, and paints the few there is no photograph of (grass, bark, leaves). Needs numpy and Pillow:
#   python3 scripts/dreamskins.py ../runaway-anchor-bookstore
# The photographs are the ones The Meadows uses: Poly Haven, CC0. Each surface is kept as two grey pictures side by side: how light it is (the root of it, around 1), and which way its colour leans. What colour it leans to is in src/dream/skins.json. So a surface costs the headset half as much as a colour picture, and can be given any colour.
import sys, json, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
SHOP = sys.argv[1] if len(sys.argv) > 1 else '../runaway-anchor-bookstore'; ONLY = sys.argv[2].split(',') if len(sys.argv) > 2 else None
A = f'{SHOP}/public/assets'; OUT = 'src/dream/skins'; N = 1024
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); W = np.array([.3, .55, .15])
def pic(f, n=N, mode='RGB'): return np.asarray(Image.open(f).convert(mode).resize((n, n), Image.LANCZOS), dtype=np.float32) / 255
SUN = np.array([-.38, .5, .78]); SUN = SUN / np.linalg.norm(SUN)
def relief(nor, k): n = nor * 2 - 1; n[..., :2] *= k; n /= np.linalg.norm(n, axis=2, keepdims=True); return np.clip(n @ SUN / SUN[2], .15, 1.9)
def photo(diff, nor, arm, n=N, bump=.6, ao=1.): return lin(pic(diff, n)) * (relief(pic(nor, n), bump) * pic(arm, n)[..., 0] ** ao)[..., None]
tex = lambda t, **o: photo(f'{A}/tex/{t}_Diffuse.jpg', f'{A}/tex/{t}_nor_gl.jpg', f'{A}/tex/{t}_arm.jpg', **o)
def model(m, part='', n=512, name=None, **o): b = f'{A}/models/{m}/textures/{name or m}{part}'; return photo(f'{b}_diff_1k.jpg', f'{b}_nor_gl_1k.jpg', f'{b}_arm_1k.jpg', n, **o)

# ---- painted ones. All of them repeat
rng = np.random.default_rng(7)
def noise(n, lo, hi, sx=1., sy=1., p=1.): # a wobble with waves between lo and hi to the picture; sx, sy stretch it
    f = np.fft.fftfreq(n) * n; x, y = np.meshgrid(f * sx, f * sy); r = np.hypot(x, y); k = np.where((r >= lo) & (r <= hi), 1 / np.maximum(r, 1) ** p, 0); q = np.fft.ifft2(np.fft.fft2(rng.standard_normal((n, n))) * k).real; return q / q.std()
def shade_of(h, k): dx, dy = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * k, (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * k; m = np.stack([dx, -dy, np.ones_like(h)], 2); m /= np.linalg.norm(m, axis=2, keepdims=True); return np.clip(m @ SUN / SUN[2], .1, 2)
def bark(): # deep upright furrows, with plates between them
    yy, xx = np.mgrid[0:N, 0:N]; warp = noise(N, 1, 6, p=1.) * 8 + noise(N, 6, 24, p=1.) * 3; g = lambda q: q[yy, (xx + warp.astype(int)) % N]; a, c = noise(N, 9, 34, 1, 6.5, .6), noise(N, 14, 50, 1.6, 2.2, .6); furrow = np.clip(np.abs(g(a)) * 1.5, 0, 1) ** .6; crack = np.clip(np.abs(g(c)) * 3.2 + .35, 0, 1); b = noise(N, 30, 260, 1, 2.5, .7)
    h = furrow * (.72 + .28 * crack) + .05 * g(b); s = shade_of(h, 3.2) * (.16 + .95 * np.clip(h, 0, 1) ** 1.3); moss = np.clip(noise(N, 1, 8) * .4 - .3, 0, 1)[..., None]; return np.array([.20, .155, .115])[None, None] * s[..., None] * (1 - .45 * moss) + np.array([.10, .14, .06]) * (s[..., None] * .45 * moss)
class Heap: # things lying over each other, the lowest first and darkest
    def __init__(s, n=N, up=2, bg=(0, 0, 0), alpha=False): s.n, s.up = n, up; s.im = Image.new('RGBA' if alpha else 'RGB', (n * up, n * up), bg); s.d = ImageDraw.Draw(s.im)
    def poly(s, pts, c, wrap=True):
        q = s.n; xs, ys = [p[0] for p in pts], [p[1] for p in pts]; col = tuple(int(255 * max(0, min(1, v)) ** (1 / 2.2)) for v in c)
        for ox in ([0] + ([q] if min(xs) < 0 else []) + ([-q] if max(xs) > q else []) if wrap else [0]):
            for oy in ([0] + ([q] if min(ys) < 0 else []) + ([-q] if max(ys) > q else []) if wrap else [0]): s.d.polygon([((x + ox) * s.up, (y + oy) * s.up) for x, y in pts], fill=col)
    def leaf(s, x, y, a, l, w, c, wrap=True, bend=0.): # two halves, one in the light, and a pale rib
        ca, sa = math.cos(a), math.sin(a); P = lambda u, v: (x + ca * u * l - sa * (v * w + bend * u * u * l), y + sa * u * l + ca * (v * w + bend * u * u * l)); prof = [(0, 0), (.12, .55), (.3, .95), (.5, 1.), (.7, .78), (.88, .38), (1, 0)]
        for side, k in ((-1, 1.12), (1, .82)): s.poly([P(u, side * v) for u, v in prof], [q * k for q in c], wrap)
        s.poly([P(0, -.05), P(1, 0), P(0, .05)], [min(1, q * 1.5 + .012) for q in c], wrap)
    def done(s): return np.asarray(s.im.resize((s.n, s.n), Image.LANCZOS), dtype=np.float32) / 255
def box(q, r): # each point becomes the average of those up to r away
    for ax in (0, 1): c = np.cumsum(np.pad(q, [(r + 1, r) if i == ax else (0, 0) for i in (0, 1)]), ax, dtype=np.float64); n = q.shape[ax]; q = (np.take(c, np.arange(n) + 2 * r + 1, ax) - np.take(c, np.arange(n), ax)) / (2 * r + 1)
    return q
R = lambda a=0., b=1.: float(rng.uniform(a, b))
def grass():
    h = Heap(bg=(26, 34, 12)); M = 30000
    for i in range(M):
        u = i / M; k = (.25 + .75 * u) * R(.75, 1.25); a = R(0, 6.283); l = R(14, 40); w = R(1.1, 2.3); x, y = R(0, N), R(0, N); dry = R() < .07; c = [.30 * k, .26 * k, .12 * k] if dry else [(.10 + R(0, .05)) * k, (.175 + R(0, .05)) * k, .035 * k]; b = R(-8, 8); dx, dy = math.cos(a), math.sin(a); h.poly([(x - dy * w, y + dx * w), (x + dy * w, y - dx * w), (x + dx * l * .6 - dy * b * .4, y + dy * l * .6 + dx * b * .4), (x + dx * l - dy * b, y + dy * l + dx * b)], c)
    return lin(h.done()) * (1 + .13 * noise(N, 1, 5))[..., None]
def duff(): # the floor of the forest: old leaves, needles, twigs, a little moss
    h = Heap(bg=(30, 22, 14)); M = 5200
    for i in range(M):
        u = i / M; k = (.3 + .7 * u) * R(.7, 1.25); t = R(); x, y, a = R(0, N), R(0, N), R(0, 6.283)
        if t < .62: c = [[.20, .125, .06], [.25, .16, .08], [.15, .095, .05], [.28, .20, .10]][int(R(0, 4))]; h.leaf(x, y, a, R(26, 58), R(8, 17), [q * k for q in c], bend=R(-.2, .2))
        elif t < .9: l = R(20, 70); dx, dy = math.cos(a), math.sin(a); h.poly([(x - dy, y + dx), (x + dy, y - dx), (x + dx * l, y + dy * l)], [.26 * k, .17 * k, .09 * k])
        else: h.leaf(x, y, a, R(12, 26), R(5, 9), [.075 * k, .125 * k, .03 * k])
    m = np.clip(noise(N, 1, 6) * .5 - .35, 0, 1)[..., None]; p = lin(h.done()); return p * (1 - .7 * m) + np.array([.075, .115, .03]) * m * .7 * (1 + .35 * noise(N, 40, 300, p=.3))[..., None]
def crown(): # a hedge of leaves: what the inside of a tree looks like
    h = Heap(bg=(8, 12, 5)); M = 3300
    for i in range(M): u = i / M; k = (.10 + .9 * u ** 1.5) * R(.75, 1.25); g = R(); h.leaf(R(0, N), R(0, N), R(0, 6.283), R(44, 84), R(13, 23), [(.10 + .06 * g) * k, (.19 + .05 * g) * k, (.045 - .01 * g) * k], bend=R(-.2, .2))
    return lin(h.done())
def spray(h, x, y, a, l, k, wrap, needles=24, size=.24): # a twig of fir
    dx, dy = math.cos(a), math.sin(a); h.poly([(x - dy * 2, y + dx * 2), (x + dy * 2, y - dx * 2), (x + dx * l, y + dy * l)], [.12 * k, .075 * k, .04 * k], wrap)
    for i in range(needles):
        u = i / needles; q = l * size * (1 - .55 * u) * R(.85, 1.1)
        for s in (-1, 1): b = a + s * (.95 - .3 * u) + R(-.1, .1); X, Y = x + dx * l * u, y + dy * l * u; e, f = math.cos(b), math.sin(b); w = 1.9; g = k * R(.75, 1.25); h.poly([(X - f * w, Y + e * w), (X + f * w, Y - e * w), (X + e * q, Y + f * q)], [.055 * g, .115 * g, .045 * g], wrap)
def fir():
    h = Heap(bg=(6, 10, 5))
    for i in range(620): u = i / 620; spray(h, R(0, N), R(0, N), math.pi / 2 + R(-.9, .9), R(110, 190), (.14 + .86 * u ** 1.4) * R(.8, 1.2), True)
    return lin(h.done())
def shingle(): # eight rows of wooden shingles, grey with age
    h = np.zeros((N, N)); c = np.zeros((N, N, 3)); H = N // 8; g = noise(N, 30, 400, 1, .06, .5)
    for j in range(8):
        x = -R(0, 40)
        while x < N:
            w = R(62, 118); a, b = int(max(0, x)), int(min(N, x + w)); drop = int(R(0, 7)); y0 = j * H; k = R(.72, 1.22); t = R(0, .02)
            if b > a:
                ys = np.arange(H); fall = .35 + .65 * np.clip(ys / 16, 0, 1); c[y0:y0 + H, a:b] = (np.array([.135 + t, .125 + t * .5, .115]) * k)[None, None] * fall[:, None, None]; h[y0:y0 + H, a:b] = ys[:, None] / H * 3; c[y0:y0 + H, a:min(b, a + 4)] *= .28; c[y0 + H - 5 - drop:y0 + H, a:b] *= np.linspace(1.35, .35, 5 + drop)[:, None, None]
            x += w
    return c * (1 + .22 * g)[..., None]
def cards(): # twigs with nothing round them, to stand out from a tree: [leaves, fir | fern, tall grass]
    n = 512; out = np.zeros((N, N, 4), np.float32)
    def draw(ix, iy, f):
        h = Heap(n, 4, (0, 0, 0, 0), True); f(h); a = np.asarray(h.im, dtype=np.float32) / 255; a = a.reshape(n, 4, n, 4, 4).mean((1, 3)); al = a[..., 3]; col = lin(np.clip(a[..., :3] / np.maximum(al, 1e-3)[..., None], 0, 1)); wt = (al > .3).astype(np.float32); c, w = col * wt[..., None], wt
        for r in (2, 4, 8, 16, 32, 64): # the colour goes on past the edge, or there would be a dark line round every leaf
            b = lambda q: box(q, r); bw = b(w); bc = np.stack([b(c[..., i]) for i in range(3)], 2) / np.maximum(bw, 1e-5)[..., None]; hole = w <= 0; fill = hole & (bw > 1e-4); c[fill] = bc[fill]; w = np.where(fill, 1, w)
        out[iy * n:iy * n + n, ix * n:ix * n + n, :3] = np.where(al[..., None] > .3, col, c); out[iy * n:iy * n + n, ix * n:ix * n + n, 3] = al
    def green(k, g): return [(.10 + .06 * g) * k, (.19 + .05 * g) * k, (.045 - .01 * g) * k]
    def twig(h): # a handful of thin shoots from the middle, with leaves along both sides of each
        shoots = []
        for i in range(13):
            a = i / 13 * 6.283 + R(-.2, .2); l = R(120, 240); c = R(-.34, .34); p = [(256 + math.cos(a + c * u) * l * u, 256 + math.sin(a + c * u) * l * u, a + c * u * 1.6) for u in [k / 12 for k in range(13)]]; shoots.append(p)
            for q, r in zip(p, p[1:]): dx, dy = math.cos(q[2] + 1.57) * 1.6, math.sin(q[2] + 1.57) * 1.6; h.poly([(q[0] - dx, q[1] - dy), (q[0] + dx, q[1] + dy), (r[0] + dx * .7, r[1] + dy * .7), (r[0] - dx * .7, r[1] - dy * .7)], [.07, .055, .03], False)
        l = [(k, i, s) for k in range(1, 13) for i in range(13) for s in (-1, 1)]; rng.shuffle(l)
        for n, (k, i, s) in enumerate(l): x, y, a = shoots[int(i)][int(k)]; u = n / len(l); h.leaf(x, y, a + int(s) * R(.45, 1.15), R(30, 46), R(8, 12.5), green((.34 + .66 * u) * R(.75, 1.25), R()), False, R(-.25, .25))
    def branch(h): # a bough of fir. Its foot is at the top, it hangs down: a stem, twigs on both sides, never quite opposite, and smaller ones on those
        for side in range(2):
            for i in range(15):
                u = (i + .5 * side) / 15; w = math.sin(math.pi * min(1, .16 + .84 * (1 - u) ** .85)) ** .5 if u < .2 else (1 - u) ** .72; s = 1 if side else -1; a = math.pi / 2 + s * (1.05 - .5 * u) + R(-.07, .07); l = (38 + 200 * w) * R(.8, 1.08); y = 20 + u * 390; k = R(.5, .85)
                for v in (.3, .52, .72): e = 1 if R() < .5 else -1; spray(h, 256 + math.cos(a) * l * v, y + math.sin(a) * l * v, a + e * .62, l * (1 - v) * .62, k * R(.85, 1.1), False, 12, .21)
                spray(h, 256, y, a, l, k * 1.12, False, int(l / 5.5), 11 / l if l > 60 else .16)
        spray(h, 256, 8, math.pi / 2, 490, .9, False, 90, .03); h.poly([(252, 0), (260, 0), (257, 420)], [.10, .07, .045], False)
    def fern(h):
        for i in range(27):
            u = i / 26; l = 196 * math.sin(math.pi * (.14 + .84 * u ** .9)) ** .75
            for s in (-1, 1): h.leaf(256, 492 - u * 470, -math.pi / 2 + s * (1.28 - .45 * u), l * R(.88, 1.06), 6.6 * (1 - .5 * u) + 1.4, green(R(.65, 1.15), R(.2, .8)), False, s * -.16)
        h.poly([(253, 511), (259, 511), (256, 20)], [.12, .11, .04], False)
    def tuft(h):
        for i in range(130): u = i / 130; x = 256 + R(-90, 90); l = R(230, 480); a = (x - 256) / 90 * .42 + R(-.22, .22); k = (.4 + .6 * u) * R(.75, 1.2); w = R(3, 6); tx, ty = x + math.sin(a) * l, 511 - math.cos(a) * l; mx, my = x + math.sin(a * .6) * l * .55, 511 - math.cos(a * .6) * l * .55; dry = R() < .12; h.poly([(x - w, 511), (x + w, 511), (mx + w * .7, my), (tx, ty), (mx - w * .7, my)], [.26 * k, .23 * k, .10 * k] if dry else [(.105 + R(0, .04)) * k, .18 * k, .04 * k], False)
    draw(0, 0, twig); draw(1, 0, branch); draw(0, 1, fern); draw(1, 1, tuft); return out

# ---- how light, and which way the colour leans
def split(c, clip=99.5):
    c = np.maximum(c, 1e-4); m = c.reshape(-1, 3).mean(0); L = c @ W / (m @ W); d = (c / m / L[..., None] - 1).reshape(-1, 3); w, v = np.linalg.eigh(d.T @ d / len(d)); ax = v[:, 2]; t = d @ ax; s = max(1e-3, float(np.percentile(np.abs(t), 98))); top = float(np.clip(np.percentile(L, clip), 1.25, 9)); return np.sqrt(np.clip(L / top, 0, 1)), np.clip(.5 + .5 * t.reshape(L.shape) / s, 0, 1), dict(top=round(top, 3), axis=[round(float(q * s), 4) for q in ax], mean=[round(float(q), 4) for q in m])
LAYERS = [
  ('plaster', lambda: tex('white_plaster_02', bump=.8)), ('oak', lambda: tex('oak_veneer_01')), ('walnut', lambda: tex('black_walnut_veneer_01')), ('sapele', lambda: tex('sapele_veneer')), ('herring', lambda: tex('herringbone_parquet', bump=.8)), ('planks', lambda: tex('dark_wooden_planks', bump=.8)), ('oldfloor', lambda: tex('old_wooden_floor_02', bump=.7)),
  ('brick', lambda: tex('red_brick', bump=1.)), ('linen', lambda: tex('rough_linen', bump=.8)), ('velour', lambda: tex('velour_velvet', bump=.7)), ('leather', lambda: tex('brown_leather', bump=.9)), ('tiles', lambda: tex('long_white_tiles', bump=.7)), ('stone', lambda: tex('marble_01', bump=.8)), ('rock', lambda: tex('asphalt_02', bump=1.)),
  ('grass', grass), ('duff', duff), ('bark', bark), ('crown', crown), ('fir', fir), ('shingle', shingle),
  ('plants', {'potted': lambda: model('potted_plant_04'), 'stem': lambda: model('pachira_aquatica_01', '_bark'), 'pachira': lambda: model('pachira_aquatica_01', '_leaves'), 'calathea': lambda: model('calathea_orbifolia_01')}),
  ('things', {'armchair': lambda: model('ArmChair_01', name='Armchair_01', bump=.9), 'chair': lambda: model('dining_chair_02'), 'table': lambda: model('round_wooden_table_02'), 'side': lambda: model('side_table_01')}),
]
try: data = json.load(open('src/dream/skins.json'))
except Exception: data = {}
grey = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'L')
data['layers'] = [n for n, _ in LAYERS]; data.setdefault('from', {})
for i, (name, make) in enumerate(LAYERS):
    if ONLY and name not in ONLY: continue
    big = Image.new('L', (2 * N, N))
    if callable(make): l, t, d = split(make()); big.paste(grey(l), (0, 0)); big.paste(grey(t), (N, 0)); data['from'][name] = dict(layer=i, **d)
    else:
        for j, (k, q) in enumerate(make.items()): l, t, d = split(q()); x, y = j % 2 * 512, j // 2 * 512; big.paste(grey(l), (x, y)); big.paste(grey(t), (N + x, y)); data['from'][k] = dict(layer=i, at=[j % 2 / 2, j // 2 / 2, .5], **d)
    big.save(f'{OUT}/{name}.webp', quality=58, method=6); print(name, big.size, flush=True)
if not ONLY or 'cards' in ONLY:
    c = cards(); a = c[..., 3]; im = Image.new('RGB', (2 * N, N))
    for j, k in enumerate(['twig', 'branch', 'fern', 'tuft']): x, y = j % 2 * 512, j // 2 * 512; l, t, d = split(c[y:y + 512, x:x + 512, :3], 99.9); im.paste(Image.merge('RGB', [grey(l)] * 3), (x, y)); im.paste(Image.merge('RGB', [grey(a[y:y + 512, x:x + 512])] * 3), (N + x, y)); data['from'][k] = dict(card=True, at=[j % 2 / 2, j // 2 / 2, .5], **d)
    im.convert('L').save(f'{OUT}/cards.webp', quality=72, method=6); print('cards')
json.dump(data, open('src/dream/skins.json', 'w'), separators=(',', ':'))
