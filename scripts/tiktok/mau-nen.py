"""Ảnh TikTok (1080x1920) "Mẫu nến đáng chú ý": MỖI MÃ MỘT ẢNH, cùng phong cách diem-tin/carousel.

Cách dùng:  python3 scripts/tiktok/mau-nen.py du-lieu.json tiktok/2026-12-04-nen
  -> tiktok/2026-12-04-nen-MSB.png, -nen-BCM.png, ...

du-lieu.json:
  ngay, thu
  gia : {MA: [[yy-mm-dd, mở, cao, thấp, đóng, KL nghìn cp], ...]}  (giá điều chỉnh, nghìn đồng, >= 200 phiên)
  muc : [{ma, mau, huong ("tăng"/"giảm"), vung, kl ("2,0"), so_nen (1-3), duong (["MA50","MA200","DAY60"]), ghi_chu (HTML ngắn)}]
  luu_y: 1 câu nhắc xác nhận.
Nội dung nằm trong vùng an toàn TikTok (trên 150, trái 64, phải 150, dưới 430). Không ghi số điện thoại / Zalo.
"""
import json, sys, pathlib
from playwright.sync_api import sync_playwright

src, prefix = sys.argv[1], sys.argv[2]
d = json.loads(pathlib.Path(src).read_text(encoding="utf-8"))
N = 60

def vn(x, k=2): return f"{x:,.{k}f}".replace(',', 'X').replace('.', ',').replace('X', '.')
def ma(c, i, n): return sum(c[i-n+1:i+1]) / n if i >= n-1 else None

def svg(m):
    b = d['gia'][m['ma']]; c = [x[4] for x in b]; L = len(b); s = L - N; bars = b[s:]
    m50 = [ma(c, i, 50) for i in range(s, L)]; m200 = [ma(c, i, 200) for i in range(s, L)]
    day60 = min(x[3] for x in b[L-61:L-1]); vtb = sum(x[5] for x in b[L-21:L-1]) / 20
    vals = [x[2] for x in bars] + [x[3] for x in bars]
    if 'MA50' in m['duong']: vals += [v for v in m50 if v]
    if 'MA200' in m['duong']: vals += [v for v in m200 if v]
    if 'DAY60' in m['duong']: vals.append(day60)
    hi, lo = max(vals), min(vals); pd = (hi - lo) * .07; hi += pd; lo -= pd
    W, H, VH, X0, X1 = 800, 320, 80, 4, 712
    cw = (X1 - X0) / N; y = lambda p: 12 + (hi - p) / (hi - lo) * (H - 24)
    vmax = max(x[5] for x in bars); o = [f'<svg viewBox="0 0 {W} {H+VH+44}" width="100%">']
    for k in range(5):
        p = lo + (hi - lo) * k / 4; yy = y(p)
        o.append(f'<line x1="{X0}" x2="{X1}" y1="{yy:.1f}" y2="{yy:.1f}" stroke="#E3E8F4"/><text x="{X1+8}" y="{yy+7:.1f}" fill="#5B6683" font-size="20" font-weight="600">{vn(p)}</text>')
    k = m['so_nen']; hx = X0 + (N - k) * cw - 4
    o.append(f'<rect x="{hx:.1f}" y="2" width="{k*cw+8:.1f}" height="{H+VH+18}" rx="10" fill="#FFD54A" fill-opacity=".35" stroke="#F5B82E" stroke-width="2.5" stroke-dasharray="8 6"/>')
    if 'DAY60' in m['duong']:
        o.append(f'<line x1="{X0}" x2="{X1}" y1="{y(day60):.1f}" y2="{y(day60):.1f}" stroke="#1D6FE0" stroke-width="3" stroke-dasharray="10 7"/>')
    for nm, arr, col in (('MA50', m50, '#F08C00'), ('MA200', m200, '#8B3FD9')):
        if nm in m['duong']:
            o.append('<polyline points="' + ' '.join(f'{X0+(i+.5)*cw:.1f},{y(v):.1f}' for i, v in enumerate(arr) if v) + f'" fill="none" stroke="{col}" stroke-width="3.5"/>')
    for i, (dt, op, h, l, cl, v) in enumerate(bars):
        cx = X0 + (i + .5) * cw; col = '#0E9F5B' if cl >= op else '#E3343A'; sel = i >= N - k
        o.append(f'<line x1="{cx:.1f}" x2="{cx:.1f}" y1="{y(h):.1f}" y2="{y(l):.1f}" stroke="{col}" stroke-width="{3 if sel else 1.8}"/>')
        t, bt = y(max(op, cl)), y(min(op, cl)); bw = cw * (.78 if sel else .64)
        o.append(f'<rect x="{cx-bw/2:.1f}" y="{t:.1f}" width="{bw:.1f}" height="{max(bt-t,2):.1f}" fill="{col}"/>')
        vh = v / vmax * (VH - 8); o.append(f'<rect x="{cx-cw*.32:.1f}" y="{H+18+VH-vh:.1f}" width="{cw*.64:.1f}" height="{vh:.1f}" fill="{col}" fill-opacity="{1 if sel else .4}"/>')
    ty = H + 18 + VH - vtb / vmax * (VH - 8)
    o.append(f'<line x1="{X0}" x2="{X1}" y1="{ty:.1f}" y2="{ty:.1f}" stroke="#33405F" stroke-width="2" stroke-dasharray="6 6"/><text x="{X1+8}" y="{ty+7:.1f}" fill="#33405F" font-size="19" font-weight="700">TB20</text>')
    for i in (0, 30, N - 1):
        dt = bars[i][0]; o.append(f'<text x="{X0+(i+.5)*cw:.1f}" y="{H+VH+42}" fill="#5B6683" font-size="19" font-weight="600" text-anchor="{"start" if i==0 else "middle"}">{dt[6:8]}/{dt[3:5]}</text>')
    o.append('</svg>')
    lg = []
    if 'MA50' in m['duong']: lg.append(f'<span><i style="background:#F08C00"></i>MA50 <b>{vn(m50[-1])}</b></span>')
    if 'MA200' in m['duong']: lg.append(f'<span><i style="background:#8B3FD9"></i>MA200 <b>{vn(m200[-1])}</b></span>')
    if 'DAY60' in m['duong']: lg.append(f'<span><i style="background:#1D6FE0"></i>Đáy 60 phiên <b>{vn(day60)}</b></span>')
    last, prev = bars[-1][4], bars[-2][4]
    return ''.join(o), ''.join(lg), last, (last / prev - 1) * 100


# Đặc điểm / ý nghĩa ngắn của từng mẫu (bám quy tắc trong scripts/mau-nen/nhan-dien.js).
TU_DIEN = {
 'Hammer': ('Thân nhỏ ở đầu trên, bóng dưới dài ≥ 2 lần thân, gần như không có bóng trên; xuất hiện sau nhịp giảm.',
            'Bên bán đẩy giá xuống sâu nhưng bên mua kéo lên lại: dấu hiệu lực bán suy yếu, có thể đảo chiều tăng.'),
 'Inverted Hammer': ('Thân nhỏ ở đầu dưới, bóng trên dài ≥ 2 lần thân, gần như không có bóng dưới; xuất hiện sau nhịp giảm.',
            'Bên mua bắt đầu thử đẩy giá lên: tín hiệu sớm của đảo chiều tăng, cần phiên sau xác nhận.'),
 'Bullish Engulfing': ('Nến xanh thân dài bao trùm toàn bộ thân nến đỏ phiên trước, sau nhịp giảm.', 'Bên mua áp đảo hoàn toàn bên bán: tín hiệu đảo chiều tăng mạnh.'),
 'Piercing Pattern': ('Sau nến đỏ dài, nến xanh mở thấp hơn giá đóng cửa trước rồi đóng cửa vượt giữa thân nến đỏ.', 'Lực mua lấy lại hơn nửa mức giảm: tín hiệu đảo chiều tăng.'),
 'Bullish Harami': ('Nến thân nhỏ nằm gọn trong thân nến đỏ dài phiên trước.', 'Đà giảm chững lại, thị trường do dự: có thể đảo chiều tăng.'),
 'Morning Star': ('Ba nến: đỏ dài, nến thân nhỏ, rồi nến xanh đóng cửa vượt giữa thân nến đỏ đầu tiên.', 'Đáy ngắn hạn có thể đã hình thành: tín hiệu đảo chiều tăng.'),
 'Three White Soldiers': ('Ba nến xanh liên tiếp, mỗi nến mở trong thân và đóng cao hơn nến trước, bóng trên ngắn.', 'Lực mua bền bỉ nhiều phiên: xác nhận xu hướng tăng.'),
 'Hanging Man': ('Hình dạng như búa (bóng dưới dài) nhưng xuất hiện sau nhịp tăng.', 'Lực bán bắt đầu xuất hiện ở vùng cao: cảnh báo đảo chiều giảm.'),
 'Shooting Star': ('Thân nhỏ ở đầu dưới, bóng trên dài ≥ 2 lần thân, xuất hiện sau nhịp tăng.', 'Giá bị đẩy ngược từ vùng cao: cảnh báo đảo chiều giảm.'),
 'Bearish Engulfing': ('Nến đỏ thân dài bao trùm thân nến xanh phiên trước, sau nhịp tăng.', 'Bên bán áp đảo: tín hiệu đảo chiều giảm mạnh.'),
 'Dark Cloud Cover': ('Sau nến xanh dài, nến đỏ mở cao hơn rồi đóng cửa dưới giữa thân nến xanh.', 'Lực bán lấy lại hơn nửa mức tăng: cảnh báo đảo chiều giảm.'),
 'Bearish Harami': ('Nến thân nhỏ nằm gọn trong thân nến xanh dài phiên trước.', 'Đà tăng chững lại: có thể đảo chiều giảm.'),
 'Evening Star': ('Ba nến: xanh dài, nến thân nhỏ, rồi nến đỏ đóng cửa dưới giữa thân nến xanh đầu tiên.', 'Đỉnh ngắn hạn có thể đã hình thành: tín hiệu đảo chiều giảm.'),
 'Three Black Crows': ('Ba nến đỏ liên tiếp, mỗi nến mở trong thân và đóng thấp hơn nến trước.', 'Lực bán bền bỉ nhiều phiên: xác nhận xu hướng giảm.'),
}
def giai_thich(ten):
    out = []
    for part in ten.split('+'):
        key = part.split('(')[0].strip()
        if key in TU_DIEN: out.append((key, *TU_DIEN[key]))
    return out

CSS = '''*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1920px;color:#fff;font-family:'Be Vietnam Pro',sans-serif;overflow:hidden}
html{background:radial-gradient(900px 620px at 100% 0%,rgba(255,206,84,.38),transparent 60%),radial-gradient(800px 700px at 0% 100%,rgba(56,189,248,.30),transparent 60%),linear-gradient(170deg,#0B2C8F 0%,#1747C9 55%,#0E37A8 100%)}
.up{color:#0E9F5B}.dn{color:#E3343A}
.pg{width:1080px;height:1920px;padding:150px 150px 430px 64px}
.in{display:flex;flex-direction:column;transform-origin:0 0}.in>*{flex-shrink:0}
.top{display:flex;align-items:center;gap:18px}
.lg{width:76px;height:76px;border-radius:20px;display:grid;place-items:center;background:linear-gradient(145deg,#FFE07A,#F5B82E);color:#0B2C8F;font-weight:800;font-size:48px}
.br b{display:block;font-size:32px;font-weight:800}.br span{font-size:17px;color:#FFD54A;letter-spacing:.3em;font-weight:700}
.pn{margin-left:auto;font-size:24px;font-weight:800;color:#0B2C8F;background:#FFD54A;border-radius:999px;padding:8px 20px}
.kick{margin-top:34px;display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.kick b{font-size:50px;line-height:1.1;font-weight:800;letter-spacing:.02em;color:#0B2C8F;background:linear-gradient(120deg,#FFE07A,#F5B82E);border-radius:18px;padding:10px 24px;box-shadow:0 10px 28px rgba(245,184,46,.5)}
.kick span{font-size:28px;font-weight:800;color:#FFD54A;letter-spacing:.06em}
h1{margin-top:8px;display:flex;align-items:baseline;gap:22px;flex-wrap:wrap}
h1 b{font-size:110px;line-height:1;font-weight:800}
h1 span{font-size:30px;font-weight:800;color:#0B2C8F;background:#FFD54A;border-radius:14px;padding:6px 16px}
.mau{margin-top:16px;display:inline-block;align-self:flex-start;font-size:64px;line-height:1.1;font-weight:800;color:#fff;background:#071E6B;border:4px solid #FFD54A;border-radius:22px;padding:12px 26px;box-shadow:0 12px 32px rgba(0,0,0,.3)}
.mau small{display:block;font-size:24px;letter-spacing:.14em;color:#FFD54A;margin-bottom:4px}
.card{margin-top:24px;padding:24px 26px;border-radius:28px;background:#fff;color:#0E1630;box-shadow:0 14px 40px rgba(4,20,80,.35)}
.px{display:flex;align-items:center;gap:18px;font-size:46px;font-weight:800}
.px span{font-size:32px;color:#fff;border-radius:14px;padding:4px 14px}.px span.up{background:#0E9F5B}.px span.dn{background:#E3343A}
.tags{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}
.tags div{font-size:24px;font-weight:700;color:#33405F;background:#F1F5FF;border:1px solid #D5DCEE;border-radius:12px;padding:6px 14px}
.tags b{color:#0B2C8F}
.leg{display:flex;flex-wrap:wrap;gap:20px;margin-top:6px;font-size:23px;font-weight:600;color:#33405F}
.leg i{display:inline-block;width:30px;height:6px;border-radius:3px;margin-right:8px;vertical-align:middle}
.leg .hl i{background:#FFD54A;height:16px;border:2px dashed #F5B82E}
.note{font-size:29px;line-height:1.42;font-weight:600;color:#1C2846}.note b{color:#0B2C8F;background:linear-gradient(transparent 58%,#FFE07A 58%)}
.info{margin-top:24px;padding:22px 26px;border-radius:28px;background:#071E6B;border:3px solid #FFD54A;color:#fff}
.info .r{display:flex;gap:14px;font-size:27px;line-height:1.4;font-weight:600;margin-top:10px}.info .r:first-child{margin-top:0}
.info .r i{flex:none;font-style:normal;font-size:20px;font-weight:800;color:#0B2C8F;background:#FFD54A;border-radius:8px;padding:4px 10px;margin-top:4px;letter-spacing:.04em}
.info h4{font-size:24px;color:#FFD54A;letter-spacing:.08em;margin:14px 0 2px}.info h4:first-child{margin-top:0}
.dis{margin-top:18px;font-size:22px;color:#D6E2FF;line-height:1.4}'''

FIT = '''(function(){const P=document.getElementById('pg');const W=1080-64-150,H=1920-150-430;
const I=document.createElement('div');I.className='in';while(P.firstChild)I.appendChild(P.firstChild);P.appendChild(I);
const fit=()=>{let z=1;for(let k=0;k<60;k++){I.style.width=(W/z)+'px';I.style.height=(H/z)+'px';I.style.zoom=z;
if(I.scrollHeight<=I.clientHeight+1&&I.scrollWidth<=I.clientWidth+1)break;z-=0.01;}};fit();document.fonts.ready.then(fit);})();'''

def info(m):
    g = giai_thich(m['mau']); many = len(g) > 1
    return '<div class="info">' + ''.join((f'<h4>{k.upper()}</h4>' if many else '') + f'<div class="r"><i>ĐẶC ĐIỂM</i><span>{a}</span></div><div class="r"><i>Ý NGHĨA</i><span>{b}</span></div>' for k, a, b in g) + '</div>' if g else ''

fonts = pathlib.Path(__file__).with_name('fonts') / 'fonts.css'
tmp = pathlib.Path(__file__).with_name('_mau-nen.tmp.html')
with sync_playwright() as p:
    try: b = p.chromium.launch()
    except Exception: b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    for k, m in enumerate(d['muc'], 1):
        chart, leg, last, pct = svg(m)
        cls = 'up' if pct >= 0 else 'dn'
        html = f'''<!doctype html><html lang="vi"><head><meta charset="utf-8"><link rel="stylesheet" href="{fonts.resolve().as_uri()}"><style>{CSS}</style></head><body><div class="pg" id="pg">
<div class="top"><div class="lg">T</div><div class="br"><b>MINH TRÍ</b><span>CHỨNG KHOÁN</span></div><div class="pn">{k}/{len(d["muc"])}</div></div>
<div class="kick"><b>MẪU NẾN ĐÁNG CHÚ Ý</b><span>{d["ngay"]}</span></div>
<h1><b>{m["ma"]}</b><span>Tín hiệu {m["huong"]}</span></h1>
<div class="mau"><small>TÊN MẪU NẾN</small>{m["mau"]}</div>
<div class="card"><div class="px">{vn(last*1000,0)}đ<span class="{cls}">{"+" if pct>=0 else ""}{vn(pct)}%</span></div>
<div class="tags"><div>Vùng: <b>{m["vung"]}</b></div><div>KL <b>{m["kl"]} lần</b> TB20</div></div></div>
<div class="card">{chart}<div class="leg">{leg}<span class="hl"><i></i>Nến tín hiệu</span></div></div>
{info(m)}
<div class="card note">{m["ghi_chu"]}</div>
<div class="dis">Thông tin tham khảo, không phải khuyến nghị đầu tư.</div>
</div><script>{FIT}</script></body></html>'''
        tmp.write_text(html, encoding='utf-8')
        pg = b.new_page(viewport={"width": 1080, "height": 1920})
        pg.goto(tmp.resolve().as_uri()); pg.evaluate("document.fonts.ready.then(()=>1)"); pg.wait_for_timeout(400)
        out = f"{prefix}-{m['ma']}.png"; pg.screenshot(path=out); pg.close(); print('Đã lưu', out)
    b.close()
tmp.unlink(missing_ok=True)
