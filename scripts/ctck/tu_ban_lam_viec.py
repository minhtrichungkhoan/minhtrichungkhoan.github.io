"""Tạo dữ liệu mục "Khuyến nghị CTCK" (trang Tra cứu) từ các gói dữ liệu của trang
"Bàn làm việc đầu tư" (từ 18/12/2026 thay cho nhap_ctck.py đọc Excel trực tiếp).

Chạy:  python3 scripts/ctck/tu_ban_lam_viec.py
- Đọc mọi file ctck/goi/data*.json (cùng định dạng gói của Bàn làm việc đầu tư:
  {"stocks":{MÃ:{"sec","r":[{d,s,tp,up,l}]}}, "notes":[{t,d,s,sec,l}], "ins":[...]}).
- Gộp, bỏ báo cáo trùng, ẩn báo cáo cũ hơn báo cáo mới nhất của cùng mã từ 6 tháng (giống Bàn làm việc).
- Ghi ctck/index.json và ctck/ma/<MÃ>.json theo định dạng ctck.js đang đọc.
Thêm gói mới: chép file data-YYYYMMDD*.json vào ctck/goi/ rồi chạy lại. Không xoá gói cũ.
"""
import os, re, json, glob, datetime

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = os.path.join(ROOT, 'ctck')
STOP = set('ADP CPI CVD DXY EIA ETF FDI GDP GSO HCM HSC HSX IIP KCN LDR LNG MFN MUA OMO PCE PMI PPA PPI PPP RBI SBV TEU USD VAT VND YTD III FOL MSC CMA BHX WCM IEA FED ECB BOJ NIM TOI EPS ROE ROA CIR CAR NPL LNH HNX IPO BOT HRC FY3 LLR XNK ETC ASP ICT CCP'.split())
TICK = re.compile(r'(?<![A-Za-z0-9À-ỹ])([A-Z][A-Z0-9]{2})(?![A-Za-z0-9À-ỹ])')


def six_months_before(d):
    y, m, dd = map(int, d[:10].split('-'))
    m -= 6
    if m <= 0: m += 12; y -= 1
    return '%04d-%02d-%02d' % (y, m, min(dd, 28))


def main():
    packs = [json.load(open(f, encoding='utf-8')) for f in sorted(glob.glob(os.path.join(OUT, 'goi', 'data*.json')))]
    if not packs: raise SystemExit('Chưa có gói nào trong ctck/goi/')
    st, notes, ins, s1, s2, s3 = {}, [], [], set(), set(), set()
    for p in packs:
        for tk, v in (p.get('stocks') or {}).items():
            for r in v.get('r', []):
                k = (tk, r['d'], r['s'], r.get('tp'), (r.get('l') or [''])[0])
                if k in s1: continue
                s1.add(k); st.setdefault(tk, []).append(r)
        for n in p.get('notes') or []:
            k = (n['t'], n['d'], n['s'])
            if k in s2: continue
            s2.add(k); notes.append(n)
        for x in p.get('ins') or []:
            k = (x['tk'], x['who'], str(x.get('b')), str(x.get('s')), str(x.get('t')))
            if k in s3: continue
            s3.add(k); ins.append(x)
    per = {}
    P = lambda c: per.setdefault(c, {'bc': [], 'nganh': [], 'nb': []})
    ctcks, dates = set(), []
    for tk, L in st.items():
        L.sort(key=lambda r: r['d'], reverse=True)
        lim = six_months_before(L[0]['d'])
        for r in L:
            if r['d'] <= lim: continue
            up = r.get('up')
            P(tk)['bc'].append([r['d'], r['s'], r.get('tp'), round(up / 100, 4) if isinstance(up, (int, float)) else None, '\n'.join(r.get('l') or [])])
            ctcks.add(r['s']); dates.append(r['d'])
    notes.sort(key=lambda n: n['d'], reverse=True)
    for n in notes:
        txt = '\n'.join(n.get('l') or [])
        for c in sorted(set(TICK.findall(txt + ' ' + n['t'])) - STOP):
            if c in st or c in {x['tk'] for x in ins}:
                P(c)['nganh'].append([n['d'], n['s'], n['t'], txt])
    num = lambda v: v if isinstance(v, (int, float)) else None
    for x in ins:
        P(x['tk'])['nb'].append([x['who'], num(x.get('b')), num(x.get('s')), x.get('t') or '', num(x.get('done')), x.get('n') or ''])
    os.makedirs(os.path.join(OUT, 'ma'), exist_ok=True)
    for f in os.listdir(os.path.join(OUT, 'ma')): os.remove(os.path.join(OUT, 'ma', f))
    idx = {}
    for c, v in sorted(per.items()):
        v['nganh'] = v['nganh'][:30]
        json.dump(v, open(os.path.join(OUT, 'ma', c + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        idx[c] = [len(v['bc']), len(v['nganh']), len(v['nb'])]
    dates.sort()
    ky = []
    if dates:
        a, b = dates[0], dates[-1]
        ky = ['Tháng %d/%s – Tháng %d/%s' % (int(a[5:7]), a[:4], int(b[5:7]), b[:4])] if a[:7] != b[:7] else ['Tháng %d/%s' % (int(a[5:7]), a[:4])]
    json.dump({'cap_nhat': datetime.date.today().isoformat(), 'ky': ky, 'nguon': 'Bàn làm việc đầu tư', 'ctck': sorted(ctcks), 'ma': idx},
              open(os.path.join(OUT, 'index.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('SO_MA', len(idx), 'SO_BAO_CAO', sum(v[0] for v in idx.values()), 'GOI', len(packs))


if __name__ == '__main__':
    main()
