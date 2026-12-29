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

for k in ('0001000','0030000'): print(g('ecos '+k,f'https://ecos.bok.or.kr/api/StatisticSearch/sample/json/kr/1/10/802Y001/D/20261215/20261229/{k}')[:1500])
print(g('ecos items','https://ecos.bok.or.kr/api/StatisticItemList/sample/json/kr/1/10/802Y001')[:3000])
print(g('sse','https://yunhq.sse.com.cn:32042/v1/sh1/dayk/000001?begin=-4&end=-1&select=date,open,high,low,close,volume')[:600])
print(g('hsi','https://www.hsi.com.hk/data/eng/rt/index-series/hsi/performance.do')[:900])
print(g('stooq','https://stooq.com/q/d/l/?s=^shc&i=d')[-300:])
for f in ('npr_history.csv','s1_globl.csv','slt_table1.csv'):
    t=g('tic '+f,'https://ticdata.treasury.gov/resource-center/data-chart-center/tic/Documents/'+f); print(t[:900]); print('...',t[-700:])
t=g('tic page','https://home.treasury.gov/data/treasury-international-capital-tic-system'); print(sorted(set(re.findall(r'href="([^"]*tic[^"]*)"',t)))[:60])
t=g('tic press','https://home.treasury.gov/news/press-releases/statements-remarks'); print(len(t))
for a in ('09','10','11','12'):
    t=g('hkex '+a,f'https://www.hkex.com.hk/eng/csm/DailyStat/data_tab_daily_2026{a}15e.js'); print(re.findall(r'"market": "([^"]*Southbound)"',t))
