#!/usr/bin/env python3
"""Ảnh bản tin Zalo 1 trang (1080x1620, xuất 2160x3240), tông xanh navy - vàng.
Dùng: python3 zalo.py du-lieu.json out.png
Markup: ++xanh++  --đỏ--  **đậm**.  Khóa "chart" (tùy chọn): {"ref":tham chiếu,"pts":[[ "HH:MM", giá ],...]} số liệu thật trong phiên."""
import json, re, sys, subprocess, os, html
d = json.load(open(sys.argv[1])); out = os.path.abspath(sys.argv[2])
def m(s):
    s = html.escape(s)
    s = re.sub(r'\+\+(.+?)\+\+', r'<span class="up">\1</span>', s)
    s = re.sub(r'--(.+?)--', r'<span class="dn">\1</span>', s)
    s = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', s)
    return s
def cls(v): v=v.strip(); return 'up' if v.startswith('+') else ('dn' if v[:1] in '-−' else 'eq')
def arr(v): return {'up':'▲','dn':'▼','eq':'■'}[cls(v)]
F='/usr/share/fonts/opentype/inter/Inter-'
css="".join(f"@font-face{{font-family:I;src:url(file://{F}{n}.otf);font-weight:{w}}}" for n,w in [('Regular',400),('Medium',500),('SemiBold',600),('Bold',700),('ExtraBold',800),('Black',900)])
css+="""
@font-face{font-family:I;font-style:italic;src:url(file:///usr/share/fonts/opentype/inter/Inter-BlackItalic.otf);font-weight:900}
:root{--nv:#0A1F5C;--nv2:#06123A;--bl:#1E4FD8;--gold:#F5B82E;--gold2:#FFD873;--ink:#0E1630;--mut:#5B6683;--up:#0F9D58;--dn:#E5373B;--card:#FFFFFF;--soft:#EEF3FF}
*{box-sizing:border-box;margin:0;padding:0}
body{width:1080px;height:1620px;overflow:hidden;font-family:I,sans-serif;color:var(--ink);background:linear-gradient(180deg,#0A1F5C 0,#0D2A78 452px,#E9EFFC 452px,#DCE5FA 100%);position:relative}
.hero{position:relative;height:452px;padding:34px 40px 0;color:#fff;overflow:hidden}
.hero:before{content:"";position:absolute;inset:0;background:radial-gradient(600px 300px at 85% 30%,rgba(245,184,46,.28),transparent 70%),radial-gradient(500px 300px at 10% 0%,rgba(30,79,216,.6),transparent 70%)}
.hero>*{position:relative}
.top{display:flex;justify-content:space-between;align-items:center}
.logo{display:flex;align-items:center;gap:12px}.logo svg{width:58px;height:58px}
.lt b{display:block;font-weight:900;font-size:30px;line-height:1;color:#fff}.lt span{display:block;font-weight:700;font-size:12px;letter-spacing:4px;color:var(--gold);margin-top:5px}
.pill{display:flex;align-items:center;gap:10px;background:linear-gradient(90deg,#F5B82E,#FFD873);color:var(--nv2);font-weight:900;font-size:24px;border-radius:40px;padding:10px 22px;box-shadow:0 6px 20px rgba(245,184,46,.35)}
.pill small{font-size:14px;font-weight:800;letter-spacing:2px;background:var(--nv2);color:var(--gold2);border-radius:20px;padding:4px 10px}
.ttl{margin-top:22px;line-height:1}.ttl span{display:block}
.ttl .t1{font-weight:900;font-size:42px;letter-spacing:2px}
.ttl .t2{font-weight:900;font-style:italic;font-size:78px;padding:4px 0;letter-spacing:-1px;background:linear-gradient(90deg,#FFD873,#F5B82E);-webkit-background-clip:text;color:transparent;display:block}
.ttl .t3{font-weight:900;font-style:italic;font-size:50px}
.chart{position:absolute;right:40px;top:120px;width:440px;height:210px}
.big{position:absolute;left:40px;right:40px;top:342px;height:96px;gap:18px;display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,.08);border:1px solid rgba(255,216,115,.45);border-radius:20px;padding:0 26px;backdrop-filter:blur(4px)}
.big .l{font-size:20px;font-weight:800;color:#C9D6FF;letter-spacing:2px;white-space:nowrap}.big .v{white-space:nowrap;font-size:54px;font-weight:900;color:#fff;letter-spacing:-1px}
.big .ch{white-space:nowrap;font-size:28px;font-weight:900;border-radius:14px;padding:6px 16px;color:#fff}
.big .ch.up{background:var(--up)}.big .ch.dn{background:var(--dn)}.big .ch.eq{background:#8a7a3a}
.big .s{flex:1;font-size:20px;color:#FFE7A8;font-weight:600;text-align:right;line-height:1.25}
main{padding:14px 30px 14px;display:flex;flex-direction:column;gap:12px;height:1106px;min-height:0}
.g{display:grid;gap:14px;flex:1 1 auto}
.c{background:var(--card);border-radius:18px;overflow:hidden;box-shadow:0 6px 18px rgba(10,31,92,.14);display:flex;flex-direction:column}
.h{display:flex;align-items:center;gap:10px;background:linear-gradient(90deg,#0A1F5C,#1E4FD8);color:#fff;font-weight:900;font-size:20px;letter-spacing:.5px;padding:11px 16px}
.h i{font-style:normal;width:30px;height:30px;border-radius:50%;background:var(--gold);color:var(--nv2);display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:900;flex:none}
.b{padding:10px 18px 12px;flex:1}
.r{display:flex;justify-content:space-between;align-items:baseline;font-size:22px;padding:7px 0;border-bottom:1px dashed #D5DCEE}
.r:last-child{border-bottom:0}.r>span:first-child{color:var(--mut);font-weight:600;white-space:nowrap;margin-right:12px}.r>span:last-child{text-align:right;font-weight:700}
.up{color:var(--up);font-weight:800}.dn{color:var(--dn);font-weight:800}.eq{color:#B7791F;font-weight:800}
.col3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px}
.col3>div{border-radius:12px;padding:10px 12px;background:var(--soft)}
.col3 h4{font-size:18px;font-weight:900;margin-bottom:6px}.col3 p{font-size:22px;line-height:1.4;font-weight:700}
.col3 .k1{background:#E6F6EE}.col3 .k2{background:#FDECEC}.col3 .k3{background:#FFF5DB}
.p{font-size:21.5px;line-height:1.5}
.hi{background:linear-gradient(160deg,#1E4FD8,#0A1F5C);color:#fff}.hi .h{background:transparent;color:var(--gold2);padding-bottom:4px}.hi .p{font-size:23px;font-weight:600}.hi b{color:var(--gold2)}
.trend{margin-top:10px;display:inline-flex;align-items:center;gap:10px;background:#FFF5DB;border-radius:12px;padding:8px 14px;font-weight:800;font-size:20px}
.trend span{font-size:26px;font-weight:900}
.msg{background:linear-gradient(135deg,#F5B82E,#FFD873);box-shadow:0 8px 22px rgba(245,184,46,.45)}
.msg .h{background:transparent;color:var(--nv2);font-size:22px;padding-bottom:2px}.msg .h i{background:var(--nv2);color:var(--gold2)}
.msg .p{font-weight:900;font-style:italic;font-size:25px;line-height:1.38;color:var(--nv2)}
.ft{position:absolute;left:0;right:0;bottom:0;height:62px;background:linear-gradient(90deg,#06123A,#0A1F5C);border-top:4px solid var(--gold);display:flex;justify-content:space-between;align-items:center;padding:0 34px;font-size:18px;color:#C9D6FF}
.ft b{color:var(--gold2);font-size:24px;font-weight:900}
"""
L=d
logo='<svg viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#06123A" stroke="#F5B82E" stroke-width="14"/><circle cx="256" cy="256" r="168" fill="#F5B82E"/><rect x="150" y="164" width="212" height="56" rx="14" fill="#06123A"/><rect x="228" y="164" width="56" height="196" rx="14" fill="#06123A"/></svg>'
chart=''
if L.get('chart'):
    pts=L['chart']['pts']; ref=L['chart']['ref']
    vals=[p[1] for p in pts]+[ref]; lo,hi=min(vals),max(vals); pad=(hi-lo)*.12 or 1; lo-=pad; hi+=pad
    W,H=470,200; n=len(pts)
    xy=[(i*(W-16)/(n-1)+4,(hi-v)/(hi-lo)*H) for i,(t,v) in enumerate(pts)]
    line=" ".join(f"{x:.1f},{y:.1f}" for x,y in xy)
    up=pts[-1][1]>=ref; col='#3BE38B' if up else '#FF6B6E'
    ry=(hi-ref)/(hi-lo)*H; lx,ly=xy[-1]
    chart=f'''<svg class="chart" viewBox="0 0 {W} {H}"><defs><linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{col}" stop-opacity=".45"/><stop offset="1" stop-color="{col}" stop-opacity="0"/></linearGradient><filter id="gl"><feGaussianBlur stdDeviation="4"/></filter></defs>
<line x1="0" y1="{ry:.1f}" x2="{W}" y2="{ry:.1f}" stroke="#FFD873" stroke-dasharray="6 6" stroke-opacity=".7"/>
<text x="{W-4}" y="{ry-8:.1f}" fill="#FFD873" font-size="15" text-anchor="end" font-family="I" font-weight="700">Tham chiếu {L['chart']['ref_txt']}</text>
<polygon points="{xy[0][0]:.1f},{H} {line} {lx:.1f},{H}" fill="url(#fl)"/>
<polyline points="{line}" fill="none" stroke="{col}" stroke-width="8" stroke-opacity=".5" filter="url(#gl)"/>
<polyline points="{line}" fill="none" stroke="{col}" stroke-width="4" stroke-linejoin="round"/>
<circle cx="{lx:.1f}" cy="{ly:.1f}" r="8" fill="#fff" stroke="{col}" stroke-width="4"/>
<text x="4" y="{H-6}" fill="#C9D6FF" font-size="14" font-family="I">{pts[0][0]}</text><text x="{W-4}" y="{H-6}" fill="#C9D6FF" font-size="14" text-anchor="end" font-family="I">{pts[-1][0]}</text></svg>'''
vn=L['chi_so'][0]
ind="".join(f'<div class="r"><span>{n}</span><span style="white-space:nowrap">{v} <span class="{cls(c)}">{arr(c)} {c}</span></span></div>' for n,v,c in L['chi_so'][1:])
ind+=f'<div class="r"><span>Khớp lệnh HOSE</span><span>{m(L["thanh_khoan"])}</span></div><div class="r"><span>Độ rộng HOSE</span><span>{m(L["do_rong"])}</span></div>'
def rows(a): return "".join(f'<div class="r"><span>{k}</span><span>{m(v)}</span></div>' for k,v in a)
cp=L['co_phieu']
col3="".join(f'<div class="k{i+1}"><h4 class="{c}">{h}</h4><p>{m(p)}</p></div>' for i,((h,p),c) in enumerate(zip(cp,['up','dn','eq'])))
trend=L.get('xu_huong')
trend_html=f'<div class="trend">Xu hướng phiên: <span class="{cls(trend[1])}">{trend[0]}</span></div>' if trend else ''
nen=L.get('mau_nen') or []
nen_html=''
if nen:
    nr="".join(f'<div class="nr"><b>{html.escape(a)}</b><span>{m(b)}</span></div>' for a,b in nen[:7])
    nen_html=f'<div class="nen"><div class="c"><div class="h"><i>7</i>MẪU NẾN ĐÁNG CHÚ Ý</div><div class="b">{nr}<div class="nn">Cần phiên sau xác nhận; không phải khuyến nghị mua bán.</div></div></div></div>'
    css=css.replace('height:1620px',f'height:{1620+96+58*len(nen[:7])}px')
css+=""".nen{padding:4px 30px 76px}.nr{display:flex;gap:16px;align-items:baseline;font-size:21px;line-height:1.4;padding:7px 0;border-bottom:1px dashed #D5DCEE}.nr b{flex:none;min-width:70px;font-size:23px;font-weight:900;color:var(--nv)}.nn{font-size:17px;color:var(--mut);font-style:italic;padding-top:6px}"""
def H(n,t): return f'<div class="h"><i>{n}</i>{t}</div>'
body=f'''<div class="hero">
<div class="top"><div class="logo">{logo}<div class="lt"><b>MINH TRÍ</b><span>CHỨNG KHOÁN</span></div></div><div class="pill"><small>{L['loai']}</small>{L['thu']}, {L['ngay']}</div></div>
<div class="ttl"><span class="t1">BẢN TIN</span><span class="t2">THỊ TRƯỜNG</span><span class="t3">CHỨNG KHOÁN</span></div>
{chart}
<div class="big"><span class="l">VN-INDEX</span><span class="v">{vn[1]}</span><span class="ch {cls(vn[2])}">{arr(vn[2])} {vn[2]}</span><span class="s">{m(L['tieu_de'])}</span></div>
</div>
<main>
<div class="g" style="grid-template-columns:1fr 1fr">
 <div class="c">{H(1,'DIỄN BIẾN THỊ TRƯỜNG')}<div class="b">{ind}</div></div>
 <div class="c">{H(2,'DÒNG TIỀN & GIAO DỊCH')}<div class="b">{rows(L['dong_tien'])}</div></div>
</div>
<div class="g" style="grid-template-columns:1.85fr 1fr">
 <div class="c">{H(3,'CỔ PHIẾU ĐÁNG CHÚ Ý')}<div class="b"><div class="col3">{col3}</div></div></div>
 <div class="c hi"><div class="h"><i>★</i>DIỄN BIẾN NỔI BẬT</div><div class="b"><div class="p">{m(L['noi_bat'])}</div></div></div>
</div>
<div class="g" style="grid-template-columns:1.1fr 1fr">
 <div class="c">{H(4,'NHẬN ĐỊNH THỊ TRƯỜNG')}<div class="b"><div class="p">{m(L['nhan_dinh'])}</div>{trend_html}</div></div>
 <div class="c">{H(5,'VÙNG ĐIỂM CẦN THEO DÕI')}<div class="b">{rows(L['theo_doi'])}</div></div>
</div>
<div class="g" style="grid-template-columns:1fr 1fr">
 <div class="c">{H(6,'LỊCH SỰ KIỆN')}<div class="b">{rows(L['su_kien'])}</div></div>
 <div class="c msg"><div class="h"><i>!</i>THÔNG ĐIỆP TRONG NGÀY</div><div class="b"><div class="p">{m(L['thong_diep'])}</div></div></div>
</div>
</main>
{nen_html}
<div class="ft"><span>Minh Trí Chứng Khoán · <b>0833 703 936</b></span><span>Thông tin tham khảo, không phải khuyến nghị đầu tư</span></div>'''
h=f'<!doctype html><html lang="vi"><head><meta charset="utf-8"><style>{css}</style></head><body>{body}</body></html>'
hp=out[:-4]+'.html'; open(hp,'w').write(h)
subprocess.run(['node',os.path.join(os.path.dirname(os.path.abspath(__file__)),'shot.js'),hp,out],check=True)
print('Đã lưu',out)
