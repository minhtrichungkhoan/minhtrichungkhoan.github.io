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

B='https://ticdata.treasury.gov/resource-center/data-chart-center/tic/Documents/'
t=g('npr','%snpr_history.csv'%B); L=t.split('\n'); print('\n'.join(L[4:22]))
R=[x for x in L if re.match(r'"?(20\d\d-\d\d|\d{1,2}/\d|[A-Z][a-z]{2}-\d\d)',x)]; print(len(R)); print('\n'.join(R[:3]+R[-3:]))
for f in ('slt1d_globl.csv','slt2d_globl.csv','slt3d_globl.csv','slt_table1.txt','slt_table2.txt','mfhhis01.txt'):
    t=g(f,B+f); print(t[:1300]); print('...',t[-300:])
for u in ('https://home.treasury.gov/data/treasury-international-capital-tic-system-home-page/tic-forms-instructions/us-liabilities-to-foreigners-from-holdings-of-us-securities','https://home.treasury.gov/data/treasury-international-capital-tic-system-home-page/tic-forms-instructions/securities-b-portfolio-holdings-of-us-and-foreign-securities'):
    t=g(u[-40:],u); print(sorted(set(re.findall(r'href="([^"]*(?:slt|globl|npr)[^"]*)"',t)))[:40])
for s in ('DEXJPUS','DEXKOUS','DEXHKUS'): print(g(s,f'https://fred.stlouisfed.org/graph/fredgraph.csv?id={s}&cosd=2026-12-14'))
