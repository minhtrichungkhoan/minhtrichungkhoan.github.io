#!/usr/bin/env python3
"""Đưa CSS về thang trong assets/tokens.css: cỡ chữ, bo góc, khe, khoảng đệm, bóng, màu, điểm ngắt.
   python3 scripts/thiet-ke/chuan_hoa.py <tệp> [...]    Chạy lại nhiều lần vẫn cho cùng kết quả.
   Tệp .html chỉ đổi trong <style>, thuộc tính style="" và chuỗi mẫu của <script>; không đụng số liệu.
   SO=1 : giữ số px thay vì var() (dùng cho tệp JS chạy cả ở trang không nạp tokens.css, ví dụ assets/menu.js)."""
import re,sys,os
SO=os.environ.get('SO')
def thang(v,L): # về mức gần nhất, bằng nhau thì lên mức trên
    return min(L,key=lambda x:(abs(x-v),-x))
FS=[12,14,16,18,20,24,28,32,40,48]; SP=[2,4,8,12,16,24,32,40,48,64]; BR=[4,8,12,16,24]
fs=lambda v:12 if v<13 else 40 if v>=36 and v<44 else thang(v,FS)
out=lambda p,n:f'{n}px' if SO else f'var(--{p}-{n})'
def cochu(m):
    v=float(m[2]); return m[0] if v<9 or v>50 else m[1]+out('fs',fs(v))
def bo(m):
    def f(x):
        v=float(x[1]); return x[0] if v<=3 else ('999px' if SO else 'var(--r-tron)') if v>=60 else out('r',thang(v,BR))
    return m[1]+re.sub(r'(?<![\w.-])(\d+(?:\.\d+)?)px',f,m[2])
def khe(tu):
    def k(m):
        def f(x):
            v=float(x[1]); return x[0] if v<tu or v>70 else out('s',thang(v,SP))
        return m[1]+re.sub(r'(?<![\w.-])(\d+(?:\.\d+)?)px',f,m[2])
    return k
def ngat(m):
    k,v=m[1],int(m[2])
    if v<=430 or v==960 or v>1150:  # 960: riêng thanh menu
        return m[0]
    t=600 if v<=801 else 840 if v<=901 else 1056
    return f'({k}-width:{t+1 if k=="min" else t}px)'
def bong(m):
    v=m[2]
    if 'inset' in v or 'var(--bong' in v or not re.match(r'\s*0 [1-9]',v) or 'rgba(15,23,42' not in v: return m[0]
    b=max(float(x) for x in re.findall(r'0 \d+px (\d+)px',v) or [0]); g=[x.strip() for x in re.split(r',(?![^(]*\))',v) if x.strip().startswith('0 0 0 ')]
    if SO: return m[0]
    return m[1]+f'var(--bong-{1 if b<=12 or ",.04)" in v else 2 if b<=40 else 3})'+''.join(','+x for x in g)
def css(s):
    s=re.sub(r'((?<![\w-])font-size:\s*)(\d+(?:\.\d+)?)px',cochu,s)
    s=re.sub(r'(font-size:clamp\()(\d+)px(,[^,]+,)(\d+)px',lambda m:m[1]+out('fs',fs(float(m[2])))+m[3]+(out('fs',fs(float(m[4]))) if float(m[4])<=50 else m[4]+'px'),s)
    s=re.sub(r'((?<![\w-])font:(?:italic )?(?:\d{3} |bold )?)(\d+(?:\.\d+)?)px',cochu,s)
    s=re.sub(r'((?<![\w-])border(?:-(?:top|bottom)-(?:left|right))?-radius:)([^;}"\'`$]+)',bo,s)
    s=re.sub(r'((?<![\w-])(?:row-|column-)?gap:)([^;}"\'`$]+)',khe(2),s)
    s=re.sub(r'((?<![\w-])(?:padding|margin)(?:-(?:top|bottom|left|right))?:)([^;}"\'`$]+)',khe(12),s)
    s=re.sub(r'((?<![\w-])box-shadow:)((?:[^;}("\'`$]|\([^)]*\))+)',bong,s)
    s=re.sub(r'\((max|min)-width:(\d+)px\)',ngat,s)
    M=lambda n,h:h if SO else f'var(--mt-{n})'
    for a,n,h in (('#059669','tang','#047857'),('#DC2626','giam','#C81E1E'),('#55657D','phu','#475569'),('#64748B','phu','#475569')):
        s=re.sub(r'((?<![\w-])color:|--(?:up|dn|mute|muted):)'+a+r'\b',lambda m:m[1]+M(n,h),s,flags=re.I)
    s=re.sub(r'(solid |border-color:)#(?:D3DDEA|E2E8F0)\b',lambda m:m[1]+M('vien','#DCE3EE'),s,flags=re.I)
    return s
def tep(p):
    s=open(p,encoding='utf8').read(); g=s
    if p.endswith('.html'):
        s=re.sub(r'(<style[^>]*>)(.*?)(</style>)',lambda m:m[1]+css(m[2])+m[3],s,flags=re.S)
        s=re.sub(r'(<script(?![^>]*(?:src=|json))[^>]*>)(.*?)(</script>)',lambda m:m[1]+css(m[2])+m[3],s,flags=re.S)
        s=re.sub(r'( style=")([^"]*)(")',lambda m:m[1]+css(m[2])+m[3],s)
    else: s=css(s)
    if s!=g: open(p,'w',encoding='utf8').write(s)
    print(p,'đã sửa' if s!=g else 'đã đúng thang')
for p in sys.argv[1:]: tep(p)
