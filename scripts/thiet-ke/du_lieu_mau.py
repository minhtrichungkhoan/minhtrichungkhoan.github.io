"""SỐ LIỆU GIẢ chỉ để thử giao diện (mã AAA, AAB...). Không bao giờ đưa lên web: thư mục scripts/ không được đăng."""
import json,math,random,datetime as dt,sys,re,asyncio
import os
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
mode=os.environ.get('CHE_DO','live')  # live = trong phiên, close = sau phiên
random.seed(3)
names=['Ngân hàng','Bất động sản','Chứng khoán','Thép','Bán lẻ','Dầu khí','Hoá chất','Điện nước','VLXD','Tiêu dùng','CNTT','Cảng biển','Hàng không','Bảo hiểm','Cao su','Dệt may','Thuỷ sản','KCN','Dược','Đầu tư công']
base=dt.date(2026,12,30) if mode=='live' else dt.date(2026,12,30)
days=[];d=base
while len(days)<122:
    if d.weekday()<5: days.append(d.isoformat())
    d-=dt.timedelta(1)
days.reverse()
if mode=='live': days=days[:-1]
import string
def code(i): return 'A'+string.ascii_uppercase[i//26]+string.ascii_uppercase[i%26]
k=0;sm=[];sec=[]
for n in names:
    s=[]
    for _ in range(12):
        p=20000+random.random()*50000;cl=[]
        for _ in days: p*=1+random.gauss(0,.012);cl.append(round(p))
        s.append([code(k),1000+random.random()*9000,12.0,None,'Q3/2026',cl]);k+=1
    sm.append({'n':n,'s':s})
vni=[1500+i*.5 for i in range(len(days))]
SM={'updated':'x','days':days,'vni':vni,'sectors':sm}
for x in sm:
    a=300+random.random()*400;v=a*(.6+random.random())
    sec.append(dict(name=x['n'],n=12,v=v,avg=a,ratio=v/a,share=5,c1=1,c5=1,c20=1,cY=1,f1=0,f5=0,f20=0,fY=0,spark=[a]*20+[v],top=[dict(s=r[0],v=20,c=1.2) for r in x['s'][:5]]))
mem={r[0]:[a/12/1,r[5][-20]] for x,a in zip(sm,[q['avg'] for q in sec]) for r in x['s']}
mem={c:[m[0],m[1]] for c,m in mem.items()}
last=days[-1]; tot=sum(q['v'] for q in sec);av=sum(q['avg'] for q in sec)
SF=dict(updated=last+' 15:42',date=last,dates=days[-21:],total=tot,avg=av,sys=20,hasForeign=False,tots=[round(av)]*20+[round(tot)],mem=mem,mkt=None,sectors=sec)
kd=[[z,2000,1800,round(random.gauss(0,400)),100,0,1] for z in days[-49:]]
top=dict(buy=[[code(i),'HOSE',50-i*4,80,30] for i in range(10)],sell=[[code(i+20),'HOSE',-50+i*4,30,80] for i in range(10)])
KN=dict(updated=last+' 15:17',last=last,**{'from':days[-49]},cum=-1200,days=kd,per={str(n):dict(n=n,have=n,miss=[],**{'from':days[-n]},to=last,buy=2326.3,sell=1769,net=557.3,ex=[559.9,0,-2.6],tay=[],top=top) for n in(1,5,20)})
LV=dict(updated=int(dt.datetime(2026,12,29,8,30,tzinfo=dt.timezone.utc).timestamp()),idx={'VNINDEX':dict(d=last,t=1,c=vni[-1],p=vni[-2],sp=[1,2,3])},st={r[0]:[[last,1,1,1,r[5][-1],1]] for x in sm for r in x['s']})
nowvn=dt.datetime(2026,12,30,10,32) if mode=='live' else dt.datetime(2026,12,30,16,30)
if mode=='late': nowvn=dt.datetime(2026,12,30,16,30)
fix=int((nowvn-dt.timedelta(hours=7)).replace(tzinfo=dt.timezone.utc).timestamp()*1000)
def vps(url):
    if 'getlistindexdetail' in url: return [dict(mc='10',cIndex=1577.7 if mode=='live' else vni[-1],oIndex=1570,time='10:32:00',value=5e6)]
    o=[]
    for c in url.split('/')[-1].split(','):
        r=next((r for x in sm for r in x['s'] if r[0]==c),None)
        p=(r[5][-1] if r else 20000)/1000
        o.append(dict(sym=c,lot=40000*(1+sum(map(ord,c))%5)//1,r=p,lastPrice=p*1.01,avePrice=p,marketId='STO',fBValue=2e6*(sum(map(ord,c))%7),fSValue=5e6))
    return o
def hist():
    T=[];V=[]
    hs=[(9,m) for m in range(15,60,5)]+[(10,m) for m in range(0,60,5)]+[(11,m) for m in range(0,30,5)]+[(13,m) for m in range(0,60,5)]+[(14,m) for m in range(0,30,5)]
    ds=days[-11:]+(['2026-12-30'] if mode=='live' else [])
    for z in ds:
        for h,m in hs:
            t=dt.datetime.fromisoformat(z)+dt.timedelta(hours=h-7,minutes=m); e=int(t.replace(tzinfo=dt.timezone.utc).timestamp())
            if e*1000>fix: continue
            T.append(e);V.append(int(1e7*(1+random.random()*.4)*(1.25 if z=='2026-12-30' else 1)))
    return dict(s='ok',t=T,v=V)
TCJ=json.load(open(os.path.join(os.path.dirname(__file__),'toan-cau-mau.json')))
LSJ=json.load(open(ROOT+'/dong-tien/lai-suat.json'));MY10=1
LSJ['my10']=[[(dt.date(2026,12,28)-dt.timedelta(29-i)).isoformat(),4.9+i*.004] for i in range(30)]
MOC=[m for a,b in((555,690),(780,870)) for m in range(a+5,b+1,5)]
NGT=[z for z in days if z<'2026-12-30' or mode!='live'][-10:]
NHIP=dict(updated=last+' 15:20',den=NGT[-1],ma=[r[0] for x in sm for r in x['s']],moc=MOC,ngay={z:[round((i+1)*(240+n*4),1) for i in range(len(MOC))] for n,z in enumerate(NGT)})
data={'nhip-gia-tri':NHIP,'toan-cau':TCJ,'sector-map':SM,'sectors':SF,'khoi-ngoai':KN,'live':LV}
def h(route):
    u=route.request.url
    if 'getlist' in u: return route.fulfill(json=vps(u),headers={'access-control-allow-origin':'*'})
    if 'tradingview' in u: return route.fulfill(json=hist(),headers={'access-control-allow-origin':'*'})
    if not u.startswith('https://minhtrichungkhoan.com.vn'): return route.abort()
    p=u.split('minhtrichungkhoan.com.vn')[1].split('?')[0].split('#')[0]
    m=re.match(r'/data/([\w-]+)\.json',p)
    if m and m[1] in data: return route.fulfill(json=data[m[1]])
    if p=='/dong-tien/lai-suat.json': return route.fulfill(json=LSJ)
    f=ROOT+p+('index.html' if p.endswith('/') else '')
    return route.fulfill(path=f) if os.path.isfile(f) else route.fulfill(status=404)
