#!/usr/bin/env python3
"""Bản tin "Nhịp đập thị trường – trước giờ mở cửa" (nhận diện Minh Trí).

Dùng: python3 render.py <du-lieu.json> <anh.png>

Khóa JSON:
  ngay_hien_thi: "Thứ Ba, 01/12/2026"   ban_thu: true/false (hiện nhãn BẢN THỬ)
  pulse: {chi_so, do_rong, thanh_khoan, khoi_ngoai, my}  -> điểm 0–2 mỗi yếu tố (tự cộng)
  pulse_tieu_de, pulse_dong: câu ngắn dưới nhãn
  vi_mo_vn / vi_mo_qt: {"moc": "27–30/11", "o": [{"t","so","mau"(up|dn|n),"mo"}] x3}
  doanh_nghiep: {"moc", "o": [{"nganh","ma","mo"}] x6}
  kich_ban: {"phien", "co_so":{"so","y","mo"}, "tich_cuc":{...}, "tieu_cuc":{...}}
  su_kien: ["dòng 1", ...]   (sự kiện trong ngày / tuần)
Cách tính Market Pulse (mỗi yếu tố 0–2, tổng /10):
  chi_so  (% VN-Index phiên trước): >+1% 2 · 0..+1% 1,5 · −0,5..0 1 · −1,5..−0,5 0,5 · < −1,5 0
  do_rong (HOSE): 2 × tăng/(tăng+giảm)
  thanh_khoan (KL khớp HOSE / TB20): ≥1,2 2 · 1–1,2 1,5 · 0,8–1 1 · 0,6–0,8 0,5 · <0,6 0
  khoi_ngoai (ròng HOSE, tỷ): >+500 2 · 0..500 1,5 · −500..0 1 · −1000..−500 0,5 · <−1000 0
  my (% S&P 500 phiên gần nhất): >+1% 2 · 0..+1% 1,5 · −1..0 0,75 · < −1% 0
  Nhãn: ≥7 TÍCH CỰC · 5–<7 TRUNG TÍNH · 3–<5 THẬN TRỌNG · <3 TIÊU CỰC
"""
import json, sys, subprocess, os, html

d = json.load(open(sys.argv[1], encoding='utf-8'))
out = os.path.abspath(sys.argv[2])
e = html.escape

p = d['pulse']
score = round(sum(p[k] for k in ('chi_so', 'do_rong', 'thanh_khoan', 'khoi_ngoai', 'my')), 1)
if score >= 7: nhan, mau = 'TÍCH CỰC', '#22C55E'
elif score >= 5: nhan, mau = 'TRUNG TÍNH', '#D4AE5E'
elif score >= 3: nhan, mau = 'THẬN TRỌNG', '#F59E0B'
else: nhan, mau = 'TIÊU CỰC', '#F87171'
sc = f"{score:.1f}".replace('.', ',')

def boxes3(sec):
    s = ''
    for o in sec['o']:
        s += f'<div class="bx"><div class="bt">{e(o["t"])}</div><div class="bs {o.get("mau","n")}">{e(o["so"])}</div><div class="bm">{o["mo"]}</div></div>'
    return s

def bars():
    names = [('chi_so', 'Chỉ số'), ('do_rong', 'Độ rộng'), ('thanh_khoan', 'Thanh khoản'), ('khoi_ngoai', 'Khối ngoại'), ('my', 'CK Mỹ')]
    s = ''
    for k, n in names:
        v = p[k]
        s += f'<div class="pb"><span>{n}</span><div class="pt"><i style="width:{v/2*100:.0f}%"></i></div></div>'
    return s

dn = ''.join(f'<div class="dq"><div class="dh">{e(o["nganh"])} <b>/ {e(o["ma"])}</b></div><div class="dm">{o["mo"]}</div></div>' for o in d['doanh_nghiep']['o'])
kb = d['kich_ban']
def kc(k, ten, cls):
    x = kb[k]
    return f'<div class="kc"><div class="kh {cls}">{ten}</div><div class="ks {cls}t">{e(x["so"])}</div><div class="ky">{e(x["y"])}</div><div class="km">{e(x["mo"])}</div></div>'
sk = ''.join(f'<li>{s}</li>' for s in d['su_kien'])
thu = '<span class="thu">BẢN THỬ</span>' if d.get('ban_thu') else ''

F = 'file:///usr/share/fonts/opentype/inter/Inter-'
page = f'''<!doctype html><html lang="vi"><head><meta charset="utf-8"><style>
@font-face{{font-family:I;src:url({F}Regular.otf);font-weight:400}}
@font-face{{font-family:I;src:url({F}SemiBold.otf);font-weight:600}}
@font-face{{font-family:I;src:url({F}Bold.otf);font-weight:700}}
@font-face{{font-family:I;src:url({F}ExtraBold.otf);font-weight:800}}
@font-face{{font-family:I;src:url({F}Black.otf);font-weight:900}}
:root{{--bk:#0A090B;--card:#18161A;--gold:#D4AE5E;--gold2:#F0D595;--ink:#F3EFE8;--mut:#A19AA3;--up:#22C55E;--dn:#F87171;--ln:#2a262c}}
*{{box-sizing:border-box;margin:0;padding:0}}
body{{width:1080px;background:var(--bk);color:var(--ink);font-family:I,sans-serif;padding:50px 50px 40px}}
.hd{{display:flex;justify-content:space-between;align-items:center;margin-bottom:26px}}
.logo{{display:flex;align-items:center;gap:18px}}.logo svg{{width:72px;height:72px}}
.lt b{{display:block;font-weight:800;font-size:38px;letter-spacing:-.5px;line-height:1}}
.lt span{{display:block;font-weight:600;font-size:15px;letter-spacing:5px;color:var(--gold);margin-top:6px}}
.date{{text-align:right;color:var(--mut);font-size:19px;font-weight:600}}.date b{{display:block;color:var(--ink);font-size:25px;font-weight:700}}
.thu{{display:inline-block;background:var(--gold);color:var(--bk);font-weight:800;font-size:15px;letter-spacing:2px;border-radius:6px;padding:3px 10px;margin-bottom:6px}}
h1{{font-weight:900;font-size:62px;letter-spacing:-1px;line-height:1}}h1 em{{font-style:normal;color:var(--gold2)}}
.sub{{color:var(--mut);font-size:22px;margin:10px 0 24px}}
.pulse{{display:flex;gap:30px;background:var(--card);border-radius:26px;padding:26px 30px;border-bottom:8px solid var(--gold);margin-bottom:24px;align-items:center}}
.pl{{min-width:230px;border-right:1px solid var(--ln);padding-right:26px}}
.pl .lb{{color:var(--gold);font-weight:700;font-size:18px;letter-spacing:3px}}
.pl .sc{{font-weight:900;font-size:78px;line-height:1.05;color:{mau}}}.pl .sc small{{font-size:36px;color:var(--mut);font-weight:700}}
.pl .nh{{font-weight:800;font-size:22px;letter-spacing:2px;color:{mau}}}
.pm{{flex:1}}.pm .t{{font-weight:800;font-size:27px;line-height:1.3;margin-bottom:8px}}.pm .m{{font-size:20px;color:var(--mut);line-height:1.45;margin-bottom:14px}}
.pb{{display:flex;align-items:center;gap:12px;font-size:16px;color:var(--mut);margin-bottom:6px}}.pb span{{width:110px}}
.pt{{flex:1;height:9px;background:#2a262c;border-radius:5px;overflow:hidden}}.pt i{{display:block;height:100%;background:{mau}}}
.sh{{display:flex;justify-content:space-between;align-items:center;background:linear-gradient(90deg,#2E271C,#18161A);border-left:8px solid var(--gold);border-radius:14px;padding:14px 22px;margin:4px 0 14px}}
.sh b{{font-weight:800;font-size:27px;letter-spacing:1px}}.sh span{{color:var(--gold2);font-weight:700;font-size:18px}}
.g3{{display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px;margin-bottom:22px}}
.bx{{background:var(--card);border:1px solid var(--ln);border-radius:18px;padding:18px 20px}}
.bt{{font-weight:700;font-size:20px;color:var(--gold)}}.bs{{font-weight:800;font-size:29px;margin:12px 0 8px;line-height:1.15}}
.bs.up{{color:var(--up)}}.bs.dn{{color:var(--dn)}}.bs.n{{color:var(--gold2)}}
.bm{{font-size:18px;line-height:1.45;color:#d9d3cc}}
.g2{{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:22px}}
.dq{{background:var(--card);border:1px solid var(--ln);border-radius:18px;padding:16px 20px}}
.dh{{font-weight:800;font-size:19px;letter-spacing:1px;color:var(--gold);margin-bottom:6px}}.dh b{{color:var(--ink)}}
.dm{{font-size:18px;line-height:1.45;color:#d9d3cc}}
.kc{{background:var(--card);border:1px solid var(--ln);border-radius:18px;padding:14px 18px 18px}}
.kh{{text-align:center;font-weight:800;font-size:21px;letter-spacing:2px;border-radius:10px;padding:8px 0;margin-bottom:12px;color:var(--bk)}}
.kh.cs{{background:var(--gold)}}.kh.tc{{background:var(--up)}}.kh.tq{{background:var(--dn)}}
.ks{{font-weight:800;font-size:26px;margin-bottom:6px}}.cst{{color:var(--gold2)}}.tct{{color:var(--up)}}.tqt{{color:var(--dn)}}
.ky{{font-weight:700;font-size:19px;margin-bottom:6px}}.km{{font-size:17px;color:var(--mut);line-height:1.4}}
.ev{{background:#2E271C;border-radius:18px;padding:18px 24px;margin-bottom:8px}}
.ev .lb{{color:var(--gold);font-weight:700;font-size:18px;letter-spacing:3px;margin-bottom:8px}}
.ev li{{list-style:none;font-size:19px;line-height:1.5;padding-left:22px;position:relative}}
.ev li:before{{content:"";position:absolute;left:0;top:11px;width:10px;height:10px;border-radius:3px;background:var(--gold)}}
.up{{color:var(--up);font-weight:700}}.dnn{{color:var(--dn);font-weight:700}}.n{{color:var(--gold2);font-weight:700}}
.ft{{display:flex;justify-content:space-between;align-items:center;background:var(--card);border-radius:18px;padding:18px 24px;margin-top:18px}}
.ft .l{{font-size:18px;color:var(--mut)}}.ft .l b{{display:block;color:var(--gold2);font-size:30px;font-weight:800;letter-spacing:1px}}
.ft .r{{font-weight:800;font-size:22px;text-align:right}}.ft .r span{{display:block;font-weight:600;font-size:16px;color:var(--mut);margin-top:4px}}
.dis{{font-size:15px;color:var(--mut);margin-top:12px;text-align:center}}
</style></head><body>
<div class="hd"><div class="logo"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#0A090B"/><circle cx="50" cy="50" r="40" fill="none" stroke="#D4AE5E" stroke-width="6"/><rect x="30" y="29" width="40" height="11" rx="2" fill="#F0D595"/><rect x="44.5" y="29" width="11" height="44" rx="2" fill="#F0D595"/></svg>
<div class="lt"><b>MINH TRÍ</b><span>CHỨNG KHOÁN</span></div></div>
<div class="date">{thu}<b>{e(d["ngay_hien_thi"])}</b>Trước giờ mở cửa</div></div>
<h1>NHỊP ĐẬP <em>THỊ TRƯỜNG</em></h1>
<div class="sub">{e(d.get("sub",""))}</div>
<div class="pulse"><div class="pl"><div class="lb">MARKET PULSE</div><div class="sc">{sc}<small>/10</small></div><div class="nh">{nhan}</div></div>
<div class="pm"><div class="t">{e(d["pulse_tieu_de"])}</div><div class="m">{e(d["pulse_dong"])}</div>{bars()}</div></div>
<div class="sh"><b>VĨ MÔ TRONG NƯỚC</b><span>{e(d["vi_mo_vn"]["moc"])}</span></div><div class="g3">{boxes3(d["vi_mo_vn"])}</div>
<div class="sh"><b>VĨ MÔ QUỐC TẾ</b><span>{e(d["vi_mo_qt"]["moc"])}</span></div><div class="g3">{boxes3(d["vi_mo_qt"])}</div>
<div class="sh"><b>DOANH NGHIỆP / NHÓM NGÀNH ĐÁNG CHÚ Ý</b><span>{e(d["doanh_nghiep"]["moc"])}</span></div><div class="g2">{dn}</div>
<div class="sh"><b>KỊCH BẢN GIAO DỊCH</b><span>{e(kb["phien"])}</span></div>
<div class="g3">{kc("co_so","CƠ SỞ","cs")}{kc("tich_cuc","TÍCH CỰC","tc")}{kc("tieu_cuc","TIÊU CỰC","tq")}</div>
<div class="ev"><div class="lb">SỰ KIỆN ĐÁNG CHÚ Ý</div><ul>{sk}</ul></div>
<div class="ft"><div class="l">Liên hệ Minh Trí<b>0833 703 936</b></div><div class="r">Minh Trí Chứng Khoán<span>Bản tin trước giờ mở cửa · ngày giao dịch</span></div></div>
<div class="dis">Thông tin chỉ mang tính tham khảo, không phải khuyến nghị mua/bán. Nhà đầu tư tự chịu trách nhiệm với quyết định của mình.</div>
</body></html>'''
hp = out[:-4] + '.html'
open(hp, 'w', encoding='utf-8').write(page)
shot = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'shot.js')
subprocess.run(['node', shot, hp, out], check=True)
print(out, 'pulse', sc, nhan)
