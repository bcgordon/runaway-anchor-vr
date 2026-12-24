# Draws "The Night Shift" (4 by 5), the poster on the wall that comes down over the bar's screen.  python3 scripts/night-shift.py > src/night-shift.svg
import math, random
R = random.Random(7); W, H = 1040, 1300; o = []; A = o.append
SKIN, DARK, LIGHT, CUP, CUPD = '#d2582a', '#9c3718', '#ec8245', '#f3b98a', '#c9794c'
f = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
def spline(P, n=26):
    Q = [P[0]] + P + [P[-1]]; out = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i-1:i+3]
        for k in range(n):
            t = k / n; out.append(tuple(.5 * (2*b[j] + (c[j]-a[j])*t + (2*a[j]-5*b[j]+4*c[j]-d[j])*t*t + (3*b[j]-a[j]-3*c[j]+d[j])*t**3) for j in (0, 1)))
    return out + [P[-1]]
def arm(P, w0, w1=9, cups=1, curl=None, first=.16): # cups: which side its suckers are on. curl: how its tip rolls up (radius, turns, which way)
    C = spline(P)
    if curl:
        r, turns, way = curl; (a, b), (x, y) = C[-3], C[-1]; h = math.atan2(y - b, x - a); m = int(turns * 40)
        for k in range(m): q = r * (1 - .72 * k / m); h += way * math.tau / 40; x += math.cos(h) * q * math.tau / 40; y += math.sin(h) * q * math.tau / 40; C.append((x, y))
    n = len(C); L = [0]
    for a, b in zip(C, C[1:]): L.append(L[-1] + math.dist(a, b))
    N = []
    for i in range(n):
        a, b = C[max(0, i-1)], C[min(n-1, i+1)]; d = math.dist(a, b) or 1; N.append((-(b[1]-a[1])/d, (b[0]-a[0])/d))
    wide = [w1 + (w0 - w1) * (1 - l / L[-1]) ** .85 for l in L]
    at = lambda i, k: (C[i][0] + N[i][0]*wide[i]*k, C[i][1] + N[i][1]*wide[i]*k); line = lambda ps: 'L'.join(f'{f(x)} {f(y)}' for x, y in ps)
    band = lambda k0, k1: 'M' + line([at(i, k0) for i in range(0, n, 2)] + [at(n-1, k0)]) + 'L' + line([at(n-1, k1)] + [at(i, k1) for i in range(n-1, -1, -2)]) + 'z'
    tip, r = C[-1], wide[-1]
    A(f'<path d="{band(-1, 1)}" fill="{SKIN}"/><circle cx="{f(tip[0])}" cy="{f(tip[1])}" r="{f(r)}" fill="{SKIN}"/>')
    A(f'<path d="{band(cups, cups*.38)}" fill="{DARK}"/><path d="{band(-cups*.82, -cups*.6)}" fill="{LIGHT}" opacity=".75"/>')
    s = L[-1] * first; i = 0
    while s < L[-1] * .985:
        while L[i] < s: i += 1
        x, y = at(i, cups*.7); q = wide[i] * .36; g = math.degrees(math.atan2(N[i][1], N[i][0]))
        A(f'<g transform="translate({f(x)} {f(y)}) rotate({f(g)})"><ellipse rx="{f(q*.8)}" ry="{f(q)}" fill="{CUP}"/><ellipse rx="{f(q*.36)}" ry="{f(q*.48)}" fill="{CUPD}"/></g>'); s += max(9, q * 2.35)
def coupe(x, y, s, drink, extra=''): # y: the foot
    A(f'<g transform="translate({x} {y}) scale({s})"><ellipse cy="-3" rx="46" ry="8" fill="#cfe3dc" opacity=".55"/><path d="M-4 -6L-3 -92H3L4 -6z" fill="#e6f3ee" opacity=".8"/><path d="M-70 -168C-66 -118 -34 -92 0 -92S66 -118 70 -168z" fill="#dcefe9" opacity=".3"/><path d="M-66 -148C-58 -112 -30 -96 0 -96S58 -112 66 -148z" fill="{drink}"/><ellipse cy="-148" rx="66" ry="9" fill="#fff" opacity=".35"/><ellipse cy="-168" rx="70" ry="10" fill="none" stroke="#f2fbf7" stroke-width="4" opacity=".85"/><path d="M-54 -150Q-46 -118 -24 -106" stroke="#fff" stroke-width="5" fill="none" opacity=".6" stroke-linecap="round"/>{extra}</g>')
def bottle(x, y, h, w, c, lab): A(f'<path d="M{x-w/2:.0f} {y}V{y-h*.6:.0f}Q{x-w/2:.0f} {y-h*.7:.0f} {x-w*.17:.0f} {y-h*.76:.0f}V{y-h}H{x+w*.17:.0f}V{y-h*.76:.0f}Q{x+w/2:.0f} {y-h*.7:.0f} {x+w/2:.0f} {y-h*.6:.0f}V{y}z" fill="{c}"/><rect x="{x-w/2:.0f}" y="{y-h*.48:.0f}" width="{w}" height="{h*.3:.0f}" fill="{lab}"/><rect x="{x-w*.36:.0f}" y="{y-h*.62:.0f}" width="{w*.12:.0f}" height="{h*.58:.0f}" fill="#fff" opacity=".22"/>')

A(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><defs><linearGradient id="room" x2="0" y2="1"><stop stop-color="#0d2531"/><stop offset="1" stop-color="#1b120e"/></linearGradient><radialGradient id="deep" cx=".5" cy=".3" r=".8"><stop stop-color="#3f98a0"/><stop offset=".5" stop-color="#1c5f72"/><stop offset="1" stop-color="#0d3448"/></radialGradient><radialGradient id="head" cx=".36" cy=".26" r=".85"><stop stop-color="#f19150"/><stop offset=".45" stop-color="#d95f2d"/><stop offset="1" stop-color="#98341a"/></radialGradient><radialGradient id="dusk" cx=".5" cy=".42" r=".72"><stop offset=".5" stop-color="#05080c" stop-opacity="0"/><stop offset="1" stop-color="#05080c" stop-opacity=".72"/></radialGradient><linearGradient id="gold" x2="1" y2="1"><stop stop-color="#f6d98c"/><stop offset=".5" stop-color="#c08a35"/><stop offset="1" stop-color="#eac06a"/></linearGradient><linearGradient id="steel" x2="1"><stop stop-color="#7f8f96"/><stop offset=".3" stop-color="#f3f7f6"/><stop offset=".62" stop-color="#b4c0c3"/><stop offset="1" stop-color="#5f6f77"/></linearGradient><linearGradient id="top" x2="0" y2="1"><stop stop-color="#a5622f"/><stop offset="1" stop-color="#6d3b1c"/></linearGradient><clipPath id="port"><circle cx="520" cy="455" r="318"/></clipPath></defs>')
A(f'<rect width="{W}" height="{H}" fill="url(#room)"/>')
# boards behind, and shelves of bottles either side of the porthole
for x in range(0, W, 80): A(f'<rect x="{x}" width="78" height="1010" fill="#fff" opacity="{R.uniform(.012,.035):.3f}"/>')
COL = ['#7c3a1c', '#2c5a4a', '#a56a24', '#5a2a2c', '#2d5566', '#8c5a2a', '#6b7a3a']
for y in (300, 560, 820):
    for x0, x1 in ((0, 270), (770, 1040)):
        x = x0 + 26
        while x < x1 - 20:
            w = R.choice([40, 46, 52]); bottle(x + w/2, y, R.randint(130, 178), w, R.choice(COL), R.choice(['#d9c79a', '#c9a45c', '#e4d9bd'])); x += w + R.randint(10, 26)
        A(f'<rect x="{x0}" y="{y}" width="270" height="16" fill="#7a4825"/><rect x="{x0}" y="{y}" width="270" height="4" fill="#b5763e"/><rect x="{x0}" y="{y+16}" width="270" height="26" fill="#000" opacity=".3"/>')
A(f'<rect width="{W}" height="1010" fill="#0a1a22" opacity=".5"/>')
# the porthole: the sea at night, with the moon a long way up
A('<circle cx="520" cy="455" r="372" fill="#000" opacity=".35"/><circle cx="520" cy="455" r="360" fill="url(#gold)"/><circle cx="520" cy="455" r="322" fill="#5a3a14"/><g clip-path="url(#port)"><rect x="200" y="130" width="640" height="650" fill="url(#deep)"/>')
for a, b, c, d in ((430, 480, 250, 380), (530, 566, 480, 580), (610, 660, 690, 830)): A(f'<path d="M{a} 120H{b}L{d} 790H{c}z" fill="#c9f4e6" opacity=".1"/>')
for x, y, s in ((262, 300, 1), (300, 338, .8), (240, 352, .7), (752, 250, -1), (786, 290, -.75)): A(f'<path transform="translate({x} {y}) scale({s} {abs(s)})" d="M-26 0Q0 -16 24 0L40 -11V11L24 0Q0 16 -26 0z" fill="#0c3a4b" opacity=".8"/>')
for x, y, r in ((300, 520, 7), (318, 480, 5), (308, 440, 4), (742, 470, 8), (760, 420, 5), (748, 385, 4)): A(f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="#bfeee4" stroke-width="2.5" opacity=".6"/>')
A('</g>')
for k in range(12): a = k * math.pi / 6 + .26; A(f'<circle cx="{520+341*math.cos(a):.0f}" cy="{455+341*math.sin(a):.0f}" r="10" fill="#8a5e20"/><circle cx="{518+341*math.cos(a):.0f}" cy="{453+341*math.sin(a):.0f}" r="7" fill="#ffe7a6"/>')

# what the upper arms hold, and those arms
A('<g transform="translate(170 268) rotate(128)"><path d="M-42 120V-20Q-42 -56 -15 -76V-140H15V-76Q42 -56 42 -20V120Q0 128 -42 120z" fill="#3f7f5a"/><path d="M-42 110V40H42V110z" fill="#c98a35"/><rect x="-42" y="-12" width="84" height="84" fill="#f0e2ba"/><path d="M-22 14H22M-22 30H22M-12 46H12" stroke="#7c3a1c" stroke-width="6"/><rect x="-18" y="-152" width="36" height="22" rx="4" fill="#d9a441"/><rect x="-32" y="-46" width="9" height="150" rx="4" fill="#fff" opacity=".3"/></g>')
A('<g transform="translate(836 232) rotate(28)"><path d="M-52 -34H52L38 128Q0 140 -38 128z" fill="url(#steel)"/><path d="M-52 -34Q-48 -86 -24 -98H24Q48 -86 52 -34z" fill="url(#steel)"/><rect x="-23" y="-134" width="46" height="38" rx="10" fill="url(#steel)"/><path d="M-54 -34H54" stroke="#55646b" stroke-width="6"/></g><path d="M744 118Q712 168 730 226M704 122Q672 178 692 242M948 322Q966 276 950 226M988 336Q1010 276 988 214" stroke="#f6d98c" stroke-width="8" fill="none" stroke-linecap="round" opacity=".85"/>')
arm([(440, 700), (330, 752), (196, 706), (100, 570), (84, 410), (120, 290), (176, 236)], 48, 9, -1, (62, .8, 1))
arm([(600, 700), (716, 752), (850, 698), (946, 566), (956, 406), (914, 300), (850, 254)], 48, 9, 1, (62, .8, -1))
# the middle pair: a lemon, and somebody's drink
A('<g transform="translate(118 806) rotate(-24)"><path d="M-66 0Q-52 -44 0 -44T62 -8Q76 0 62 10Q48 44 0 44T-66 0z" fill="#f0c23c"/><path d="M-46 -14Q-28 -34 6 -34" stroke="#fff1b0" stroke-width="8" fill="none" stroke-linecap="round" opacity=".8"/></g>')
coupe(912, 884, 1, '#c8402c', '<circle cx="34" cy="-160" r="13" fill="#7c1420"/><path d="M34 -172Q40 -200 58 -208" stroke="#5b7a3a" stroke-width="4" fill="none"/>')
arm([(430, 730), (340, 830), (240, 896), (140, 884), (76, 836)], 44, 9, 1, (50, .72, 1))
arm([(610, 730), (700, 822), (786, 890), (880, 890), (946, 846)], 44, 9, -1, (40, .8, -1))

back = o; o = []; A = o.append
# its head
A('<path d="M520 96C690 96 768 226 752 372C744 450 690 500 676 566C664 640 700 706 742 792Q700 836 654 806Q610 850 566 812Q520 852 474 812Q430 850 386 806Q340 836 298 792C340 706 376 640 364 566C350 500 296 450 288 372C272 226 350 96 520 96z" fill="url(#head)"/>')
A('<path d="M352 250Q386 158 470 136" stroke="#ffc08a" stroke-width="20" fill="none" stroke-linecap="round" opacity=".7"/><circle cx="342" cy="300" r="10" fill="#ffc08a" opacity=".7"/>')
for x, y, r in ((610, 180, 17), (664, 236, 24), (640, 300, 12), (700, 318, 15), (560, 150, 10), (590, 246, 9), (440, 218, 11), (478, 178, 8)): A(f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r*.8:.0f}" fill="#8f3016" opacity=".45"/>')
for s in (-1, 1): # sleepy eyes that have seen a few closing times
    x = 520 + s * 92; A(f'<ellipse cx="{x}" cy="486" rx="66" ry="60" fill="#b7461f"/><ellipse cx="{x}" cy="490" rx="50" ry="46" fill="#f8e6b4"/><rect x="{x-31}" y="480" width="62" height="24" rx="12" fill="#1c1310"/><circle cx="{x-15}" cy="486" r="6" fill="#fff"/><path d="M{x-56} 482Q{x} {462 if s<0 else 462} {x+56} 482C{x+54} 416 {x-54} 416 {x-56} 482z" fill="#e0692f"/><path d="M{x-55} 482Q{x} 462 {x+55} 482" stroke="#7d2a12" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M{x-34} 548Q{x} 562 {x+34} 548" stroke="#8f3016" stroke-width="5" fill="none" stroke-linecap="round" opacity=".6"/>')
A('<path d="M470 594Q526 626 580 584" stroke="#6d2410" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M576 574Q590 580 590 594" stroke="#6d2410" stroke-width="7" fill="none" stroke-linecap="round"/>')
# bow tie
A('<path d="M520 690L412 640Q396 690 412 742zM520 690L628 640Q644 690 628 742z" fill="#173f5c"/><path d="M520 690L412 640Q404 664 404 690zM520 690L628 640Q636 664 636 690z" fill="#255c80"/><rect x="494" y="662" width="52" height="56" rx="12" fill="#173f5c"/><rect x="500" y="666" width="40" height="18" rx="8" fill="#2f6f98"/>')

HEAD = '<g transform="translate(520 790) scale(.84) translate(-520 -776)">' + ''.join(o) + '</g>'; o = back; A = o.append

# the bar, and what stands on it
A(f'<rect y="1000" width="{W}" height="300" fill="#2c170d"/>')
for x in (40, 380, 720): A(f'<rect x="{x}" y="1106" width="280" height="240" rx="8" fill="#3d2113"/><rect x="{x+16}" y="1122" width="248" height="240" rx="6" fill="#221109"/><path d="M{x+16} 1130Q{x+16} 1122 {x+24} 1122H{x+256}" stroke="#7a4825" stroke-width="4" fill="none"/>')
A(f'<rect y="984" width="{W}" height="62" fill="url(#top)"/><rect y="984" width="{W}" height="7" fill="#dc9a5a"/><rect y="1046" width="{W}" height="34" fill="#000" opacity=".4"/>')
for y, t, k in ((1004, 3, .3), (1018, 2, .25), (1032, 3, .3)): A(f'<path d="M0 {y}Q260 {y-7} 520 {y}T1040 {y}" stroke="#4a240f" stroke-width="{t}" fill="none" opacity="{k}"/>')
coupe(292, 1004, 1.02, '#e0a23a')
A('<path d="M286 366C300 400 292 600 292 852" stroke="#ffd77a" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M286 372C297 410 289 600 289 846" stroke="#fff3c9" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M270 846Q292 834 314 846" stroke="#fff3c9" stroke-width="4" fill="none"/>')
# the front arms: two on the bar, two hanging over it
arm([(420, 700), (404, 860), (336, 962), (226, 1002), (130, 996), (70, 960)], 48, 8, -1, (40, 1.05, 1))
arm([(620, 700), (636, 860), (704, 962), (814, 1002), (910, 996), (970, 960)], 48, 8, 1, (40, 1.05, -1))
arm([(480, 700), (468, 880), (430, 1010), (396, 1110), (404, 1190)], 52, 8, 1, (52, 1.15, -1))
arm([(560, 700), (572, 880), (610, 1010), (648, 1100), (642, 1176)], 52, 8, -1, (52, 1.15, 1))
A(HEAD)
A(f'<rect width="{W}" height="{H}" fill="url(#dusk)"/></svg>')
print('\n'.join(o))
