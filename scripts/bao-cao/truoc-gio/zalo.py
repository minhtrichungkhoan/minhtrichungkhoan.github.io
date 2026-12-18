#!/usr/bin/env python3
"""Bản tin "Nhịp đập thị trường – trước giờ mở cửa", bản Zalo tông sáng (rộng 1080, xuất x2).
Dùng chung JSON với render.py:  python3 zalo.py <json> <png tuyệt đối>
Cùng nhận diện với bao-cao/mau/zalo.py (navy + vàng, thẻ trắng).
Bản v2 (10/12/2026, người dùng: "giảm bớt chữ, thêm nhiều thông tin nổi bật; bỏ kết quả VN-Index phiên trước
và doanh nghiệp nổi bật; để vĩ mô thế giới, giá dầu, giá vàng"). Bản cũ: zalo-v1.py.
Khóa JSON v2:
  ngay_hien_thi, pulse{...} (điểm như render.py), pulse_tieu_de (1 câu, ≤ 12 từ)
  diem_nhan: [{"tag":"ACV","txt":"… <b>số</b> …"}] khoảng 15 dòng, mỗi dòng ≤ 16 từ, lấy từ tin nổi bật đã đăng (tin-noi-bat.txt);
             KHÔNG lặp giá vàng/dầu, Fed, CK Mỹ (đã có ô riêng), không kết quả VN-Index phiên trước
  the_gioi:  [{"t","so","mau"(up|dn|n),"mo"}] x3  (CK Mỹ, Fed/lãi suất, lợi suất 10 năm/DXY) – "mo" ≤ 8 từ
  hang_hoa:  [{"t","so","mau","mo"}] x4  (Brent, WTI, vàng thế giới, vàng SJC) – "mo" ≤ 8 từ
  kich_ban, su_kien (≤ 2 dòng) như cũ."""
import json, sys, subprocess, os, html, math
d = json.load(open(sys.argv[1], encoding='utf-8')); out = os.path.abspath(sys.argv[2]); e = html.escape
p = d['pulse']
score = round(sum(p[k] for k in ('chi_so','do_rong','thanh_khoan','khoi_ngoai','my')), 1)
if score >= 7: nhan, col = 'TÍCH CỰC', '#0F9D58'
elif score >= 5: nhan, col = 'TRUNG TÍNH', '#F5B82E'
elif score >= 3: nhan, col = 'THẬN TRỌNG', '#F08A24'
else: nhan, col = 'TIÊU CỰC', '#E5373B'
sc = f"{score:.1f}".replace('.', ',')
# gauge nửa vòng
R, cx, cy = 120, 150, 150
def pt(f): a = math.pi*(1-f); return cx+R*math.cos(a), cy-R*math.sin(a)
segs = ''
for a,b,c in [(0,.3,'#E5373B'),(.3,.5,'#F08A24'),(.5,.7,'#F5B82E'),(.7,1,'#0F9D58')]:
    x1,y1 = pt(a+.008); x2,y2 = pt(b-.008)
    segs += f'<path d="M{x1:.1f},{y1:.1f} A{R},{R} 0 0 1 {x2:.1f},{y2:.1f}" stroke="{c}" stroke-width="22" fill="none" stroke-linecap="round" opacity=".95"/>'
nx, ny = pt(score/10)
gauge = f'''<svg viewBox="0 0 300 175" class="gauge">{segs}
<line x1="{cx}" y1="{cy}" x2="{nx:.1f}" y2="{ny:.1f}" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
<circle cx="{cx}" cy="{cy}" r="13" fill="#FFD873" stroke="#06123A" stroke-width="4"/></svg>'''
names = [('chi_so','Chỉ số'),('do_rong','Độ rộng'),('thanh_khoan','Thanh khoản'),('khoi_ngoai','Khối ngoại'),('my','CK Mỹ')]
bars = ''.join(f'<div class="pb"><span>{n}</span><div class="pt"><i style="width:{p[k]/2*100:.0f}%"></i></div></div>' for k,n in names)
def card3(o):
    m = o.get('mau','n'); m = {'dn':'dn','up':'up'}.get(m,'nn')
    return f'<div class="mc"><div class="mt">{e(o["t"])}</div><div class="ms {m}">{e(o["so"])}</div><div class="mm">{o["mo"].replace("dnn","dn")}</div></div>'
hl = ''.join(f'<li><em>{e(o["tag"])}</em><span>{o["txt"]}</span></li>' for o in d['diem_nhan'])
def card(o):
    m = {'dn':'dn','up':'up'}.get(o.get('mau','n'),'nn')
    return f'<div class="mc"><div class="mt">{e(o["t"])}</div><div class="ms {m}">{e(o["so"])}</div><div class="mm">{o["mo"]}</div></div>'
_unused = ''.join(f'<div class="dq"><div class="dh">{e(o["nganh"])}<b>{e(o["ma"])}</b></div><div class="dm">{o["mo"].replace("dnn","dn")}</div></div>' for o in [])
kb = d['kich_ban']
def kc(k, ten, c):
    x = kb[k]; return f'<div class="kc {c}"><div class="kh">{ten}</div><div class="ks">{e(x["so"])}</div><div class="ky">{e(x["y"])}</div></div>'
sk = ''.join(f'<li>{s}</li>' for s in d['su_kien'])
thu, ngay = d['ngay_hien_thi'].split(', ')
def H(n, t, moc=''): return f'<div class="h"><i>{n}</i>{t}<span>{e(moc)}</span></div>'
F = '/usr/share/fonts/opentype/inter/Inter-'
css = "".join(f"@font-face{{font-family:I;src:url(file://{F}{n}.otf);font-weight:{w}}}" for n,w in [('Regular',400),('Medium',500),('SemiBold',600),('Bold',700),('ExtraBold',800),('Black',900)])
css += f"@font-face{{font-family:I;font-style:italic;src:url(file://{F}BlackItalic.otf);font-weight:900}}"
css += """
:root{--nv:#0A1F5C;--nv2:#06123A;--bl:#1E4FD8;--gold:#F5B82E;--gold2:#FFD873;--ink:#0E1630;--mut:#5B6683;--up:#0F9D58;--dn:#E5373B;--soft:#EEF3FF}
*{box-sizing:border-box;margin:0;padding:0}
body{width:1080px;font-family:I,sans-serif;color:var(--ink);background:#E3EAFB}
.hero{position:relative;padding:32px 40px 26px;color:#fff;background:linear-gradient(180deg,#0A1F5C,#0D2A78);overflow:hidden}
.hero:before{content:"";position:absolute;inset:0;background:radial-gradient(520px 300px at 82% 45%,rgba(245,184,46,.25),transparent 70%),radial-gradient(500px 300px at 5% 0%,rgba(30,79,216,.6),transparent 70%)}
.hero>*{position:relative}
.top{display:flex;justify-content:space-between;align-items:center}
.logo{display:flex;align-items:center;gap:12px}.logo svg{width:58px;height:58px}
.lt b{display:block;font-weight:900;font-size:30px;line-height:1}.lt span{display:block;font-weight:700;font-size:12px;letter-spacing:4px;color:var(--gold);margin-top:5px}
.pill{display:flex;align-items:center;gap:10px;background:linear-gradient(90deg,#F5B82E,#FFD873);color:var(--nv2);font-weight:900;font-size:24px;border-radius:40px;padding:10px 22px;box-shadow:0 6px 20px rgba(245,184,46,.35)}
.pill small{font-size:14px;font-weight:800;letter-spacing:2px;background:var(--nv2);color:var(--gold2);border-radius:20px;padding:4px 10px}
.row{display:flex;justify-content:space-between;align-items:flex-start;margin-top:18px}
.ttl span{display:block;line-height:1}
.ttl .t1{font-weight:900;font-size:40px;letter-spacing:2px}
.ttl .t2{font-weight:900;font-style:italic;font-size:84px;letter-spacing:-1px;padding:4px 0;background:linear-gradient(90deg,#FFD873,#F5B82E);-webkit-background-clip:text;color:transparent}
.ttl .t3{font-weight:900;font-style:italic;font-size:40px}
.ttl .t4{margin-top:14px;font-size:20px;font-weight:600;color:#C9D6FF}
.pul{width:350px;text-align:center;background:rgba(255,255,255,.08);border:1px solid rgba(255,216,115,.45);border-radius:22px;padding:14px 18px 12px}
.pul .lb{font-weight:800;font-size:16px;letter-spacing:4px;color:var(--gold2)}
.gauge{width:260px;display:block;margin:4px auto -8px}
.pul .sc{font-weight:900;font-size:58px;line-height:1}.pul .sc small{font-size:26px;color:#C9D6FF}
.pul .nh{display:inline-block;margin-top:6px;font-weight:900;font-size:20px;letter-spacing:2px;border-radius:20px;padding:5px 16px;color:#fff}
.sum{margin-top:18px;display:flex;gap:22px;align-items:center;background:rgba(255,255,255,.08);border:1px solid rgba(255,216,115,.45);border-radius:20px;padding:16px 22px}
.sum .t{font-weight:900;font-size:25px;color:#FFE7A8;line-height:1.25;flex:1.1}
.bars{flex:1}
.pb{display:flex;align-items:center;gap:10px;font-size:15px;color:#C9D6FF;margin:3px 0}.pb span{width:96px}
.pt{flex:1;height:9px;background:rgba(255,255,255,.15);border-radius:5px;overflow:hidden}.pt i{display:block;height:100%;background:linear-gradient(90deg,#F5B82E,#FFD873)}
main{padding:16px 28px 18px;display:flex;flex-direction:column;gap:14px}
.c{background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 6px 18px rgba(10,31,92,.14)}
.h{display:flex;align-items:center;gap:10px;background:linear-gradient(90deg,#0A1F5C,#1E4FD8);color:#fff;font-weight:900;font-size:21px;letter-spacing:.5px;padding:11px 16px}
.h i{font-style:normal;width:30px;height:30px;border-radius:50%;background:var(--gold);color:var(--nv2);display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:900;flex:none}
.h span{margin-left:auto;font-size:16px;color:var(--gold2);font-weight:800}
.g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;padding:12px}
.mc{background:var(--soft);border-radius:14px;padding:12px 14px}
.mt{font-size:16px;font-weight:800;color:var(--mut)}
.ms{font-size:25px;font-weight:900;margin:6px 0;line-height:1.15}
.mm{font-size:16.5px;line-height:1.42;color:#2A3350}
.up{color:var(--up);font-weight:800}.dn{color:var(--dn);font-weight:800}.nn{color:#1E4FD8}
.g2{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:12px}
.dq{border-left:5px solid var(--gold);background:#FFFBEF;border-radius:10px;padding:9px 12px}
.dh{font-size:15px;font-weight:800;letter-spacing:1px;color:#B7791F}.dh b{color:var(--nv);margin-left:8px;font-size:17px}
.dm{font-size:16.5px;line-height:1.4;margin-top:3px}
.kc{border-radius:14px;padding:12px 14px;text-align:center}
.kc .kh{display:inline-block;font-weight:900;font-size:17px;letter-spacing:2px;color:#fff;border-radius:20px;padding:4px 16px}
.kc .ks{font-weight:900;font-size:26px;margin:8px 0 2px}.kc .ky{font-size:17px;font-weight:600;color:#2A3350}
.kc.cs{background:#FFF5DB}.kc.cs .kh{background:#D99A12}.kc.cs .ks{color:#9A6A00}
.kc.tc{background:#E6F6EE}.kc.tc .kh{background:var(--up)}.kc.tc .ks{color:var(--up)}
.kc.tq{background:#FDECEC}.kc.tq .kh{background:var(--dn)}.kc.tq .ks{color:var(--dn)}
.ev{background:linear-gradient(135deg,#F5B82E,#FFD873);box-shadow:0 8px 22px rgba(245,184,46,.45)}
.ev .h{background:transparent;color:var(--nv2)}.ev .h i{background:var(--nv2);color:var(--gold2)}
.ev ul{padding:0 22px 14px}.ev li{list-style:none;font-size:18px;line-height:1.45;font-weight:600;color:var(--nv2);padding-left:20px;position:relative;margin-bottom:4px}
.ev li:before{content:"";position:absolute;left:0;top:9px;width:9px;height:9px;border-radius:50%;background:var(--nv2)}
.hl{padding:10px 18px 12px}
.hl li{list-style:none;display:flex;align-items:flex-start;gap:14px;padding:10px 4px;border-bottom:1px dashed #D5DDF2;font-size:20px;line-height:1.38;font-weight:500}
.hl li:last-child{border-bottom:0}
.hl em{font-style:normal;flex:none;width:150px;text-align:center;font-weight:900;font-size:14px;letter-spacing:1px;color:var(--nv2);background:var(--gold2);border-radius:8px;padding:6px 4px;margin-top:1px}
.hl b{font-weight:900;color:var(--nv)}
.g4{display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:10px;padding:12px}
.g3 .mc,.g4 .mc{text-align:center}
.g4 .ms{font-size:24px}
.sum .t{text-align:left}
.ft{height:62px;background:linear-gradient(90deg,#06123A,#0A1F5C);border-top:4px solid var(--gold);display:flex;justify-content:space-between;align-items:center;padding:0 34px;font-size:18px;color:#C9D6FF}
.ft b{color:var(--gold2);font-size:24px;font-weight:900}

/* v2.1 gọn (10/12) */
.hero{padding:20px 32px 16px}
.logo svg{width:46px;height:46px}.lt b{font-size:24px}.lt span{font-size:10px}
.pill{font-size:20px;padding:7px 16px}.pill small{font-size:12px}
.row{margin-top:8px;align-items:center}
.ttl .t1{font-size:26px}.ttl .t2{font-size:58px;padding:2px 0}.ttl .t3{font-size:26px}.ttl .t4{margin-top:6px;font-size:16px}
.pul{width:300px;display:flex;align-items:center;gap:6px;padding:8px 12px;text-align:center}
.pul .lb{font-size:12px;letter-spacing:3px}
.gauge{width:150px;margin:0}
.pul .sc{font-size:40px}.pul .sc small{font-size:18px}
.pul .nh{font-size:14px;padding:3px 10px;margin-top:4px}
.sum{margin-top:10px;padding:8px 16px}.sum .t{font-size:20px}
main{padding:12px 22px 14px;gap:10px}
.h{font-size:18px;padding:8px 14px}.h i{width:26px;height:26px;font-size:15px}.h span{font-size:14px}
.g3,.g4{gap:8px;padding:8px}
.mc{padding:7px 10px;border-radius:10px}
.mt{font-size:13px}.ms{font-size:20px;margin:2px 0}.g4 .ms{font-size:19px}.mm{font-size:13.5px;line-height:1.3}
.hl{padding:4px 14px 6px}
.hl li{gap:10px;padding:5px 2px;font-size:16.5px;line-height:1.32}
.hl em{width:104px;font-size:12px;padding:4px 3px}
.kc{padding:7px 10px}.kc .kh{font-size:13px;padding:2px 12px}.kc .ks{font-size:21px;margin:4px 0 0}.kc .ky{font-size:14px}
.ev .h{padding:8px 14px 4px}.ev ul{padding:0 18px 10px}.ev li{font-size:15.5px;margin-bottom:2px}
.ft{height:50px;font-size:15px}.ft b{font-size:20px}
"""
logo = '<svg viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#06123A" stroke="#F5B82E" stroke-width="14"/><circle cx="256" cy="256" r="168" fill="#F5B82E"/><rect x="150" y="164" width="212" height="56" rx="14" fill="#06123A"/><rect x="228" y="164" width="56" height="196" rx="14" fill="#06123A"/></svg>'
body = f'''<div class="hero">
<div class="top"><div class="logo">{logo}<div class="lt"><b>MINH TRÍ</b><span>CHỨNG KHOÁN</span></div></div><div class="pill"><small>TRƯỚC GIỜ MỞ CỬA</small>{e(thu)}, {e(ngay)}</div></div>
<div class="row"><div class="ttl"><span class="t1">NHỊP ĐẬP</span><span class="t2">THỊ TRƯỜNG</span><span class="t3">CHỨNG KHOÁN</span><span class="t4">Những điều cần biết trước phiên giao dịch</span></div>
<div class="pul">{gauge}<div style="flex:1"><div class="lb">MARKET PULSE</div><div class="sc">{sc}<small>/10</small></div><div class="nh" style="background:{col}">{nhan}</div></div></div></div>
<div class="sum"><div class="t">{e(d["pulse_tieu_de"])}</div></div>
</div>
<main>
<div class="c">{H(1,'ĐIỂM NHẤN TRƯỚC GIỜ MỞ CỬA')}<ul class="hl">{hl}</ul></div>
<div class="c">{H(2,'VĨ MÔ THẾ GIỚI')}<div class="g3">{''.join(card(o) for o in d['the_gioi'])}</div></div>
<div class="c">{H(3,'GIÁ DẦU & GIÁ VÀNG')}<div class="g4">{''.join(card(o) for o in d['hang_hoa'])}</div></div>
<div class="c">{H(4,'KỊCH BẢN GIAO DỊCH',kb['phien'])}<div class="g3">{kc('co_so','CƠ SỞ','cs')}{kc('tich_cuc','TÍCH CỰC','tc')}{kc('tieu_cuc','TIÊU CỰC','tq')}</div></div>
<div class="c ev">{H(5,'LỊCH SỰ KIỆN')}<ul>{sk}</ul></div>
</main>
<div class="ft"><span>Minh Trí Chứng Khoán · <b>0833 703 936</b></span><span>Thông tin tham khảo, không phải khuyến nghị đầu tư</span></div>'''
hp = out[:-4]+'.html'
open(hp,'w',encoding='utf-8').write(f'<!doctype html><html lang="vi"><head><meta charset="utf-8"><style>{css}</style></head><body>{body}</body></html>')
subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','shot.js'), hp, out], check=True)
print(out, 'pulse', sc, nhan)
