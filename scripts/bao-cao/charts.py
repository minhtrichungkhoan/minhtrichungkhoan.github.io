# Vẽ biểu đồ minh họa (SVG) cho bản tin theo nhận diện Minh Trí.
# Dùng: python3 charts.py data.json outdir [sang]
#   data.json: kết quả vnd-fetch.js + khóa "sectors": [[tên, %], ...] (đã sắp giảm dần)
#   Cuối phiên (không có 'sang'): màu cho nền sáng. 'sang' = bản phiên sáng, màu nền tối (thanh khoản chỉ đến 11:30, không vẽ khối ngoại 20 phiên)
import json, sys, os
d = json.load(open(sys.argv[1])); out = sys.argv[2]; sang = len(sys.argv) > 3
os.makedirs(out, exist_ok=True)
if sang:  # phiên sáng: nền tối
    GOLD, GOLD2, INK, MUT, GRID, UP, DN, PREV = '#D4AE5E', '#F0D595', '#F3EFE8', '#A19AA3', '#2a262c', '#22C55E', '#F87171', '#5b5560'
else:  # cuối phiên: nền sáng (từ 25/12/2026)
    GOLD, GOLD2, INK, MUT, GRID, UP, DN, PREV = '#C9973A', '#A8781F', '#0F172A', '#64748B', '#E2E8F0', '#16A34A', '#DC2626', '#94A3B8'
F = 'font-family="Inter" '

def num(v, n=0):
    s = f'{abs(v):,.{n}f}'.replace(',', 'X').replace('.', ',').replace('X', '.')
    return ('−' if v < 0 else '') + s

def tm(t):  # phút giao dịch, gộp nghỉ trưa
    h, m = map(int, t.split(':')); x = h * 60 + m
    return x - 540 if x <= 690 else 150 + (x - 780)

# 1) Thanh khoản khớp lệnh HOSE lũy kế: hôm nay vs phiên trước
W, H, L, R, T, B = 900, 330, 70, 20, 20, 50
end = 150 if sang else 262
def path(series, close=False):
    pts = sorted((tm(k), v) for k, v in series.items() if k >= '09:00' and tm(k) <= end)
    return pts
tod, prv = path(d['liq']['today']), path(d['liq']['prev'])
ymax = max([v for _, v in tod + prv] + [1])
step = 2000 if ymax > 6000 else 1000
ytop = (int(ymax / step) + 1) * step
X = lambda m: L + (W - L - R) * m / end
Y = lambda v: T + (H - T - B) * (1 - v / ytop)
s = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">']
for v in range(0, ytop + 1, step):
    s.append(f'<line x1="{L}" x2="{W-R}" y1="{Y(v):.1f}" y2="{Y(v):.1f}" stroke="{GRID}"/>')
    s.append(f'<text {F}x="{L-10}" y="{Y(v)+6:.1f}" fill="{MUT}" font-size="17" text-anchor="end">{num(v/1000, 0) + "k" if v else "0"}</text>')
ticks = ['09:00', '10:00', '11:00', '11:30'] + ([] if sang else ['13:00', '14:00', '14:45'])
for t in ticks:
    s.append(f'<text {F}x="{X(tm(t)):.1f}" y="{H-18}" fill="{MUT}" font-size="17" text-anchor="middle">{t if t!="11:30" or sang else "11:30|13:00"}</text>' if t != '13:00' else '')
def poly(pts, col, fill):
    if not pts: return ''
    p = ' '.join(f'{X(m):.1f},{Y(v):.1f}' for m, v in pts)
    a = f'<polygon points="{X(pts[0][0]):.1f},{Y(0):.1f} {p} {X(pts[-1][0]):.1f},{Y(0):.1f}" fill="{fill}"/>' if fill else ''
    return a + f'<polyline points="{p}" fill="none" stroke="{col}" stroke-width="4" stroke-linejoin="round"/>'
s.append(poly(prv, PREV, None))
s.append(poly(tod, GOLD, 'rgba(212,174,94,.18)'))
if tod:
    m, v = tod[-1]
    s.append(f'<circle cx="{X(m):.1f}" cy="{Y(v):.1f}" r="7" fill="{GOLD2}"/>')
s.append('</svg>')
open(f'{out}/liq.svg', 'w').write(''.join(s))

# 2) Khối ngoại HOSE 20 phiên (tỷ đồng)
if not sang:
    rows = [r for r in d['fr'] if r[0] == 'VNINDEX'][:20][::-1]
    W, H, L, R, T, B = 900, 330, 70, 10, 20, 50
    vmax = max(abs(r[4]) for r in rows); st = 500 if vmax < 2500 else (1000 if vmax < 5000 else 2000)
    lim = (int(vmax / st) + 1) * st
    Y = lambda v: T + (H - T - B) * (lim - v) / (2 * lim)
    bw = (W - L - R) / len(rows)
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">']
    for v in range(-lim, lim + 1, st):
        s.append(f'<line x1="{L}" x2="{W-R}" y1="{Y(v):.1f}" y2="{Y(v):.1f}" stroke="{GRID if v else MUT}"/>')
        s.append(f'<text {F}x="{L-10}" y="{Y(v)+6:.1f}" fill="{MUT}" font-size="17" text-anchor="end">{num(v)}</text>')
    for i, r in enumerate(rows):
        x = L + i * bw + bw * .18; v = r[4]
        y0, y1 = sorted([Y(0), Y(v)])
        s.append(f'<rect x="{x:.1f}" y="{y0:.1f}" width="{bw*.64:.1f}" height="{max(y1-y0,1):.1f}" rx="3" fill="{UP if v>=0 else DN}" opacity="{1 if i==len(rows)-1 else .75}"/>')
        if i % 4 == 3 or i == len(rows) - 1:
            dd, mm = r[1][3:], r[1][:2]
            s.append(f'<text {F}x="{x+bw*.32:.1f}" y="{H-18}" fill="{MUT}" font-size="17" text-anchor="middle">{dd}/{mm}</text>')
    s.append('</svg>')
    open(f'{out}/fr.svg', 'w').write(''.join(s))

# 3) Toàn bộ ngành (% thay đổi trong ngày)
sec = d.get('sectors') or []
if sec:
    rowh = 34; W = 900; H = rowh * len(sec) + 10; lab = 330
    vmax = max(abs(v) for _, v in sec) or 1
    neg = any(v < 0 for _, v in sec); pos = any(v > 0 for _, v in sec)
    span = (W - lab - 110)
    zero = lab + (span * (max(-min(v for _, v in sec), 0)) / (max(v for _, v in sec if True) - min(v for _, v in sec) or 1) if neg and pos else (span if neg else 0))
    k = span / ((max(v for _, v in sec) if pos else 0) - (min(v for _, v in sec) if neg else 0))
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">']
    s.append(f'<line x1="{zero:.1f}" x2="{zero:.1f}" y1="0" y2="{H}" stroke="{MUT}"/>')
    for i, (n, v) in enumerate(sec):
        y = 5 + i * rowh; c = UP if v > 0 else (DN if v < 0 else GOLD)
        w = abs(v) * k; x = zero if v >= 0 else zero - w
        s.append(f'<text {F}x="{lab-16}" y="{y+22}" fill="{INK}" font-size="19" text-anchor="end">{n.replace("&","&amp;")}</text>')
        s.append(f'<rect x="{x:.1f}" y="{y+6}" width="{max(w,2):.1f}" height="{rowh-12}" rx="4" fill="{c}"/>')
        s.append(f'<text {F}x="{W-4}" y="{y+22}" fill="{c}" font-size="18" font-weight="700" text-anchor="end">{"+" if v>0 else ""}{num(v,2)}%</text>')
    s.append('</svg>')
    open(f'{out}/sec.svg', 'w').write(''.join(s))
print('ok', os.listdir(out))
