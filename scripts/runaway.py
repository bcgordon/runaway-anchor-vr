# Draws the poster on the wall that comes down over the bar's screen (4 by 5): an anchor that has slipped its chain, sprinting along the seabed.
# python3 scripts/runaway.py > src/runaway.svg
import math, random
R = random.Random(11); W, H = 1040, 1300; o = []; A = o.append
f = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
BR, HI, LO, DK = '#d79a34', '#ffe39a', '#9a6018', '#5e370c'
def spline(P, n=24):
    Q = [P[0]] + P + [P[-1]]; out = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i-1:i+3]
        for k in range(n): t = k / n; out.append(tuple(.5 * (2*b[j] + (c[j]-a[j])*t + (2*a[j]-5*b[j]+4*c[j]-d[j])*t*t + (3*b[j]-a[j]-3*c[j]+d[j])*t**3) for j in (0, 1)))
    return out + [P[-1]]
def bar(P, w0, w1, lit=-1): # a tapering brass limb. lit: which side the light is on
    C = spline(P); n = len(C); N = []
    for i in range(n): a, b = C[max(0, i-1)], C[min(n-1, i+1)]; d = math.dist(a, b) or 1; N.append((-(b[1]-a[1])/d, (b[0]-a[0])/d))
    at = lambda i, k: (C[i][0] + N[i][0]*k*(w0 + (w1-w0)*i/(n-1)), C[i][1] + N[i][1]*k*(w0 + (w1-w0)*i/(n-1)))
    band = lambda a, b: 'M' + 'L'.join(f'{f(x)} {f(y)}' for x, y in [at(i, a) for i in range(n)] + [at(i, b) for i in range(n-1, -1, -1)]) + 'z'
    A(f'<path d="{band(-1, 1)}" fill="{BR}"/><path d="{band(-lit, -lit*.35)}" fill="{LO}"/><path d="{band(-lit, -lit*.78)}" fill="{DK}" opacity=".55"/><path d="{band(lit*.78, lit*.5)}" fill="{HI}" opacity=".9"/>')
def fluke(x, y, a, s=1): # the palm on the end of a limb, pointing along a
    A(f'<g transform="translate({f(x)} {f(y)}) rotate({f(a)}) scale({s})"><path d="M-66 -92Q-22 -50 104 0Q-22 50 -66 92Q-40 0 -66 -92z" fill="{BR}"/><path d="M104 0Q-22 50 -66 92Q-46 40 -46 0z" fill="{LO}"/><path d="M-54 -74Q-14 -42 70 -8" stroke="{HI}" stroke-width="8" fill="none" stroke-linecap="round" opacity=".9"/><path d="M-46 0H98" stroke="{DK}" stroke-width="5" opacity=".5"/></g>')
def link(x, y, a, flat, s=1, broken=False):
    g = f'<g transform="translate({f(x)} {f(y)}) rotate({f(a)}) scale({s})">'
    if flat: d = 'M-24 -20H22' if 0 else ('M8 -21H-22A21 21 0 0 0 -22 21H22A21 21 0 0 0 40 10' if broken else 'M-22 -21H22A21 21 0 0 1 22 21H-22A21 21 0 0 1 -22 -21z'); A(g + f'<path d="{d}" fill="none" stroke="#3f4d55" stroke-width="17" stroke-linecap="round"/><path d="{d}" fill="none" stroke="#8fa3a8" stroke-width="10" stroke-linecap="round"/><path d="M-20 -24H18" stroke="#e6f3f0" stroke-width="4" stroke-linecap="round"/></g>')
    else: A(g + '<rect x="-38" y="-9" width="76" height="18" rx="9" fill="#3f4d55"/><rect x="-35" y="-6" width="70" height="10" rx="5" fill="#a9bbbd"/></g>')

A(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><defs><linearGradient id="sea" x2="0" y2="1"><stop stop-color="#7fd0c4"/><stop offset=".16" stop-color="#3b9da2"/><stop offset=".5" stop-color="#1b6276"/><stop offset=".8" stop-color="#0e3a50"/></linearGradient><linearGradient id="sand" x2="0" y2="1"><stop stop-color="#c99a5b"/><stop offset=".3" stop-color="#9c6b3c"/><stop offset="1" stop-color="#4a2c1a"/></linearGradient><linearGradient id="ray" x2="0" y2="1"><stop stop-color="#e9fff0" stop-opacity=".34"/><stop offset="1" stop-color="#e9fff0" stop-opacity="0"/></linearGradient><radialGradient id="glow"><stop stop-color="#ffc65a" stop-opacity=".75"/><stop offset="1" stop-color="#ffc65a" stop-opacity="0"/></radialGradient><radialGradient id="dusk" cx=".52" cy=".42" r=".75"><stop offset=".55" stop-color="#04090d" stop-opacity="0"/><stop offset="1" stop-color="#04090d" stop-opacity=".6"/></radialGradient></defs>')
A(f'<rect width="{W}" height="{H}" fill="url(#sea)"/>')
for a, b, c, d in ((90, 170, -160, 40), (270, 330, 160, 330), (450, 560, 430, 680), (690, 740, 760, 900), (860, 960, 1030, 1260)): A(f'<path d="M{a} 0H{b}L{d} 1000H{c}z" fill="url(#ray)"/>')
# the boat it got away from
A('<path d="M0 0H1040V44Q975 62 910 46T780 46T650 46T520 46T390 46T260 46T130 46T0 46z" fill="#e8fbf0" opacity=".5"/><path d="M96 20H330Q316 96 262 104H168Q112 98 96 20z" fill="#0f3342"/><path d="M104 44H324" stroke="#c8502a" stroke-width="9"/><path d="M262 104l28 0l6 26h-26z" fill="#0f3342"/>')
for i, (x, y, a) in enumerate(((150, 112, 88), (152, 138, 84), (156, 163, 80), (161, 187, 76))): link(x, y, a, i % 2 == 0, .38, i == 3)
# hills, weed, and the bar with its lights on
A('<path d="M0 930Q140 850 300 905T620 880T860 900T1040 850V1100H0z" fill="#0d3a4c"/><path d="M0 1000Q200 930 420 985T800 950T1040 975V1100H0z" fill="#0a2c3c"/>')
A('<ellipse cx="884" cy="900" rx="210" ry="130" fill="url(#glow)"/><path d="M772 952V902Q772 862 812 862H960Q1000 862 1000 902V952z" fill="#16222a"/><path d="M846 862V838H902V862z" fill="#16222a"/><path d="M768 952H1004" stroke="#b98535" stroke-width="7"/>')
for x in (808, 858, 908, 958): A(f'<circle cx="{x}" cy="906" r="18" fill="#b98535"/><circle cx="{x}" cy="906" r="13" fill="#ffd377"/>')
# the seabed, ripples, and the prints it has left
A(f'<path d="M0 1062Q180 1022 420 1048T820 1040T{W} 1052V{H}H0z" fill="url(#sand)"/><path d="M0 1062Q180 1022 420 1048T820 1040T{W} 1052" stroke="#f0cd8c" stroke-width="6" fill="none" opacity=".7"/>')
for y, x0, x1 in ((1104, 560, 760), (1128, 40, 210), (1150, 700, 1000), (1180, 330, 560), (1212, 760, 980), (1236, 60, 330), (1262, 480, 760)): A(f'<path d="M{x0} {y}Q{(x0+x1)/2} {y-16} {x1} {y}" stroke="#f0cd8c" stroke-width="5" fill="none" opacity=".28" stroke-linecap="round"/>')
for x, y, s in ((300, 1150, 1), (170, 1112, .8), (70, 1158, .95)): A(f'<g transform="translate({x} {y}) scale({s} {s*.42:.2f})"><path d="M-50 -58Q-16 -34 74 0Q-16 34 -50 58Q-30 0 -50 -58z" fill="#3f2413" opacity=".6"/></g>')
for x, h, c in ((42, 250, '#1d6a5a'), (78, 190, '#27806a'), (984, 230, '#1d6a5a'), (1012, 300, '#175647')):
    A(f'<path d="M{x} 1100C{x-34} {1100-h*.35:.0f} {x+30} {1100-h*.6:.0f} {x-22} {1100-h}C{x+46} {1100-h*.62:.0f} {x+4} {1100-h*.35:.0f} {x+22} 1100z" fill="{c}"/>')

# how fast it is going
for x, y, l in ((120, 520, 230), (60, 590, 190), (170, 668, 200), (90, 760, 150), (250, 420, 150)): A(f'<path d="M{x} {y}H{x+l}" stroke="#d9fff2" stroke-width="8" stroke-linecap="round" opacity=".42"/>')
A('<ellipse cx="560" cy="1122" rx="250" ry="24" fill="#2a160a" opacity=".5"/>')
for x, y, r in ((196, 1052, 44), (250, 1030, 34), (142, 1070, 34), (100, 1036, 22), (214, 992, 20), (158, 1006, 15), (60, 1066, 18)): A(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#d9ae70" opacity=".85"/><circle cx="{x-r*.22:.0f}" cy="{y-r*.25:.0f}" r="{r*.6:.0f}" fill="#f0cf96" opacity=".7"/>')

# the chain, flying out behind
C = spline([(716, 208), (600, 128), (470, 178), (350, 268), (226, 262), (110, 330)], 60); s = 0; k = 0; last = C[0]; nxt = 34
for i in range(1, len(C)):
    s += math.dist(C[i], last); last = C[i]
    if s >= nxt: a = math.degrees(math.atan2(C[i][1]-C[i-4][1], C[i][0]-C[i-4][0])); k += 1; nxt += 47; end = s > 640; link(*C[i], a, k % 2 == 1, .92, end and k % 2 == 1)
    if s > 680 and k % 2: break
for x, y, a in ((60, 300, 30), (76, 392, -50), (34, 350, 80)): A(f'<rect x="-13" y="-5" width="26" height="10" rx="5" fill="#a9bbbd" transform="translate({x} {y}) rotate({a})"/>')

# the anchor: its two arms have found out they are legs
hip = (478, 812)
bar([hip, (420, 930), (300, 950), (196, 880)], 40, 27, 1); fluke(176, 850, 232, .98)
A('<g transform="translate(478 812) rotate(20)">')
A(f'<circle cy="-668" r="66" fill="none" stroke="{DK}" stroke-width="36"/><circle cy="-668" r="66" fill="none" stroke="{BR}" stroke-width="28"/><path d="M-62 -690A66 66 0 0 1 20 -732" stroke="{HI}" stroke-width="9" fill="none" stroke-linecap="round"/>')
bar([(0, -610), (0, -300), (0, 20)], 34, 50, 1)
A(f'<g transform="translate(0 -505) rotate(-9)">'); bar([(-232, 0), (0, 0), (232, 0)], 25, 25, -1)
for x in (-240, 240): A(f'<circle cx="{x}" r="43" fill="{BR}"/><path d="M{x-42} 8A43 43 0 0 0 {x+42} 8Q{x} 30 {x-42} 8z" fill="{LO}"/><circle cx="{x-13}" cy="-15" r="11" fill="{HI}"/>')
A(f'<rect x="-52" y="-42" width="104" height="84" rx="16" fill="{BR}"/><rect x="-52" y="14" width="104" height="28" rx="14" fill="{LO}"/><path d="M-36 -29H30" stroke="{HI}" stroke-width="8" stroke-linecap="round"/><circle r="13" fill="{DK}"/><circle cx="-3" cy="-3" r="8" fill="{HI}"/></g></g>')
bar([hip, (610, 838), (704, 900), (742, 1010)], 44, 28, -1); fluke(768, 1040, 14, 1.02)
A(f'<circle cx="478" cy="812" r="66" fill="{BR}"/><path d="M414 826A66 66 0 0 0 542 826Q478 862 414 826z" fill="{LO}"/><path d="M432 780A56 56 0 0 1 486 756" stroke="{HI}" stroke-width="11" fill="none" stroke-linecap="round"/><circle cx="478" cy="812" r="20" fill="{DK}"/><circle cx="474" cy="807" r="13" fill="{HI}"/>')

# the neighbours
for x, y, s, c in ((890, 560, 1, '#e0692f'), (946, 640, .72, '#f0a03c')): A(f'<g transform="translate({x} {y}) scale({s})"><path d="M-62 0Q-20 -48 42 -14L84 -40V40L42 14Q-20 48 -62 0z" fill="{c}"/><path d="M-8 -31Q10 -58 34 -22z" fill="{c}"/><path d="M-6 -26Q8 0 -6 26" stroke="#fff" stroke-width="7" fill="none" opacity=".65"/><circle cx="-32" cy="-7" r="13" fill="#fff"/><circle cx="-35" cy="-6" r="6" fill="#14202a"/><ellipse cx="-56" cy="7" rx="5" ry="7" fill="#7d2a12"/></g>')
A('<g transform="translate(916 1212) scale(.92)"><path d="M-52 14L-84 40M-44 26L-66 56M52 14L84 40M44 26L66 56" stroke="#a83a1c" stroke-width="11" stroke-linecap="round"/><path d="M-50 -8Q-92 -30 -84 -70M50 -8Q92 -30 84 -70" stroke="#c8502a" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M-84 -62Q-116 -80 -100 -112L-86 -90L-68 -110Q-58 -78 -84 -62zM84 -62Q116 -80 100 -112L86 -90L68 -110Q58 -78 84 -62z" fill="#d9602f"/><ellipse rx="62" ry="38" fill="#d9602f"/><path d="M-60 8Q0 52 60 8Q40 38 0 38T-60 8z" fill="#a83a1c"/><path d="M-20 -32V-54M20 -32V-54" stroke="#d9602f" stroke-width="8"/><circle cx="-20" cy="-60" r="14" fill="#fff"/><circle cx="20" cy="-60" r="14" fill="#fff"/><circle cx="-24" cy="-60" r="6" fill="#14202a"/><circle cx="16" cy="-60" r="6" fill="#14202a"/><ellipse cy="6" rx="9" ry="11" fill="#6d2410"/></g>')
for x, y, r in ((380, 560, 12), (346, 520, 8), (398, 500, 6), (300, 740, 9), (800, 420, 9), (826, 384, 6), (640, 640, 7)): A(f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="#d9fff2" stroke-width="3" opacity=".65"/>')
A(f'<rect width="{W}" height="{H}" fill="url(#dusk)"/></svg>')
print('\n'.join(o))
