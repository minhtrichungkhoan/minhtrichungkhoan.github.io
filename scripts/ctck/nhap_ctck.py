"""(KHÔNG DÙNG NỮA từ 18/12/2026 – dùng scripts/ctck/tu_ban_lam_viec.py, nguồn là gói dữ liệu Bàn làm việc đầu tư.)
Nhập file Excel "Tóm tắt khuyến nghị báo cáo các CTCK" vào web (mục Khuyến nghị CTCK ở trang Tra cứu).

Chạy:  python3 scripts/ctck/nhap_ctck.py <file.xlsx> [--ky "Tháng 11/2026"] [--ngay 2026-12-10]
- Sheet đầu (DS BLĐ đăng ký mua/bán) -> giao dịch nội bộ.
- Các sheet còn lại (cột: Mã CK | Giá mục tiêu | Upside | CTCK | Ngày | Luận điểm) -> báo cáo.
  Mã 3 ký tự = báo cáo doanh nghiệp; tên khác (Aviation, Macro Monday...) = báo cáo ngành/vĩ mô,
  gắn vào các mã được nhắc trong nội dung.
Dữ liệu cộng dồn vào ctck/tong-hop.json (nhập tháng sau không mất tháng trước; dòng trùng bỏ qua),
rồi tạo lại ctck/index.json và ctck/ma/<MÃ>.json.
"""
import sys, os, re, json, hashlib, datetime, argparse
import openpyxl

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = os.path.join(ROOT, 'ctck')
# chữ in hoa 3 ký tự hay gặp trong báo cáo nhưng không phải mã cổ phiếu (hoặc trùng mã nhưng mang nghĩa khác)
STOP = set('ADP CPI CVD DXY EIA ETF FDI GDP GSO HCM HSC HSX IIP KCN LDR LNG MFN MUA OMO PCE PMI PPA PPI PPP RBI SBV TEU USD VAT VND YTD III FOL MSC CMA BHX WCM IEA FED ECB BOJ NIM TOI EPS ROE ROA CIR CAR NPL LNH HNX IPO BOT HRC FY3 LLR XNK ETC ASP ICT CCP'.split())
CTCK_NAME = {'YUANTA': 'Yuanta', 'VDSC': 'VDS', 'BVSC': 'BVS'}
TICK = re.compile(r'(?<![A-Za-z0-9À-ỹ])([A-Z][A-Z0-9]{2})(?![A-Za-z0-9À-ỹ])')

def iso(d):
    if isinstance(d, datetime.datetime): return d.strftime('%Y-%m-%d')
    if isinstance(d, str):
        m = re.match(r'\s*(\d{1,2})/(\d{1,2})/(\d{4})', d)
        if m: return '%s-%02d-%02d' % (m[3], int(m[2]), int(m[1]))
    return None

def dmy(d):
    if isinstance(d, datetime.datetime): return d.strftime('%d/%m/%Y')
    if d is None: return ''
    s = re.sub(r'\s+', ' ', str(d)).strip().rstrip('.').replace(' - ', '–').replace('-', '–')
    return re.sub(r'\b(\d)/', r'0\1/', s)

def pct(x):
    if x is None or x == '': return None
    if isinstance(x, (int, float)): return round(float(x), 4)
    m = re.match(r'\s*([+-]?\d+(?:[.,]\d+)?)\s*%', str(x))
    return round(float(m[1].replace(',', '.')) / 100, 4) if m else None

def num(x):
    if isinstance(x, (int, float)): return x
    if isinstance(x, str) and re.fullmatch(r'[\d.,\s]+', x.strip() or 'x'): return float(re.sub(r'[.,\s]', '', x))
    return None

def clean(t):
    t = str(t or '').replace('​', '').replace('\r', '')
    t = '\n'.join(l.rstrip() for l in t.split('\n') if not re.fullmatch(r'\s*[.,;:]\s*', l))
    return re.sub(r'\n{3,}', '\n\n', t).strip()

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('xlsx', nargs='?', help='bỏ trống = chỉ tạo lại file theo mã từ tong-hop.json'); ap.add_argument('--ky', default=''); ap.add_argument('--ngay', default=datetime.date.today().isoformat())
    a = ap.parse_args()
    wb = openpyxl.load_workbook(a.xlsx, data_only=True) if a.xlsx else None
    os.makedirs(os.path.join(OUT, 'ma'), exist_ok=True)
    fp = os.path.join(OUT, 'tong-hop.json')
    TH = json.load(open(fp, encoding='utf-8')) if os.path.exists(fp) else {'bc': [], 'nb': [], 'ky': []}
    # 'bo': id các dòng đã xoá theo yêu cầu (trùng/sai), nhập lại file cũ cũng không thêm lại
    seen = {r['id'] for r in TH['bc']} | {r['id'] for r in TH['nb']} | set(TH.get('bo', []))
    hid = lambda *p: hashlib.md5('|'.join(map(str, p)).encode()).hexdigest()[:12]
    nbc = nnb = 0
    for ws in (wb.worksheets if wb else []):
        hdr = [str(c.value or '').strip().upper() for c in ws[1]] + [str(c.value or '').strip().upper() for c in ws[2]]
        if 'NGƯỜI ĐĂNG KÝ' in ' '.join(hdr):  # sheet giao dịch nội bộ
            for r in ws.iter_rows(min_row=4, values_only=True):
                if not r[0] or not r[1]: continue
                code = str(r[0]).strip().upper()
                row = dict(ma=code, ai=re.sub(r'\s+', ' ', str(r[1])).strip(), mua=num(r[3]), ban=num(r[4]), tg=dmy(r[5]), th=num(r[6]), gc=clean(r[7]))
                row['id'] = hid('nb', code, row['ai'], row['mua'], row['ban'], row['tg'])
                if row['id'] in seen: continue
                seen.add(row['id']); TH['nb'].append(row); nnb += 1
            continue
        for r in ws.iter_rows(min_row=2, values_only=True):
            if not r[0] or not r[5]: continue
            code = str(r[0]).strip(); d = iso(r[4]); t = clean(r[5])
            ctck = str(r[3] or '').strip(); ctck = CTCK_NAME.get(ctck.upper(), ctck)
            is_tk = bool(re.fullmatch(r'[A-Z0-9]{3}', code.upper())) and code == code.upper()
            row = dict(ma=code.upper() if is_tk else code, loai='dn' if is_tk else 'nganh', ngay=d, ctck=ctck,
                       gmt=num(r[1]) if is_tk else None, up=pct(r[2]) if is_tk else None, nd=t)
            row['id'] = hid('bc', row['ma'], ctck, row['gmt'], t)
            if row['id'] in seen: continue
            seen.add(row['id']); TH['bc'].append(row); nbc += 1
    if a.ky and a.ky not in TH['ky']: TH['ky'].append(a.ky)
    if a.xlsx or 'cap_nhat' not in TH: TH['cap_nhat'] = a.ngay
    a.ngay = TH['cap_nhat']
    TH['bc'].sort(key=lambda r: r['ngay'] or '', reverse=True)
    json.dump(TH, open(fp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

    # tách theo mã
    per = {}
    def P(c): return per.setdefault(c, {'bc': [], 'nganh': [], 'nb': []})
    for r in TH['bc']:
        if r['loai'] == 'dn':
            P(r['ma'])['bc'].append([r['ngay'], r['ctck'], r['gmt'], r['up'], r['nd']])
        else:
            for c in sorted(set(TICK.findall(r['nd'] + ' ' + r['ma'])) - STOP):
                P(c)['nganh'].append([r['ngay'], r['ctck'], r['ma'], r['nd']])
    for r in TH['nb']:
        P(r['ma'])['nb'].append([r['ai'], r['mua'], r['ban'], r['tg'], r['th'], r['gc']])
    for f in os.listdir(os.path.join(OUT, 'ma')): os.remove(os.path.join(OUT, 'ma', f))
    idx = {}
    for c, v in per.items():
        json.dump(v, open(os.path.join(OUT, 'ma', c + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        idx[c] = [len(v['bc']), len(v['nganh']), len(v['nb'])]
    ctcks = sorted({r['ctck'] for r in TH['bc'] if r['ctck']})
    json.dump({'cap_nhat': a.ngay, 'ky': TH['ky'], 'ctck': ctcks, 'ma': idx}, open(os.path.join(OUT, 'index.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('Thêm mới: %d báo cáo, %d giao dịch nội bộ. Tổng: %d báo cáo, %d giao dịch, %d mã.' % (nbc, nnb, len(TH['bc']), len(TH['nb']), len(idx)))

if __name__ == '__main__':
    main()
