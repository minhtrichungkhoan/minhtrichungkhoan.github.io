"""Ảnh "Mẫu nến đáng chú ý": MỖI MÃ MỘT ẢNH, cùng phong cách diem-tin/carousel, 2 khổ:
  - TikTok 1080x1920 (9:16), nội dung trong vùng an toàn, KHÔNG số điện thoại
  - Facebook 1080x1350 (4:5, khổ dọc lớn nhất bảng tin Facebook hiển thị đủ), chân có số điện thoại

Cách dùng:  python3 scripts/tiktok/mau-nen.py du-lieu.json tiktok/2026-12-04-nen
  -> tiktok/2026-12-04-nen-MSB.png (TikTok), tiktok/2026-12-04-nen-MSB-fb.png (Facebook), ...
  ghi_chu ngắn 1–2 câu (≤ 120 ký tự) để chữ đủ to trên điện thoại.

du-lieu.json:
  ngay, thu
  gia : {MA: [[yy-mm-dd, mở, cao, thấp, đóng, KL nghìn cp], ...]}  (giá điều chỉnh, nghìn đồng, >= 200 phiên)
  muc : [{ma, mau, huong ("tăng"/"giảm"), vung, kl ("2,0"), so_nen (1-3), duong (["MA50","MA200","DAY60"]), ghi_chu (HTML ngắn)}]
  luu_y: 1 câu nhắc xác nhận.
Nội dung nằm trong vùng an toàn TikTok (trên 380 vì TikTok ảnh cắt + thanh tìm kiếm che, trái 64, phải 150, dưới 280). Không ghi số điện thoại / Zalo.
"""
import json, sys, pathlib
from playwright.sync_api import sync_playwright

src, prefix = sys.argv[1], sys.argv[2]
d = json.loads(pathlib.Path(src).read_text(encoding="utf-8"))
N = 60

def vn(x, k=2): return f"{x:,.{k}f}".replace(',', 'X').replace('.', ',').replace('X', '.')
def ma(c, i, n): return sum(c[i-n+1:i+1]) / n if i >= n-1 else None

def svg(m, H0=360, VH0=90):
    b = d['gia'][m['ma']]; c = [x[4] for x in b]; L = len(b); s = L - N; bars = b[s:]
    m50 = [ma(c, i, 50) for i in range(s, L)]; m200 = [ma(c, i, 200) for i in range(s, L)]
    day60 = min(x[3] for x in b[L-61:L-1]); vtb = sum(x[5] for x in b[L-21:L-1]) / 20
    vals = [x[2] for x in bars] + [x[3] for x in bars]
    if 'MA50' in m['duong']: vals += [v for v in m50 if v]
    if 'MA200' in m['duong']: vals += [v for v in m200 if v]
    if 'DAY60' in m['duong']: vals.append(day60)
    hi, lo = max(vals), min(vals); pd = (hi - lo) * .07; hi += pd; lo -= pd
    W, H, VH, X0, X1 = 800, H0, VH0, 4, 712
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


# Đặc điểm / ý nghĩa NGẮN (1 dòng) của từng mẫu, bám quy tắc trong scripts/mau-nen/nhan-dien.js.
TU_DIEN = {
 'Hammer': ('Thân nhỏ ở trên, bóng dưới dài ≥ 2 lần thân, sau nhịp giảm', 'Lực bán suy yếu, có thể đảo chiều tăng'),
 'Inverted Hammer': ('Thân nhỏ ở dưới, bóng trên dài ≥ 2 lần thân, sau nhịp giảm', 'Bên mua thử kéo giá, tín hiệu sớm đảo chiều tăng'),
 'Bullish Engulfing': ('Nến xanh dài bao trùm thân nến đỏ trước đó', 'Bên mua áp đảo, đảo chiều tăng mạnh'),
 'Piercing Pattern': ('Nến xanh đóng cửa vượt giữa thân nến đỏ dài trước đó', 'Mua lấy lại hơn nửa mức giảm, đảo chiều tăng'),
 'Bullish Harami': ('Nến nhỏ nằm gọn trong thân nến đỏ dài trước đó', 'Đà giảm chững lại, có thể đảo chiều tăng'),
 'Morning Star': ('Đỏ dài, nến nhỏ, rồi xanh vượt giữa thân nến đỏ', 'Đáy ngắn hạn có thể đã hình thành'),
 'Three White Soldiers': ('Ba nến xanh liên tiếp, mỗi nến đóng cao hơn', 'Lực mua bền bỉ, xác nhận xu hướng tăng'),
 'Hanging Man': ('Dáng búa, bóng dưới dài, xuất hiện sau nhịp tăng', 'Lực bán xuất hiện ở vùng cao, cảnh báo giảm'),
 'Shooting Star': ('Thân nhỏ ở dưới, bóng trên dài, sau nhịp tăng', 'Giá bị đẩy ngược từ vùng cao, cảnh báo giảm'),
 'Bearish Engulfing': ('Nến đỏ dài bao trùm thân nến xanh trước đó', 'Bên bán áp đảo, đảo chiều giảm mạnh'),
 'Dark Cloud Cover': ('Nến đỏ đóng cửa dưới giữa thân nến xanh dài trước đó', 'Bán lấy lại hơn nửa mức tăng, cảnh báo giảm'),
 'Bearish Harami': ('Nến nhỏ nằm gọn trong thân nến xanh dài trước đó', 'Đà tăng chững lại, có thể đảo chiều giảm'),
 'Evening Star': ('Xanh dài, nến nhỏ, rồi đỏ đóng dưới giữa thân nến xanh', 'Đỉnh ngắn hạn có thể đã hình thành'),
 'Three Black Crows': ('Ba nến đỏ liên tiếp, mỗi nến đóng thấp hơn', 'Lực bán bền bỉ, xác nhận xu hướng giảm'),
}
def giai_thich(ten):
    return [(k, *TU_DIEN[k]) for k in (p.split('(')[0].strip() for p in ten.split('+')) if k in TU_DIEN]

CSS = """*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:var(--h);color:#fff;font-family:'Be Vietnam Pro',sans-serif;overflow:hidden}
html{background:radial-gradient(900px 620px at 100% 0%,rgba(255,206,84,.38),transparent 60%),radial-gradient(800px 700px at 0% 100%,rgba(56,189,248,.30),transparent 60%),linear-gradient(170deg,#0B2C8F 0%,#1747C9 55%,#0E37A8 100%)}
.up{color:#0E9F5B}.dn{color:#E3343A}
.pg{width:1080px;height:var(--h);padding:var(--pad)}
.in{display:flex;flex-direction:column;transform-origin:0 0}.in>*{flex-shrink:0}
.top{display:flex;align-items:center;gap:16px}
.lg{width:66px;height:66px;border-radius:18px;display:grid;place-items:center;background:linear-gradient(145deg,#FFE07A,#F5B82E);color:#0B2C8F;font-weight:800;font-size:42px}
.br b{display:block;font-size:28px;font-weight:800}.br span{font-size:15px;color:#FFD54A;letter-spacing:.3em;font-weight:700}
.pn{margin-left:auto;font-size:24px;font-weight:800;color:#0B2C8F;background:#FFD54A;border-radius:999px;padding:6px 18px}
.kick{margin-top:24px;display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.kick b{font-size:52px;line-height:1.1;font-weight:800;color:#0B2C8F;background:linear-gradient(120deg,#FFE07A,#F5B82E);border-radius:18px;padding:8px 22px;box-shadow:0 10px 28px rgba(245,184,46,.5)}
.kick span{font-size:28px;font-weight:800;color:#FFD54A}
.hd{margin-top:20px;display:flex;align-items:center;gap:20px;flex-wrap:wrap}
.hd b{font-size:104px;line-height:1;font-weight:800}
.hd .p{font-size:46px;font-weight:800}
.hd .c{font-size:36px;font-weight:800;color:#fff;border-radius:14px;padding:4px 14px}.hd .c.up{background:#0E9F5B}.hd .c.dn{background:#E3343A}
.mau{margin-top:16px;padding:14px 24px;border-radius:22px;background:#071E6B;border:4px solid #FFD54A;box-shadow:0 12px 32px rgba(0,0,0,.3)}
.mau small{display:flex;justify-content:space-between;font-size:24px;font-weight:800;letter-spacing:.1em;color:#FFD54A}
.mau small i{font-style:normal;letter-spacing:0;color:#0B2C8F;background:#FFD54A;border-radius:10px;padding:2px 12px}
.mau div{font-size:60px;line-height:1.12;font-weight:800}
.card{margin-top:18px;padding:18px 22px 14px;border-radius:26px;background:#fff;color:#0E1630;box-shadow:0 14px 40px rgba(4,20,80,.35)}
.tags{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:8px}
.tags div{font-size:27px;font-weight:700;color:#33405F;background:#F1F5FF;border:1px solid #D5DCEE;border-radius:12px;padding:4px 14px}.tags b{color:#0B2C8F}
.leg{display:flex;flex-wrap:wrap;gap:6px 22px;margin-top:4px;font-size:25px;font-weight:700;color:#33405F}
.leg i{display:inline-block;width:30px;height:7px;border-radius:3px;margin-right:8px;vertical-align:middle}
.leg .hl i{background:#FFD54A;height:18px;border:2px dashed #F5B82E}
.info{margin-top:18px;padding:18px 24px;border-radius:26px;background:#071E6B;border:3px solid #FFD54A}
.info .r{display:flex;gap:14px;align-items:flex-start;font-size:32px;line-height:1.3;font-weight:700;margin-top:10px}.info .r:first-child{margin-top:0}
.info .r i{flex:none;font-style:normal;width:150px;text-align:center;font-size:22px;font-weight:800;color:#0B2C8F;background:#FFD54A;border-radius:8px;padding:4px 0;margin-top:4px}
.info h4{font-size:24px;color:#FFD54A;letter-spacing:.08em;margin:12px 0 4px}.info h4:first-child{margin-top:0}
.note{font-size:33px;line-height:1.35;font-weight:700;color:#1C2846}.note b{color:#0B2C8F;background:linear-gradient(transparent 58%,#FFE07A 58%)}
.ft{margin-top:14px;display:flex;justify-content:space-between;gap:20px;font-size:22px;color:#D6E2FF;line-height:1.35}.ft b{color:#FFD54A}
.fb .in{justify-content:flex-start}.fb .hd b{font-size:84px}.fb .kick b{font-size:44px}.fb .mau div{font-size:50px}"""

FIT = """(function(){const P=document.getElementById('pg');const cs=getComputedStyle(P);
const W=P.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight),H=P.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom);
const I=document.createElement('div');I.className='in';while(P.firstChild)I.appendChild(P.firstChild);P.appendChild(I);
const fit=()=>{let z=1;for(let k=0;k<60;k++){I.style.width=(W/z)+'px';I.style.height=(H/z)+'px';I.style.zoom=z;
if(I.scrollHeight<=I.clientHeight+1&&I.scrollWidth<=I.clientWidth+1)break;z-=0.01;}document.body.dataset.zoom=z.toFixed(2)};fit();document.fonts.ready.then(fit);})();"""

def info(m):
    g = giai_thich(m['mau']); many = len(g) > 1
    if not g: return ''
    if many:  # nhiều mẫu: mỗi mẫu 1 dòng đặc điểm (nhãn = tên mẫu), rồi 1 dòng ý nghĩa chung
        ten = lambda k: ''.join(w[0] for w in k.split()) if len(k) > 10 else k
        return '<div class="info">' + ''.join(f'<div class="r"><i>{k.upper() if len(k)<=10 else k.split()[0].upper()}</i><span>{a}</span></div>' for k, a, b in g) + f'<div class="r"><i>Ý NGHĨA</i><span>{g[0][2]}</span></div></div>'
    k, a, b = g[0]
    return f'<div class="info"><div class="r"><i>ĐẶC ĐIỂM</i><span>{a}</span></div><div class="r"><i>Ý NGHĨA</i><span>{b}</span></div></div>'

def page(m, k, n, fb):
    chart, leg, last, pct = svg(m, *( (300, 70) if fb else (280, 70) ))
    cls = 'up' if pct >= 0 else 'dn'
    h, pad = ('1350px', '48px 56px 40px') if fb else ('1920px', '380px 150px 280px 64px')
    ft = ('<div class="ft"><span>Minh Trí Chứng Khoán · <b>0833 703 936</b></span><span>Tham khảo, không phải khuyến nghị đầu tư</span></div>' if fb
          else '<div class="ft"><span>Thông tin tham khảo, không phải khuyến nghị đầu tư.</span></div>')
    return f"""<!doctype html><html lang="vi" style="--h:{h};--pad:{pad}"><head><meta charset="utf-8"><link rel="stylesheet" href="{fonts.resolve().as_uri()}"><style>{CSS}</style></head><body class="{'fb' if fb else 'tt'}"><div class="pg" id="pg">
<div class="top"><div class="lg" style="background:none;box-shadow:none;border:0;border-radius:0"><svg style="width:100%;height:100%;display:block" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#0A090B"/><circle cx="50" cy="50" r="40" fill="none" stroke="#D4AE5E" stroke-width="6"/><rect x="30" y="29" width="40" height="11" rx="2" fill="#F0D595"/><rect x="44.5" y="29" width="11" height="44" rx="2" fill="#F0D595"/></svg></div><div class="br"><b>MINH TRÍ</b><span>CHỨNG KHOÁN</span></div><div class="pn">{k}/{n}</div></div>
<div class="kick"><b>MẪU NẾN ĐÁNG CHÚ Ý</b><span>{d["ngay"]}</span></div>
<div class="hd"><b>{m["ma"]}</b><span class="p">{vn(last*1000,0)}đ</span><span class="c {cls}">{"+" if pct>=0 else ""}{vn(pct)}%</span></div>
<div class="mau"><small>TÊN MẪU NẾN<i>Tín hiệu {m["huong"]}</i></small><div>{m["mau"]}</div></div>
<div class="card"><div class="tags"><div>Vùng: <b>{m["vung"]}</b></div><div>KL <b>{m["kl"]} lần</b> TB20</div></div>{chart}<div class="leg">{leg}<span class="hl"><i></i>Nến tín hiệu</span></div></div>
{info(m)}
<div class="card note">{m.get("ghi_chu_ngan") or m["ghi_chu"]}</div>
{ft}
</div><script>{FIT}</script></body></html>"""

fonts = pathlib.Path(__file__).with_name('fonts') / 'fonts.css'
tmp = pathlib.Path(__file__).with_name('_mau-nen.tmp.html')
with sync_playwright() as p:
    try: b = p.chromium.launch()
    except Exception: b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    n = len(d['muc'])
    for k, m in enumerate(d['muc'], 1):
        for fb in (False, True):
            tmp.write_text(page(m, k, n, fb), encoding='utf-8')
            pg = b.new_page(viewport={"width": 1080, "height": 1350 if fb else 1920})
            pg.goto(tmp.resolve().as_uri()); pg.evaluate("document.fonts.ready.then(()=>1)"); pg.wait_for_timeout(400)
            z = float(pg.evaluate("document.body.dataset.zoom||1"))
            out = f"{prefix}-{m['ma']}{'-fb' if fb else ''}.png"; pg.screenshot(path=out); pg.close()
            print(('CẢNH BÁO chữ nhỏ (rút gọn ghi_chu): ' if z < 0.8 else 'Đã lưu ') + out + f' (tỉ lệ chữ {z:.2f})')
    b.close()
tmp.unlink(missing_ok=True)
