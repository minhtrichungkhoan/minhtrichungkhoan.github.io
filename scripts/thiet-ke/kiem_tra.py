#!/usr/bin/env python3
"""Mở thật từng trang ở 4 cỡ màn hình, chụp ảnh và tự dò lỗi trình bày theo DESIGN.md.
   python3 scripts/thiet-ke/kiem_tra.py                  tất cả trang
   python3 scripts/thiet-ke/kiem_tra.py / /dong-tien/    chỉ vài trang
   CHE_DO=close ...  giả lập sau phiên (mặc định: trong phiên)
   Kết quả: thư mục RA (mặc định /tmp/kiem-tra) có ảnh từng trang, bang-<trang>.png xếp 3 cỡ cạnh nhau, bao-cao.json.
   Mã thoát 1 khi còn lỗi NẶNG."""
import json,os,sys,collections
sys.path.insert(0,os.path.dirname(__file__))
from playwright.sync_api import sync_playwright
import du_lieu_mau as M
RA=os.environ.get('RA','/tmp/kiem-tra'); os.makedirs(RA,exist_ok=True)
CO=[('dt',390,844),('nho',640,900),('mtb',820,1180),('mtn',1024,768),('mt',1280,800)]  # điện thoại, điện thoại ngang, máy tính bảng dọc, ngang, máy tính
TRANG=['/','/tin-tuc-thi-truong/','/dong-tien/','/tra-cuu/','/gioi-thieu/','/kien-thuc/','/kien-thuc/tinh-trang-margin-cuoi-nam-2026/','/nguoi-moi/','/mo-tai-khoan/','/ung-dung/','/ung-dung/may-tinh-dau-tu/','/ung-dung/vay-mua-nha/','/ung-dung/luyen-nen-nhat/','/cam-nang-nen-nhat/','/giai-tri/','/404.html']
# lỗi nặng: phải sửa trước khi đăng. lỗi nhẹ: sửa khi đụng tới mục đó.
NANG={'js','tran-trang','tran-khung','chu-bi-cat','de-nhau','tuong-phan'}
JS=r'''()=>{
 const R=[],W=document.documentElement.clientWidth,seen=new Set();
 const ten=e=>{let s=e.tagName.toLowerCase();if(e.id)s+='#'+e.id;else if(typeof e.className==='string'&&e.className.trim())s+='.'+e.className.trim().split(/\s+/).slice(0,2).join('.');const p=e.closest('[id]');return (p&&p!==e?'#'+p.id+' ':'')+s};
 const add=(l,e,m)=>{const k=l+ten(e);if(seen.has(k))return;seen.add(k);R.push([l,ten(e),m])};
 const thay=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>1&&r.height>1&&c.visibility!=='hidden'&&+c.opacity>.05&&e.checkVisibility()};
 const cuon=e=>{for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){const o=getComputedStyle(p).overflowX;if(o!=='visible')return p}return null};
 const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
 const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
 const rgb=s=>{cv.clearRect(0,0,1,1);cv.fillStyle='#000';cv.fillStyle=s;cv.fillRect(0,0,1,1);const d=cv.getImageData(0,0,1,1).data;return [d[0],d[1],d[2],d[3]/255]};
 const mo=e=>{let o=1;for(let p=e;p;p=p.parentElement)o*=+getComputedStyle(p).opacity;return o};
 const nen=e=>{const L=[];for(let p=e;p;p=p.parentElement){const c=getComputedStyle(p);if(c.position==='absolute'&&p.parentElement&&p.parentElement.querySelector(':scope>img,:scope>picture,:scope>video'))return null;if(c.backgroundImage!=='none'&&p!==document.body&&p!==document.documentElement)return null;const b=rgb(c.backgroundColor);if(b[3]>0){L.push(b);if(b[3]>.98)break}}let o=[255,255,255];for(const b of L.reverse())o=o.map((v,i)=>v*(1-b[3])+b[i]*b[3]);return o};
 if(document.documentElement.scrollWidth>W+1)R.push(['tran-trang','html',document.documentElement.scrollWidth+' > '+W]);
 const co=new Set(),bk=new Set(),kc=new Set();
 for(const e of document.body.querySelectorAll('*')){
  if(e.closest('svg')&&e.tagName!=='svg')continue; if(['SCRIPT','STYLE','BR','OPTION','NOSCRIPT'].includes(e.tagName)||!thay(e))continue;
  const c=getComputedStyle(e),r=e.getBoundingClientRect(),q=cuon(e);
  if(!q&&(r.right>W+1||r.left<-1)&&c.position!=='fixed'&&r.top<1e5)add('tran-khung',e,Math.round(r.left)+'→'+Math.round(r.right)+' / '+W);
  // con thò ra ngoài hộp cha có viền hoặc nền
  const p=e.parentElement,pc=p&&getComputedStyle(p);
  if(p&&!['absolute','fixed'].includes(c.position)&&pc.overflowX==='visible'&&c.display!=='inline'&&(parseFloat(pc.borderLeftWidth)||rgb(pc.backgroundColor)[3]>.5)&&c.transform==='none'){const b=p.getBoundingClientRect();if(r.right>b.right+2||r.left<b.left-2)add('tran-khung',e,'thò khỏi '+ten(p)+' '+Math.round(Math.max(r.right-b.right,b.left-r.left))+'px')}
  if(c.display==='inline'){let k=p;while(k&&k!==document.body&&getComputedStyle(k).display==='inline')k=k.parentElement;for(;k&&k!==document.body&&k!==q;k=k.parentElement){const y=getComputedStyle(k);if(y.overflowX!=='visible')break;if(parseFloat(y.borderLeftWidth)||rgb(y.backgroundColor)[3]>.5){const b=k.getBoundingClientRect();if(r.right>b.right+2)add('tran-khung',e,'chữ thò khỏi '+ten(k)+' '+Math.round(r.right-b.right)+'px');break}}}
  const chu=[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim());
  if(chu){
   const f=parseFloat(c.fontSize);if(f)co.add(f);
   if(f>0&&f<12)add('chu-nho',e,f+'px “'+e.textContent.trim().slice(0,24)+'”');
   if((c.overflowX==='hidden'||c.overflowX==='clip')&&e.scrollWidth>e.clientWidth+2&&c.textOverflow!=='ellipsis'&&c.whiteSpace==='nowrap')add('chu-bi-cat',e,e.scrollWidth+' > '+e.clientWidth);
   if((c.overflowY==='hidden')&&e.scrollHeight>e.clientHeight+4&&c.webkitLineClamp==='none')add('chu-bi-cat',e,'cao '+e.scrollHeight+' > '+e.clientHeight);
   const b=nen(e),t=rgb(c.color);
   if(b&&!e.closest('[disabled]')&&!e.closest('[aria-hidden="true"]')){const O=t[3]*mo(e),m=t.slice(0,3).map((v,i)=>v*O+b[i]*(1-O)),a=lum(m),d=lum(b),k=(Math.max(a,d)+.05)/(Math.min(a,d)+.05),to=f>=24||(f>=18.66&&+c.fontWeight>=700);if(k<(to?3:4.5)-.02)add('tuong-phan',e,k.toFixed(2)+' '+c.color+' “'+e.textContent.trim().slice(0,24)+'”')}
  }
  const br=parseFloat(c.borderTopLeftRadius);if(br&&(c.borderTopLeftRadius.indexOf('%')<0)&&br<100)bk.add(br);
  if(/flex|grid/.test(c.display)){const g=parseFloat(c.columnGap);if(g)kc.add(g)}
  // nút, liên kết đứng riêng: vùng chạm
  if(W<900&&(e.tagName==='BUTTON'||e.tagName==='SELECT'||(e.tagName==='INPUT'&&!['hidden','checkbox','radio','range'].includes(e.type))||(e.tagName==='A'&&c.display!=='inline'))){if(Math.min(r.width,r.height)<TOITHIEU)add('kho-bam',e,Math.round(r.width)+'×'+Math.round(r.height)+' “'+e.textContent.trim().slice(0,18)+'”')}
  // hàng lưới: các ô cùng hàng phải bằng mép trên
  if(c.display==='grid'&&c.alignItems!=='center'&&c.alignItems!=='baseline'&&c.alignItems!=='end'){const k=[...e.children].filter(x=>thay(x)&&!['absolute','fixed'].includes(getComputedStyle(x).position)).map(x=>[x.getBoundingClientRect(),x]);for(let i=1;i<k.length;i++){const d=Math.abs(k[i][0].top-k[i-1][0].top);if(k[i][0].left>k[i-1][0].right-1&&d>1&&d<14&&getComputedStyle(k[i][1]).alignSelf==='auto')add('lech',k[i][1],d.toFixed(1)+'px so với ô bên cạnh')}}
 }
 // chữ đè nhau: hai khối chữ không lồng nhau mà chồng lên nhau
 const T=[...document.body.querySelectorAll('h1,h2,h3,h4,p,b,small,span,a,button,label,td,th,li,em,strong')].filter(e=>thay(e)&&!e.closest('svg,dialog,[aria-hidden=true],.mn-z')&&[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())&&getComputedStyle(e).position==='static'&&!cuon(e)).slice(0,900).map(e=>{const g=document.createRange();g.selectNodeContents(e);return [e,g.getBoundingClientRect()]});
 for(let i=0;i<T.length;i++)for(let j=i+1;j<Math.min(T.length,i+12);j++){const [a,x]=T[i],[b,y]=T[j];if(a.contains(b)||b.contains(a))continue;const w=Math.min(x.right,y.right)-Math.max(x.left,y.left),h=Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top);if(w>4&&h>6&&!(getComputedStyle(a).display==='inline'&&getComputedStyle(b).display==='inline'))add('de-nhau',b,'đè lên '+ten(a)+' '+Math.round(w)+'×'+Math.round(h))}
 // khoảng trắng lớn bất thường giữa hai mục
 const S=[...document.querySelectorAll('body>section,main>section,body>main>*')].filter(thay).map(e=>[e,e.getBoundingClientRect()]).sort((a,b)=>a[1].top-b[1].top);
 for(let i=1;i<S.length;i++){const d=S[i][1].top-S[i-1][1].bottom;if(d>120)add('khoang-trang',S[i][0],Math.round(d)+'px trống phía trên')}
 // thứ bậc tiêu đề
 const H=[...document.querySelectorAll('h1,h2,h3,h4')].filter(thay),h1=H.filter(e=>e.tagName==='H1');if(h1.length!==1)R.push(['thu-bac','h1','có '+h1.length+' tiêu đề chính']);
 let tr=0;for(const e of H){const n=+(e.getAttribute('aria-level')||e.tagName[1]);if(tr&&n>tr+1)add('thu-bac',e,'nhảy từ h'+tr+' xuống h'+n);tr=n}
 return {R,co:[...co],bk:[...bk],kc:[...kc]};
}'''
CHU={12,14,16,18,20,24,28,32,40,48}; GOC={2,4,8,12,16,24}; KHE={2,4,8,12,16,24,32,40,48,64}
def main():
    ds=[a for a in sys.argv[1:] if a.startswith('/')] or TRANG; kq=collections.OrderedDict(); L=collections.Counter(); le=collections.defaultdict(collections.Counter)
    with sync_playwright() as P:
        exe='/usr/bin/google-chrome'; b=P.chromium.launch(executable_path=exe if os.path.exists(exe) else None,args=['--no-sandbox'])
        for t in ds:
            n=t.strip('/').replace('/','-') or 'home'; gop={}; anh=[]
            for ma,w,h in CO:
                c=b.new_context(viewport=dict(width=w,height=h),timezone_id='Asia/Ho_Chi_Minh',reduced_motion='reduce',has_touch=w<900); pg=c.new_page(); er=[]
                pg.on('pageerror',lambda e:er.append(str(e)[:160])); pg.route('**/*',M.h); pg.clock.install(time=M.fix/1000)
                pg.goto('https://minhtrichungkhoan.com.vn'+t); pg.clock.run_for(5000); pg.wait_for_timeout(350); pg.clock.run_for(2000)
                # hiện phần chỉ xuất hiện khi cuộn tới
                pg.evaluate("async()=>{for(let y=0;y<document.body.scrollHeight;y+=600){scrollTo(0,y);await new Promise(r=>requestAnimationFrame(r))}scrollTo(0,0)}"); pg.clock.run_for(1500); pg.wait_for_timeout(150)
                f=f'{RA}/{n}-{ma}.png'; pg.screenshot(path=f,full_page=True); anh.append(f)
                d=pg.evaluate(JS.replace('TOITHIEU','32'))
                for e in er: d['R'].append(['js','trang',e])
                for l,e,m in d['R']: gop.setdefault((l,e),[]).append((ma,m))
                for k,v,bo in(('co chu',d['co'],CHU),('bo goc',d['bk'],GOC),('khe',d['kc'],KHE)):
                    for x in v:
                        if round(x,2) not in bo and not (k=='co chu' and x>20): le[k][round(x,1)]+=1
                c.close()
            kq[t]=[dict(loi=l,nang=l in NANG,cho=e,o=v) for (l,e),v in gop.items()]
            for x in kq[t]: L[x['loi']]+=1
            nang=[x for x in kq[t] if x['nang']]
            print(f"\n{t}  nặng {len(nang)}, nhẹ {len(kq[t])-len(nang)}")
            for x in sorted(kq[t],key=lambda x:not x['nang'])[:int(os.environ.get('DONG','14'))]: print('  ','✗' if x['nang'] else '·',x['loi'],x['cho'],'|',','.join(o[0] for o in x['o']),'|',x['o'][0][1])
            ghep(anh,f'{RA}/bang-{n}.png')
        b.close()
    json.dump(kq,open(f'{RA}/bao-cao.json','w'),ensure_ascii=False,indent=1)
    print('\nTỔNG',dict(L)); print('Lệch thang (giá trị: số lần)',{k:dict(sorted(v.items())) for k,v in le.items()})
    return any(x['nang'] for v in kq.values() for x in v)
def ghep(fs,ra,cao=1800):
    from PIL import Image
    I=[Image.open(f).convert('RGB') for f in fs]; I=[i.crop((0,0,i.width,min(i.height,cao))) for i in I]
    c=Image.new('RGB',(sum(i.width+16 for i in I),max(i.height for i in I)),'#888'); x=0
    for i in I: c.paste(i,(x,0)); x+=i.width+16
    c.save(ra)
if __name__=='__main__': sys.exit(1 if main() else 0)
