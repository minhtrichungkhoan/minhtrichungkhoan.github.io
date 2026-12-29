import re,subprocess
UA=[]
def g(n,u,enc='utf8',data=None):
    r=subprocess.run(['curl','-sSL','-m','40','-w','\n@@%{http_code} %{size_download}',u]+(['-d',data] if data else []),capture_output=True)
    t=r.stdout.decode(enc,'ignore'); t,s=t.rsplit('\n@@',1); print('#####',n,s,r.stderr.decode()[:150]); return t.replace('\r','')
def tb(t,n=16,k=3):
    for x in re.findall(r'<table.*?</table>',t,re.S)[:k]:
        print('TB')
        for r in re.findall(r'<tr.*?</tr>',x,re.S)[:n]:
            c=[re.sub(r'(<[^>]+>|&nbsp;|\s)+',' ',c).strip() for c in re.findall(r'<t[hd].*?</t[hd]>',r,re.S)]
            if any(c): print('  ',c[:13])
for s in('SP500','NIKKEI225'): print(g(s,f'https://fred.stlouisfed.org/graph/fredgraph.csv?id={s}&cosd=2026-12-18'))
M='https://www.mof.go.jp/policy/international_policy/reference/itn_transactions_in_securities'
t=g('mof',M+'/week.csv','cp932'); print('\n'.join(t.split('\n')[:16])); print('...'); print('\n'.join(t.strip().split('\n')[-8:]))
t=g('ici','https://www.ici.org/research/stats/combined_flows'); tb(t,22); print(re.findall(r'Washington, DC;[^<]{0,300}',t)[:2])
t=g('naver-nn','https://finance.naver.com/sise/investorDealTrendDay.naver?bizdate=20261229&sosok=01&page=1','euc-kr'); tb(t)
t=g('naver-kospi','https://finance.naver.com/sise/sise_index_day.naver?code=KOSPI&page=1','euc-kr'); tb(t,8,1)
print(g('hkex','https://www.hkex.com.hk/eng/csm/DailyStat/data_tab_daily_20261229e.js')[:2500])
print(g('stooq','https://stooq.com/q/d/l/?s=^shc&i=d')[-300:])
