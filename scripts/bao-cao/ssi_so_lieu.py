"""NGUỒN DỰ PHÒNG 3 cho Bản tin cuối phiên: ghép các tệp SSI (công cụ mcp__Ssi_MCP__, lưu bằng _save_result_to_file) thành data.json rút gọn.

Dùng: python3 ssi_so_lieu.py <YYYY-MM-DD> <thư mục ra> [--vnindex=đóng,đóng_phiên_trước,ngày_phiên_trước(YYYY-MM-DD),cao,thấp,KL,KL_phiên_trước] <tệp SSI>...
(kết quả chỉ số ngắn nên SSI trả thẳng vào chat, chép vào --vnindex; số thập phân dùng dấu chấm)
Nhận mọi tệp của marketdata_list_index_daily_data và marketdata_list_daily_stock_infor (từng mã), thứ tự nào cũng được.
Chỉ có 40 mã HOSE vốn hoá lớn nhất (so-cp-hose.json): KHÔNG có độ rộng, ngành, trần/sàn, tổng khối ngoại, thanh khoản tính bằng tiền → các khoá đó để null, bản tin bỏ khối tương ứng.
Mã thoát: 0 xong, 3 SSI chưa có số phiên này.
"""
import json, sys, os, pathlib
D, OUT = sys.argv[1], sys.argv[2]
files = [a for a in sys.argv[3:] if not a.startswith('--')]
chi_so = next((a[10:].split(',') for a in sys.argv[3:] if a.startswith('--vnindex=')), None)
V = '/'.join(reversed(D.split('-')))
S = json.load(open(pathlib.Path(__file__).with_name('so-cp-hose.json')))
iso = lambda s: '-'.join(reversed(s.split('/')))
f = lambda x: float(x) if x not in (None, '') else 0.0
ix, st = {}, {}
for p in files:
    d = (json.load(open(p)).get('data') or {})
    for r in d.get('indices') or []: ix.setdefault(r['symbol'], {})[iso(r['trading_date'])] = r
    for r in d.get('stocks') or []:
        if r['trading_date'] == V: st[r['symbol']] = r
# UPCoM của SSI lệch điểm chốt chính thức (23/12/2026: 120,10 so với 120,21) nên không dùng
TEN = {'VNINDEX': 'VNINDEX'}
if chi_so: ix['VNINDEX'] = {D: dict(close=chi_so[0], high=chi_so[3], low=chi_so[4], volume=chi_so[5]), chi_so[2]: dict(close=chi_so[1], volume=chi_so[6])}
idx, prev = {}, None
for k, days in ix.items():
    cu = sorted(x for x in days if x < D)
    if k.upper() not in TEN or D not in days or not cu or f(days[D]['volume']) <= 0: continue
    a, b = days[D], days[cu[-1]]; c, q = f(a['close']), f(b['close'])
    if TEN[k.upper()] == 'VNINDEX': prev = cu[-1]
    idx[TEN[k.upper()]] = dict(last=c, prevClose=q, chg=round(c - q, 2), pct=round((c / q - 1) * 100, 2), high=f(a['high']), low=f(a['low']), vol=f(a['volume']), kl_phien_truoc=f(b['volume']), val=None, ptVal=None)
if 'VNINDEX' not in idx: print(f'DUNG: SSI chưa có VN-Index ngày {D}', file=sys.stderr); sys.exit(3)
R = []
for s, r in st.items():
    c, q = f(r['close']), f(r['ref_price'])
    if q <= 0 or c <= 0: continue
    R.append(dict(s=s, p=c, pc=round((c / q - 1) * 100, 2), gt=round(f(r.get('total_match_value')) / 1e9, 1), n=round((f(r.get('foreign_buy_value_total')) - f(r.get('foreign_sell_value_total'))) / 1e9, 1), td=round(S['so_cp'].get(s, 0) * (c - q) / 1e9 / S['he_so'], 2)))
by = lambda k, rev=True: sorted(R, key=lambda x: x[k], reverse=rev)
gon = lambda x: [x['s'], x['pc'], x['p'], x['gt']]
thieu = [s for s in S['so_cp'] if s not in st]
tt = dict(nguon='SSI (rút gọn)', phien=D, phien_truoc=prev, idx=idx, so_ma=len(R), thieu=thieu, pe=None, nganh=None, san=None, tran=None, ngoai_san=None, ngoai_20p=None,
  ghi_chu='Chỉ trong 40 mã HOSE vốn hoá lớn nhất: mua_rong, ban_rong, tang, giam, khop_lon không phải xếp hạng toàn sàn, khi viết phải nói rõ "trong nhóm vốn hoá lớn"',
  mua_rong=[[x['s'], x['n']] for x in by('n')[:5] if x['n'] > 0], ban_rong=[[x['s'], x['n']] for x in by('n', False)[:5] if x['n'] < 0],
  keo=[[x['s'], x['td']] for x in by('td')[:5] if x['td'] > 0], ghi=[[x['s'], x['td']] for x in by('td', False)[:5] if x['td'] < 0],
  tang=[gon(x) for x in by('pc')[:5] if x['pc'] > 0], giam=[gon(x) for x in by('pc', False)[:5] if x['pc'] < 0], khop_lon=[gon(x) for x in by('gt')[:5]], canh_bao=[f'thiếu {len(thieu)} mã: ' + ' '.join(thieu)] if thieu else [])
os.makedirs(OUT, exist_ok=True)
json.dump(dict(D=D, prev=prev, idx=idx, liq=None, fr=None, pe=None, sectors=None, chart=[], tom_tat=tt), open(os.path.join(OUT, 'data.json'), 'w'), ensure_ascii=False)
print(json.dumps(tt, ensure_ascii=False))
