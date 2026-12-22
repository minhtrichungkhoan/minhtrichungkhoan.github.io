/* Bản tin thị trường (bản tin livestream) — Minh Trí Chứng Khoán
   Nguồn: /data/tin-7-ngay.txt (tin nổi bật 7 ngày, tạo bằng scripts/livestream/tin_7_ngay.mjs; dự phòng /tin-noi-bat.txt), /data/sector-map.json (giá ngành), /data/summary.json (chỉ số),
          /data/ta.json (tín hiệu kỹ thuật), /data/lich-su-kien.json (lịch sự kiện),
          bao-cao.json (báo cáo ngành — tạo bằng scripts/livestream/bao_cao.mjs) */
(()=>{
const $=id=>document.getElementById(id);
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};

/* 20 ngành: cùng danh sách của bản đồ ngành trên trang chủ */
const SECT=[
 ['Ngân hàng','VCB BID CTG TCB MBB VPB ACB HDB STB SHB VIB TPB LPB MSB OCB EIB SSB NAB BAB ABB VAB BVB KLB SGB PGB NVB'],
 ['Chứng khoán','SSI VND VCI HCM SHS MBS VIX FTS BSI CTS VDS ORS AGR TVS BVS APS EVS DSC TCI SBS IVS PSI HBS'],
 ['Bất động sản','VHM VIC VRE NVL PDR DXG DIG KDH NLG NTL CEO HDC TCH HDG SCR QCG CRE HQC LDG DXS AGG TDH ITC NBB VPI SJS HPX IJC KHG TIG HAR DRH'],
 ['BĐS KCN','KBC IDC SZC BCM VGC PHR SIP LHG D2D TIP NTC SZL ITA'],
 ['Xây dựng','CTD HBC VCG CII FCN LCG HHV C4G HUT DPG HTN VNE SCG CTI TV2 PVX'],
 ['VLXD','HT1 BCC KSB VLB DHA BMP NTP PLC CVT VCS PTB'],
 ['Thép','HPG HSG NKG TLH POM SMC VGS TVN'],
 ['Dầu khí','GAS PLX PVD PVS BSR OIL PVC PVB PVO'],
 ['Điện nước','POW NT2 REE PC1 GEG GEX QTP PPC HND VSH SBA BWE TDM CHP TBC PGV GEE'],
 ['Hàng không','VJC HVN ACV SCS AST NCT SAS SGN'],
 ['Cảng biển','GMD HAH VSC PHP SGP VOS VTO PVT TCL STG CDN DVP SKG VTP'],
 ['Công nghệ VT','FPT CMG ELC ITD VGI CTR FOX SGT ICT ONE TTN HPT'],
 ['Bán lẻ','MWG PNJ FRT DGW PET HAX'],
 ['Tiêu dùng','VNM SAB MSN MCH KDC QNS SBT LSS BHN MML'],
 ['Nông nghiệp - Cao su','DBC HAG BAF PAN DPR GVR TRC HNG LTG'],
 ['Hóa chất - Phân bón','DGC DCM DPM CSV LAS BFC DDV VAF SFG'],
 ['Thủy sản','VHC ANV IDI FMC MPC CMX ACL ABT'],
 ['Dệt may','TCM MSH STK TNG GIL VGT ADS'],
 ['Dược','DHG IMP DBD DCL AMV TRA DVN DMC JVC OPC'],
 ['Bảo hiểm','BVH BMI MIG PVI PGI BIC VNR PTI ABI']].map(([n,c])=>[n,c.split(' ')]);
const XNK='Xuất nhập khẩu',MAC='Vĩ mô, thị trường',OTH='Doanh nghiệp khác',EVT='Lịch sự kiện',SIG='Tín hiệu kỹ thuật';
const ALIAS={'ngan hang':'Ngân hàng','chung khoan':'Chứng khoán','bat dong san':'Bất động sản','bds':'Bất động sản','bds kcn':'BĐS KCN','khu cong nghiep':'BĐS KCN','kcn':'BĐS KCN','xay dung':'Xây dựng','dau tu cong':'Xây dựng','vlxd':'VLXD','vat lieu xay dung':'VLXD','xi mang':'VLXD','thep':'Thép','dau khi':'Dầu khí','xang dau':'Dầu khí','dien':'Điện nước','dien nuoc':'Điện nước','nang luong':'Điện nước','hang khong':'Hàng không','san bay':'Hàng không','cang bien':'Cảng biển','van tai bien':'Cảng biển','logistics':'Cảng biển','cong nghe':'Công nghệ VT','cong nghe vt':'Công nghệ VT','vien thong':'Công nghệ VT','ban le':'Bán lẻ','tieu dung':'Tiêu dùng','thuc pham':'Tiêu dùng','do uong':'Tiêu dùng','nong nghiep':'Nông nghiệp - Cao su','cao su':'Nông nghiệp - Cao su','nong nghiep - cao su':'Nông nghiệp - Cao su','chan nuoi':'Nông nghiệp - Cao su','hoa chat':'Hóa chất - Phân bón','phan bon':'Hóa chất - Phân bón','hoa chat - phan bon':'Hóa chất - Phân bón','thuy san':'Thủy sản','det may':'Dệt may','duoc':'Dược','y te':'Dược','bao hiem':'Bảo hiểm',
 'vi mo':MAC,'vi mo, thi truong':MAC,'thi truong':MAC,'vi mo thi truong':MAC};
const nk=x=>String(x||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').trim();
const secOf=name=>{const a=ALIAS[nk(name)];if(a)return a;const h=SECT.find(([n])=>nk(n)===nk(name));return h?h[0]:null};
const C2S={};SECT.forEach(([n,cs])=>cs.forEach(c=>C2S[c]=n));
const esc=x=>String(x).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
const vn=(v,d=2)=>Number(v).toLocaleString('vi-VN',{minimumFractionDigits:d,maximumFractionDigits:d});
const sg=v=>v==null?'':(v>0?'+':'')+vn(v)+'%';
const cl=v=>v==null?'':v>0?'up':v<0?'dn':'fl';
const dmy=s=>String(s||'').slice(0,10).split('-').reverse().join('/');

let XN=null,KN=null,LV=null,SYMS=null,SECP='',SEC={},MKT=null,SECD='',BT=null,ND=null,RK={},EVA={},NEWS=[],RP=[],RPU='',SM=null,TA=null,EV=null,ORDER=[],CUR=null,CH={},MV={},IXR=[],EVF='',SIGV=3;
const nowVN=()=>new Date(Date.now()+7*3600e3);
const dk=s=>{const m=String(s).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m?Date.UTC(+m[3],m[2]-1,+m[1]):null};

const TIN_NGAY=7,EV_NGAY=20; /* số ngày hiện tin; số ngày tới hiện lịch sự kiện */
const parse=t=>{const out=[];const td=nowVN(),today=Date.UTC(td.getUTCFullYear(),td.getUTCMonth(),td.getUTCDate());
  for(const blk of t.split(/^\s*---\s*$/m)){const it={li:[],codes:[]};let last=null;
    for(let line of blk.split(/\r?\n/)){if(/^\s*#/.test(line))continue;const m=line.match(/^\s*([^:]{2,12}):\s*(.*)$/);const k=m?nk(m[1]):'';
      if(k==='ngay'){it.d=m[2].trim();last=null}else if(k==='tieu de'){it.t=m[2].trim();last=null}else if(k==='noi dung'){it.p=m[2].trim();last='p'}
      else if(k==='ma'){it.codes=m[2].toUpperCase().split(/[^A-Z0-9]+/).filter(c=>c.length===3);last=null}
      else if(k==='nguon'||k==='zalo'){last=null}
      else{const x=line.trim();if(!x)continue;if(/^[-•*+]\s*/.test(x))it.li.push(x.replace(/^[-•*+]\s*/,''));else if(last==='p')it.p+=' '+x}}
    if(!it.t)continue;const d=dk(it.d);if(d!=null&&(today-d)/864e5>=TIN_NGAY)continue;it.ts=d||0;it.isNew=d===today;out.push(it)}
  return out};
const classify=it=>{const parts=it.t.split(/\s+·\s+/);const pre=parts.length>1?parts[0].trim():'';
  if(/^[A-Z0-9]{3}$/.test(pre))return {s:C2S[pre]||OTH,code:pre};
  if(pre)return {s:secOf(pre)||MAC};
  if(it.codes.length===1)return {s:C2S[it.codes[0]]||OTH,code:it.codes[0]};
  return {s:MAC}};

/* giá trong phiên (data/live.json, máy chủ lấy từ DNSE khoảng 15 phút/lần): ghép vào chuỗi giá đóng cửa của bản đồ ngành */
const applyLive=lv=>{if(!SM||!SM.sectors||!lv)return;const days=SM.days||[];const last=days[days.length-1];
  const put=(arr,d,c)=>{if(!arr||!c)return;if(!last||d===last)arr[arr.length-1]=c;else if(d>last){arr.push(c);arr.shift()}};
  for(const s of SM.sectors)for(const r of s.s){const b=lv.st&&lv.st[r[0]];if(!b||!b.length)continue;const L=b[b.length-1];put(r[5],L[0],L[4])}
  const v=lv.idx&&lv.idx.VNINDEX;if(v&&SM.vni)put(SM.vni,v.d,v.c);
  const ld=v&&v.d;if(ld&&last&&ld>last){days.push(ld);days.shift()}};
/* biến động ngành phiên gần nhất, bình quân theo vốn hoá */
const sectorChg=()=>{CH={};MV={};const px={};if(!SM||!SM.sectors)return px;
  for(const s of SM.sectors){let w=0,a=0;const mv=[];
    for(const r of s.s){const c=r[5]||[];const L=c[c.length-1],P=c[c.length-2];if(!L||!P)continue;const ch=(L/P-1)*100;mv.push([r[0],L,ch]);px[r[0]]=ch;const cap=r[1]||0;if(cap>0){w+=cap;a+=cap*ch}}
    CH[s.n]=w>0?a/w:null;MV[s.n]=mv}
  return px};
let PX={};

/* tín hiệu kỹ thuật (cột của data/ta.json: c, ma20, ma50, ma200, rsi, macd, mx, vr, hi52, bo20, r20, val20, d, x50, x200) */
const SG=[['Bứt phá kèm khối lượng','Vượt đỉnh 20 phiên, khối lượng ≥ 1,5 lần TB20',a=>a[9]===1&&a[7]>=1.5,'vr',1],
  ['MACD cắt lên','Cắt lên đường tín hiệu trong 3 phiên gần nhất',a=>a[6]===1,'rsi',1],
  ['Giá cắt lên MA50','Phiên cuối đóng cửa vượt lên trên MA50',a=>a[13]===1,'r20',1],
  ['Giá cắt lên MA200','Phiên cuối đóng cửa vượt lên trên MA200',a=>a[14]===1,'r20',1],
  ['RSI quá bán','RSI (14) dưới 30',a=>a[4]!=null&&a[4]<30,'rsi',1],
  ['Giá thủng MA50','Phiên cuối đóng cửa xuống dưới MA50',a=>a[13]===-1,'r20',0],
  ['Giá thủng MA200','Phiên cuối đóng cửa xuống dưới MA200',a=>a[14]===-1,'r20',0],
  ['MACD cắt xuống','Cắt xuống đường tín hiệu trong 3 phiên gần nhất',a=>a[6]===-1,'rsi',0],
  ['RSI quá mua','RSI (14) trên 70',a=>a[4]!=null&&a[4]>70,'rsi',0]];
const taDate=()=>{const R=TA&&TA.rows||{};const ds=Object.values(R).map(r=>r[12]).filter(Boolean).sort();return ds.length?ds[ds.length-1]:null};
const sigCount=()=>{const d=taDate();if(!d)return null;let n=0;for(const a of Object.values(TA.rows))if(a[12]===d&&(a[11]??0)>=SIGV&&SG.slice(0,5).some(g=>g[2](a)))n++;return n};

/* lịch sự kiện: nhóm theo loại */
const EVK=[['dh','Đại hội cổ đông',x=>/dai hoi|dhcd|dhdcd/.test(x)],['tien','Cổ tức tiền',x=>/tien mat|bang tien/.test(x)],['cp','Cổ tức cổ phiếu, thưởng',x=>/co phieu/.test(x)&&!/phat hanh them|chao ban|rieng le/.test(x)],['ph','Phát hành, chào bán',x=>/phat hanh|chao ban|quyen mua/.test(x)]];
const evKind=e=>{const x=nk(e[2]+' '+e[3]);const k=EVK.find(k=>k[2](x));return k?k[0]:'khac'};
const evHet=()=>new Date(nowVN().getTime()+EV_NGAY*864e5).toISOString().slice(0,10);
const evList=()=>{if(!EV||!EV.items)return [];const td=nowVN().toISOString().slice(0,10),h=evHet();return EV.items.filter(e=>e[1]>=td&&e[1]<=h)};

/* bản tin cuối phiên (ban-tin/danh-sach.txt) và nhận định hôm nay (nhan-dinh.txt) của trang chủ */
const parseBlocks=t=>{const out=[];for(const blk of String(t||'').split(/^\s*---\s*$/m)){const it={li:[]};
  for(const line of blk.split(/\r?\n/)){if(/^\s*#/.test(line))continue;const m=line.match(/^\s*([^:]{2,12}):\s*(.*)$/);const k=m?nk(m[1]):'';
    if(k==='ngay')it.d=m[2].trim();else if(k==='tieu de')it.t=m[2].trim();else if(k==='anh')it.img=m[2].trim();else if(k==='ma chu y')it.codes=m[2].trim();
    else{const x=line.trim();if(/^[-•*+]\s*/.test(x))it.li.push(x.replace(/^[-•*+]\s*/,''))}}
  if(it.d||it.t||it.li.length)out.push(it)}return out};
/* thẻ tin trong lưới: bình thường chỉ hiện tiêu đề và 2 dòng đầu; nhấn vào thì phóng to, hiện hết nội dung; nhấn ra ngoài thì thu lại */
let ZO='',BIO=false,CURN='';
const zc=({k,cls,mt,t,sh,body,tail=''})=>{const on=body&&ZO===k;
  return `<article class="${cls} zc${on?' on':''}${body?'':' zn'}" data-k="${esc(k)}"><div class="mt">${mt}</div>${t?`<h3>${esc(t)}</h3>`:''}${sh?`<p class="zs">${esc(sh)}</p>`:''}${body?`<div class="zb">${body}</div>`:''}${tail}${body?`<button type="button" class="zt" aria-expanded="${!!on}">${on?'Thu gọn ▴':'Xem thêm ▾'}</button>`:''}</article>`};
const ul=a=>a&&a.length?`<ul>${a.map(l=>`<li>${esc(l)}</li>`).join('')}</ul>`:'';
/* ảnh bản tin: mặc định chỉ hiện phần đầu, có nút xem hết / thu gọn */
const anhHtml=b=>{const m=String(b.img||'').match(/^(\d{4}-\d\d-\d\d)\.png$/),u='/ban-tin/'+encodeURI(b.img);
  return `<div class="bi${BIO?' on':''}"><div class="bi-w"><img src="${u}" alt="Bản tin cuối phiên ${esc(b.d||'')}" loading="lazy"></div><div class="bi-b"><button type="button" class="bi-t" aria-expanded="${BIO}">${BIO?'Thu gọn ảnh ▴':'Xem hết ảnh ▾'}</button>${m?`<a href="/ban-tin/${m[1]}/" target="_blank" rel="noopener">Đọc bản chữ ↗</a>`:''}</div></div>`};
const blockHtml=(lab,b,img)=>!b?'':zc({k:lab,cls:'rpc blk',mt:lab+(b.d?' · '+esc(b.d):''),t:b.t,sh:b.li[0],body:ul(b.li)+(b.codes?`<p style="margin-top:8px"><b>Mã chú ý:</b> ${esc(b.codes)}</p>`:'')+(img&&b.img?anhHtml(b):'')});
/* ghi chú tần suất tự động cập nhật và thời điểm của dữ liệu đang hiển thị */
const hm=u=>{u=String(u||'');return u.length>=16?`${u.slice(11,16)} ${dmy(u.slice(0,10))}`:dmy(u)};
const lvTime=()=>{if(!LV||!LV.updated)return '';const t=new Date((LV.updated+7*3600)*1000);return `${String(t.getUTCHours()).padStart(2,'0')}:${String(t.getUTCMinutes()).padStart(2,'0')} ${String(t.getUTCDate()).padStart(2,'0')}/${String(t.getUTCMonth()+1).padStart(2,'0')}/${t.getUTCFullYear()}`};
const upd=(f,d)=>`<p class="upd"><span><i>⟳</i> Tự động cập nhật: ${f}</span>${d?`<span>Dữ liệu hiện tại: <b>${d}</b></span>`:''}</p>`;
const ty=v=>v==null?'–':(v>0?'+':'')+vn(v,1)+' tỷ';
/* dòng tiền ngành (data/sectors.json của mục Dòng tiền) */
const flowHtml=n=>{const x=SEC[n];if(!x)return '';const r=(l,v,c)=>`<b style="font-size:15px;font-weight:600">${l}</b><span></span><em class="${c||''}">${v}</em>`;
  return `<div class="sd"><h4>Dòng tiền ngành${SECD?' · '+dmy(SECD):''}${SECP?` <span style="color:var(--yel)">(tạm tính lúc ${SECP}, phiên chưa kết thúc)</span>`:''}</h4><div class="mv">${r('GTGD phiên',vn(x.v,0)+' tỷ')}${r('So với TB 20 phiên',vn(x.ratio,2)+' lần',x.ratio>=1.2?'up':x.ratio<=0.8?'dn':'')}${r('Tỷ trọng thị trường',vn(x.share,1)+'%')}${r('Khối ngoại 1 phiên',ty(x.f1),cl(x.f1))}${r('Khối ngoại 5 phiên',ty(x.f5),cl(x.f5))}${r('Khối ngoại 20 phiên',ty(x.f20),cl(x.f20))}</div>${x.top&&x.top.length?`<h4 style="margin-top:12px">Mã hút tiền nhất</h4><div class="mv">${x.top.slice(0,5).map(t=>`<b>${t.s}</b><span>${vn(t.v,1)} tỷ</span><em class="${cl(t.c)}">${sg(t.c)}</em>`).join('')}</div>`:''}</div>`};
/* khối ngoại toàn thị trường: cùng tệp và cách tính với mục Dòng tiền (data/khoi-ngoai.json) */
const mktHtml=()=>{if(!KN)return '';const u=String(KN.updated||''),part=KN.last&&u.slice(0,10)===KN.last&&u.slice(11,16)<'15:00'?u.slice(11,16):'';
  const row=k=>{const x=KN.per[k];if(!x)return '';const lab=k==1?'Phiên '+dmy(x.to).slice(0,5):`${k} phiên (${dmy(x.from).slice(0,5)}–${dmy(x.to).slice(0,5)})`;
    return `<b style="font-size:15px;font-weight:600">${lab}</b><span>${[x.miss&&x.miss.length?`thiếu ${x.miss.length} phiên`:'',x.tay&&x.tay.length?`${x.tay.length} phiên điền tay`:''].filter(Boolean).join(' · ')}</span><em class="${cl(x.net)}">${ty(x.net)}</em>`};
  return `<div class="sd"><h4>Khối ngoại toàn thị trường${part?` <span style="color:var(--yel)">(tạm tính lúc ${part}, phiên chưa kết thúc)</span>`:''}</h4><div class="mv">${row(1)}${row(5)}${row(20)}</div><p class="q0" style="margin:8px 0 0;font-size:12px">Cùng số liệu với mục Dòng tiền. Phiên điền tay lấy từ bản tin cuối phiên.</p></div>`};
/* ===== đánh giá chung từng ngành: tính tự động từ số liệu, theo quy tắc cố định ===== */
const med=a=>{const b=a.filter(x=>x!=null&&Number.isFinite(x)).sort((x,y)=>x-y);if(!b.length)return null;const m=b.length>>1;return b.length%2?b[m]:(b[m-1]+b[m])/2};
const calcEval=()=>{EVA={};if(!SM||!SM.sectors)return;const vni=SM.vni||[];const vr=k=>vni.length>k&&vni[vni.length-1-k]?(vni[vni.length-1]/vni[vni.length-1-k]-1)*100:null;
  const R0={r1:vr(1),r5:vr(5),r20:vr(20),r60:vr(60)};const tad=taDate();
  for(const s of SM.sectors){const ret=k=>{let w=0,a=0;for(const r of s.s){const c=r[5]||[];const L=c[c.length-1],P=c[c.length-1-k];if(!L||!P)continue;const cap=r[1]||0;if(cap>0){w+=cap;a+=cap*(L/P-1)*100}}return w>0?a/w:null};
    const e={n:s.s.length,r1:ret(1),r5:ret(5),r20:ret(20),r60:ret(60),vni:R0};
    let up=0,dn=0;const yo=[];let q=null;for(const r of s.s){if(r[4])q=r[4];const y=r[2],g=r[3];if(g==='lai'||(y!=null&&y>0))up++;else if(g==='lo'||g==='lolo'||(y!=null&&y<0))dn++;if(y!=null&&!g)yo.push(y)}
    Object.assign(e,{pUp:up,pDn:dn,pMed:med(yo),q});
    if(tad){let n=0,a50=0,a200=0;const rs=[];for(const r of s.s){const a=TA.rows[r[0]];if(!a||a[12]!==tad)continue;n++;if(a[2]>0)a50++;if(a[3]>0)a200++;if(a[4]!=null)rs.push(a[4])}
      if(n){e.ta=n;e.m50=a50/n*100;e.m200=a200/n*100;e.rsi=med(rs)}}
    e.pe=med(s.s.map(r=>RK[r[0]]?RK[r[0]][1]:null).filter(v=>v!=null&&v>0&&v<200));e.pb=med(s.s.map(r=>RK[r[0]]?RK[r[0]][2]:null).filter(v=>v!=null&&v>0));e.roe=med(s.s.map(r=>RK[r[0]]?RK[r[0]][3]:null));
    /* chấm điểm: xu hướng giá, so với VN-Index, độ rộng, lợi nhuận. why: [nhãn, nội dung, dấu +1/-1/0] */
    let sc=0;const why=[];const add=(l,t,v)=>{sc+=v;why.push([l,t,v])};
    if(e.r20!=null)add('Xu hướng 1 tháng',`${e.r20>0?'Tăng':'Giảm'} ${vn(Math.abs(e.r20),1)}% trong 20 phiên`,e.r20>0?1:-1);
    if(e.r60!=null)add('Xu hướng 3 tháng',`${e.r60>0?'Tăng':'Giảm'} ${vn(Math.abs(e.r60),1)}% trong 60 phiên`,e.r60>0?1:-1);
    if(e.r20!=null&&R0.r20!=null){const d=e.r20-R0.r20;add('So với VN-Index',Math.abs(d)>=1?`${d>0?'Mạnh':'Yếu'} hơn ${vn(Math.abs(d),1)} điểm % trong 1 tháng`:'Đi cùng nhịp thị trường',Math.abs(d)>=1?(d>0?1:-1):0)}
    if(e.m50!=null)add('Độ rộng',`${vn(e.m50,0)}% số mã nằm trên MA50`,e.m50>=60?1:e.m50<=40?-1:0);
    if(up+dn>=3)add(`Lợi nhuận ${q||'quý gần nhất'}`,`${up} mã tăng trưởng, ${dn} mã đi lùi so với cùng kỳ`,up>=dn*1.5?1:dn>=up*1.5?-1:0);
    const fx=SEC[s.n];if(fx){if(fx.ratio!=null&&!SECP)why.push(['Thanh khoản',`Bằng ${vn(fx.ratio,2)} lần trung bình 20 phiên`,null]);if(fx.f20!=null&&Math.abs(fx.f20)>=1)why.push(['Khối ngoại 20 phiên',`${fx.f20>0?'Mua':'Bán'} ròng ${vn(Math.abs(fx.f20),0)} tỷ`,null])}
    if(e.rsi!=null&&(e.rsi>=70||e.rsi<=30))why.push(['RSI trung vị',`${vn(e.rsi,0)}: ${e.rsi>=70?'vùng quá mua, dễ rung lắc':'vùng quá bán'}`,null]);
    e.sc=sc;e.lv=sc>=3?['Tích cực','up']:sc>=1?['Khá tích cực','up']:sc<=-3?['Tiêu cực','dn']:sc<=-1?['Kém tích cực','dn']:['Trung tính','fl'];e.why=why;EVA[s.n]=e}};
const evalHtml=n=>{const e=EVA[n];if(!e)return '';const f=v=>v==null?'–':sg(v);
  const cell=(l,v,c)=>`<div><small>${l}</small><b class="${c||''}">${v}</b></div>`;
  const ic=v=>v==null?'<i class="ei nf">i</i>':v>0?'<i class="ei up">▲</i>':v<0?'<i class="ei dn">▼</i>':'<i class="ei fl">●</i>';
  return `<article class="evc"><div class="evh"><span>ĐÁNH GIÁ CHUNG</span><span class="lvb ${e.lv[1]}">${e.lv[0]}</span><small>Điểm ${e.sc>0?'+':''}${e.sc}</small></div>
   <div class="evw">${e.why.map(([l,t,v])=>`<div class="${v==null?'k-nf':v>0?'k-up':v<0?'k-dn':'k-fl'}">${ic(v)}<span><small>${esc(l)}</small>${esc(t)}</span></div>`).join('')}</div>
   <div class="evm">${cell('1 phiên',f(e.r1),cl(e.r1))}${cell('1 tuần',f(e.r5),cl(e.r5))}${cell('1 tháng',f(e.r20),cl(e.r20))}${cell('3 tháng',f(e.r60),cl(e.r60))}${cell('VN-Index 1 tháng',f(e.vni.r20),cl(e.vni.r20))}${cell('Trên MA50',e.m50==null?'–':vn(e.m50,0)+'%')}${cell('Trên MA200',e.m200==null?'–':vn(e.m200,0)+'%')}${cell('P/E trung vị',e.pe==null?'–':vn(e.pe,1)+'x')}${cell('P/B trung vị',e.pb==null?'–':vn(e.pb,2)+'x')}${cell('ROE trung vị',e.roe==null?'–':vn(Math.abs(e.roe)<=1.5?e.roe*100:e.roe,1)+'%')}</div>
   <p class="evn">Tự động tính từ giá (bình quân theo vốn hoá ${e.n} mã), độ rộng, lợi nhuận quý. Tiêu chí ▲ cộng 1 điểm, ▼ trừ 1 điểm; ô ⓘ chỉ để tham khảo. Không phải khuyến nghị.</p></article>`};
const rankHtml=()=>{const L=Object.entries(EVA).filter(([,e])=>e.r20!=null).sort((a,b)=>b[1].r20-a[1].r20);if(!L.length)return '';
  return `<div class="sd"><h4>Sức mạnh ngành 1 tháng</h4><div class="mv">${L.map(([n,e])=>`<b style="font-size:15px">${esc(n)}</b><span class="lvs ${e.lv[1]}">${e.lv[0]}</span><em class="${cl(e.r20)}">${sg(e.r20)}</em>`).join('')}</div></div>`};

const tile=(n,i)=>{
  if(n===EVT){const w=evList().length;
    return `<button type="button" class="tl evt" data-i="${i}"><span class="bar" style="background:var(--pur)"></span><b>${EVT}</b><span class="ct">${EV?`<em>${w}</em> sự kiện trong ${EV_NGAY} ngày tới`:'Sẽ có sau lượt cập nhật số liệu'}</span></button>`}
  if(n===XNK){const L=XN&&XN.thang[XN.thang.length-1];const b=L?L.xk-L.nk:null;
    return `<button type="button" class="tl xnk" data-i="${i}"><span class="bar" style="background:var(--yel)"></span><b>${XNK}</b>${L?`<span class="ch ${cl(b)}" style="font-size:18px">T${L.t}: ${b>=0?'xuất siêu':'nhập siêu'} ${vn(Math.abs(b),2)} tỷ USD</span>`:''}<span class="ct">${L?`Lũy kế ${L.t} tháng: <em>${vn(L.lk_xk+L.lk_nk,2)}</em> tỷ USD`:'Chưa có số liệu'}</span></button>`}
  if(n===SIG){const c=sigCount();return `<button type="button" class="tl sig" data-i="${i}"><span class="bar" style="background:var(--acc)"></span><b>${SIG}</b><span class="ct">${c==null?'Sẽ có sau lượt cập nhật cuối phiên':`<em>${c}</em> mã có tín hiệu tích cực`}</span></button>`}
  const list=NEWS.filter(x=>x.s===n),ch=CH[n],isM=n===MAC,rp=RP.filter(x=>x.s===n).length;
  const col=ch==null?'transparent':ch>0?'var(--up)':ch<0?'var(--dn)':'var(--ref)';
  return `<button type="button" class="tl${isM?' mac':''}${list.length||rp?'':' zero'}" data-i="${i}"><span class="bar" style="background:${isM?'var(--yel)':col}"></span>${rp?'<span class="rp">Báo cáo</span>':''}<b>${esc(n)}</b>${!isM&&ch!=null?`<span class="ch ${cl(ch)}">${sg(ch)}</span>`:''}${EVA[n]?`<span class="lvt ${EVA[n].lv[1]}">${EVA[n].lv[0]}</span>`:''}<span class="ct">${list.length?`<em>${list.length}</em> tin nổi bật`:'Chưa có tin'}</span></button>`};
const drawHome=()=>{$('grid').innerHTML=ORDER.map(tile).join('')};

const head=(i,title,extra='')=>`<div class="dx"><button type="button" id="bk" aria-label="Đóng, về lưới">✕</button></div><div class="dh"><h2>${esc(title)}</h2>${extra}<span class="sp"></span><div class="nv"><button type="button" id="pv">← Trước</button><button type="button" id="nx">Sau →</button></div></div>`;
const newsHtml=list=>list.map(it=>zc({k:'tin:'+it.t,cls:'it',mt:`${it.isNew?'<span class="new">Mới</span>':''}<span>${esc(it.d||'')}</span>`,t:it.t,sh:it.p||it.li[0],body:(it.p?`<p>${esc(it.p)}</p>`:'')+ul(it.li),
  tail:it.codes.length?`<div class="cs">${it.codes.map(c=>`<span>${c}${PX[c]!=null?`<i class="${cl(PX[c])}">${sg(PX[c])}</i>`:''}</span>`).join('')}</div>`:''})).join('');
const rpHtml=list=>list.map(r=>zc({k:'bc:'+(r.t||r.d),cls:'rpc',mt:'BÁO CÁO NGÀNH'+(r.d?' · '+esc(r.d):''),t:r.t,sh:r.p||(r.li||[])[0],body:(r.p?`<p>${esc(r.p)}</p>`:'')+ul(r.li)})).join('');

const gc=(p,t)=>{try{window.goatcounter&&window.goatcounter.count&&window.goatcounter.count({path:p,title:t||p,event:true})}catch(e){}};
const drawDet=(i,keep)=>{const moi=CUR==null;if(CUR!==i){ZO='';BIO=false}CUR=i;CURN=ORDER[i];if(!keep)gc('bang-tin/'+nk(ORDER[i]).replace(/[^a-z0-9]+/g,'-'),'Bản tin: '+ORDER[i]);const n=ORDER[i];let html='';
  if(n===EVT){const L=evList();const cnt=k=>L.filter(e=>evKind(e)===k).length;
    const F=L.filter(e=>!EVF||evKind(e)===EVF);const by={};F.forEach(e=>(by[e[1]]||=[]).push(e));
    const W=['CN','T2','T3','T4','T5','T6','T7'];
    html=head(i,EVT,EV?`<span class="dt" style="color:var(--mute)">GDKHQ trong ${EV_NGAY} ngày tới, đến ${dmy(evHet())}</span>`:'')+
      (EV?upd('hằng ngày lúc 15h05, thứ 2–6',hm(EV.updated))+`<div class="chips" id="evf"><button type="button" data-k="" class="${EVF?'':'on'}">Tất cả (${L.length})</button>${[...EVK.map(k=>[k[0],k[1]]),['khac','Khác']].map(([k,t])=>`<button type="button" data-k="${k}" class="${EVF===k?'on':''}">${t} (${cnt(k)})</button>`).join('')}</div>`+
        (F.length?'<div class="evl">'+Object.entries(by).map(([d,es])=>`<div class="ev-d">${dmy(d)}<small>${W[new Date(d+'T00:00:00Z').getUTCDay()]} · ngày giao dịch không hưởng quyền</small></div>`+es.map(e=>`<div class="ev"><b>${e[0]}</b><span>${esc(e[2])}</span><em>${esc(e[3])}</em>${C2S[e[0]]?`<i>${C2S[e[0]]}</i>`:''}</div>`).join('')).join('')+'</div>':'<div class="em">Không có sự kiện trong khoảng này.</div>')
      :'<div class="em">Lịch sự kiện được tổng hợp tự động mỗi ngày sau lượt cập nhật số liệu (15h05 thứ 2–6). Dữ liệu sẽ có từ lượt cập nhật tới.</div>')}
  else if(n===XNK){html=head(i,XNK+(XN?' '+XN.nam:''),XN?`<span class="dt" style="color:var(--mute)">Cập nhật ${esc(XN.cap_nhat)}</span>`:'')+xnkHtml()}
  else if(n===SIG){const d=taDate();
    html=head(i,SIG,d?`<span class="dt" style="color:var(--mute)">Phiên ${dmy(d)}</span>`:'')+
      (d?upd('sau mỗi phiên lúc 15h05, thứ 2–6',`phiên ${dmy(d)}${TA&&TA.updated?' · tính lúc '+hm(TA.updated):''}`)+`<div class="chips" id="sgv">${[1,3,10,50].map(v=>`<button type="button" data-v="${v}" class="${SIGV===v?'on':''}">GTGD TB20 ≥ ${v} tỷ</button>`).join('')}</div><div class="sgg">${SG.map(([t,ds,f,mk,pos])=>{
        const L=Object.entries(TA.rows).filter(([,a])=>a[12]===d&&(a[11]??0)>=SIGV&&f(a)).sort((x,y)=>(y[1][11]||0)-(x[1][11]||0));
        const met=a=>mk==='vr'?'KL x'+vn(a[7],1):mk==='rsi'?'RSI '+vn(a[4],1):(a[10]>0?'+':'')+vn(a[10],1)+'% 20p';
        return `<div class="sg ${pos?'':'neg'}"><div class="sg-h"><b>${t}</b><em>${L.length}</em></div><p>${ds}</p><div class="sg-l">${L.length?L.slice(0,30).map(([s,a])=>`<span><b>${s}</b><small>${met(a)}</small></span>`).join('')+(L.length>30?`<i>+${L.length-30} mã</i>`:''):'<i>Không có mã</i>'}</div></div>`}).join('')}</div>`
      :'<div class="em">Tín hiệu kỹ thuật được tính sau lượt cập nhật cuối phiên (khoảng 15h40 thứ 2–6). Dữ liệu sẽ có từ lượt cập nhật tới.</div>')}
  else{const list=NEWS.filter(x=>x.s===n),rp=RP.filter(x=>x.s===n),ch=CH[n],mv=MV[n]||[];
    let side=(n!==MAC?flowHtml(n):mktHtml());
    if(n!==MAC&&mv.length){const s=[...mv].sort((a,b)=>b[2]-a[2]);const up=s.filter(x=>x[2]>0).slice(0,5),dn=s.filter(x=>x[2]<0).reverse().slice(0,5);
      const row=([c,L,v])=>`<b>${c}</b><span>${vn(L,0)}</span><em class="${cl(v)}">${sg(v)}</em>`;
      side+=`<div class="sd"><h4>Độ rộng ngành phiên gần nhất</h4><div class="mv"><b class="up">${mv.filter(x=>x[2]>0).length} tăng</b><span></span><em class="dn">${mv.filter(x=>x[2]<0).length} giảm</em></div></div>`+
        (up.length?`<div class="sd"><h4>Tăng mạnh nhất</h4><div class="mv">${up.map(row).join('')}</div></div>`:'')+(dn.length?`<div class="sd"><h4>Giảm mạnh nhất</h4><div class="mv">${dn.map(row).join('')}</div></div>`:'')}
    if(n===MAC)side+=rankHtml();if(n===MAC&&IXR.length)side+=`<div class="sd"><h4>Chỉ số phiên gần nhất</h4><div class="mv">${IXR.map(([k,x])=>`<b>${k}</b><span>${vn(x.c)}</span><em class="${cl(x.chp)}">${sg(x.chp)}</em>`).join('')}</div></div>`;
    html=head(i,n,n!==MAC&&ch!=null?`<span class="ch ${cl(ch)}">${sg(ch)}</span>`:'')+
      upd(`giá mỗi 15 phút trong phiên (9h00–14h45) ; chốt phiên, dòng tiền, đánh giá ngành${n===MAC?', khối ngoại':''} từ 15h05, thứ 2–6`,[lvTime()?'giá '+lvTime():(SM&&SM.updated?'giá '+hm(SM.updated):''),SECD?'dòng tiền phiên '+dmy(SECD):''].filter(Boolean).join(' · '))+`<div class="dg"><div class="nw">${n===MAC?blockHtml('NHẬN ĐỊNH HÔM NAY',ND)+blockHtml('BẢN TIN CUỐI PHIÊN',BT,1):''}${evalHtml(n)}${rpHtml(rp)}${list.length?newsHtml(list):`<div class="em">Chưa có thông tin nổi bật trong ${TIN_NGAY} ngày gần nhất.</div>`}</div><aside>${side}</aside></div>`}
  const ov=$('dov');$('det').innerHTML=html;$('det').setAttribute('aria-label',n);ov.hidden=false;document.documentElement.classList.add('dov-on');if(!keep)ov.scrollTop=0;if(moi)$('bk').focus({preventScroll:true});
  $('bk').onclick=back;$('pv').onclick=()=>drawDet((i-1+ORDER.length)%ORDER.length);$('nx').onclick=()=>drawDet((i+1)%ORDER.length);
  const ef=$('evf');if(ef)ef.onclick=e=>{const b=e.target.closest('button');if(b){EVF=b.dataset.k;drawDet(i)}};
  $('det').querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{const t=document.getElementById(b.dataset.go);if(t)t.scrollIntoView({behavior:'smooth',block:'start'})});
  $('det').querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>quick(b.dataset.q));
  const sv=$('sgv');if(sv)sv.onclick=e=>{const b=e.target.closest('button');if(b){SIGV=+b.dataset.v;drawDet(i)}}};
const back=()=>{const i=CUR;CUR=null;ZO='';BIO=false;$('dov').hidden=true;$('det').innerHTML='';document.documentElement.classList.remove('dov-on');drawHome();const b=$('grid').querySelector(`[data-i="${i}"]`);if(b)b.focus({preventScroll:true})};
/* mở / thu một thẻ tin tại chỗ */
const zoom=k=>{ZO=k;if(!k)BIO=false;$('det').querySelectorAll('.zc').forEach(a=>{const on=!!k&&a.dataset.k===k;a.classList.toggle('on',on);const b=a.querySelector('.zt');if(b){b.textContent=on?'Thu gọn ▴':'Xem thêm ▾';b.setAttribute('aria-expanded',on)}});anh(BIO)};
const anh=on=>{BIO=on;const w=$('det').querySelector('.bi');if(!w)return;w.classList.toggle('on',on);const b=w.querySelector('.bi-t');b.textContent=on?'Thu gọn ảnh ▴':'Xem hết ảnh ▾';b.setAttribute('aria-expanded',on)};
const hien=el=>{if(el&&el.getBoundingClientRect().top<0)el.scrollIntoView({block:'start'})};
const bamDet=e=>{if(e.target.id==='dov'){back();return}
  if(e.target.closest('.bi-t')){anh(!BIO);if(!BIO)hien($('det').querySelector('.bi'));return}
  const a=e.target.closest('.zc');
  if(a&&!a.classList.contains('zn')){if(!a.classList.contains('on')){if(e.target.closest('a'))return;zoom(a.dataset.k);hien(a)}else if(e.target.closest('.zt')){zoom('');hien(a)}return}
  if(ZO&&!e.target.closest('button,a'))zoom('')};


/* ===== tra nhanh mã (cho lúc khán giả hỏi) ===== */
const loadSyms=()=>SYMS?Promise.resolve(SYMS):getJ('/data/symbols.json').then(j=>(SYMS=j||{}));
const spark=bars=>{const c=bars.map(b=>b[4]).filter(Boolean);if(c.length<2)return '';const mn=Math.min(...c),mx=Math.max(...c),w=600,h=90;
  const pt=c.map((v,i)=>`${(i/(c.length-1)*w).toFixed(1)},${(h-4-(v-mn)/(mx-mn||1)*(h-8)).toFixed(1)}`).join(' ');const up=c[c.length-1]>=c[0];
  return `<svg class="sp" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polyline points="${pt}" fill="none" stroke="${up?'#059669':'#DC2626'}" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>`};
const quick=async code=>{code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length<3)return;gc('bang-tin/tra-nhanh/'+code,'Bản tin tra nhanh '+code);
  const qo=$('qo'),qc=$('qc');qc.innerHTML=`<div class="q0">Đang tải ${code}…</div>`;qo.hidden=false;
  const [px,sy,hs]=await Promise.all([getJ(`/data/px/${code}.json`),loadSyms(),getJ(`/data/hs/${code}.json`)]);
  let bars=(px&&px.bars||[]).slice(-120);const lb=LV&&LV.st&&LV.st[code];
  if(lb&&lb.length){for(const b of lb){const i=bars.findIndex(x=>x[0]===b[0]);if(i>=0)bars[i]=b;else if(!bars.length||b[0]>bars[bars.length-1][0])bars.push(b)}}
  const sym=sy&&sy[code];
  if(!bars.length&&!sym&&!RK[code]){qc.innerHTML=`<div class="qh"><div><div class="cd">${code}</div><div class="nm">Không tìm thấy mã này trong dữ liệu của trang.</div></div><span class="pr"></span><button type="button" class="x" id="qx" aria-label="Đóng">×</button></div>`;$('qx').onclick=closeQ;return}
  const L=bars[bars.length-1],P=bars[bars.length-2];const ch=L&&P?(L[4]/P[4]-1)*100:null;
  const sec=C2S[code];const r=RK[code];const a=TA&&TA.rows&&TA.rows[code];
  const pc=v=>v==null?'–':vn(Math.abs(v)<=1.5?v*100:v,1)+'%';
  const cell=(l,v,c)=>`<div><small>${l}</small><b class="${c||''}">${v}</b></div>`;
  const ret=k=>bars.length>k&&bars[bars.length-1-k]?(L[4]/bars[bars.length-1-k][4]-1)*100:null;
  /* tín hiệu kỹ thuật */
  let tags='';if(a){const t=[];const pos=(x,y)=>t.push(`<span class="${y?'p':'n'}">${x}</span>`);
    if(a[1]!=null)pos(a[1]>0?'Trên MA20':'Dưới MA20',a[1]>0);if(a[2]!=null)pos(a[2]>0?'Trên MA50':'Dưới MA50',a[2]>0);if(a[3]!=null)pos(a[3]>0?'Trên MA200':'Dưới MA200',a[3]>0);
    if(a[6]===1)pos('MACD vừa cắt lên',1);else if(a[6]===-1)pos('MACD vừa cắt xuống',0);else if(a[5]!=null)pos(a[5]>0?'MACD trên tín hiệu':'MACD dưới tín hiệu',a[5]>0);
    if(a[9]===1)pos('Vượt đỉnh 20 phiên',1);if(a[7]!=null&&a[7]>=1.5)pos(`KL gấp ${vn(a[7],1)} lần TB20`,1);
    if(a[4]!=null)t.push(`<span class="${a[4]>70?'n':a[4]<30?'p':''}">RSI ${vn(a[4],0)}${a[4]>70?' · quá mua':a[4]<30?' · quá bán':''}</span>`);
    if(a[8]!=null)t.push(`<span>Cách đỉnh 52 tuần ${vn(a[8],1)}%</span>`);
    tags=`<div class="qb"><h4>Tín hiệu kỹ thuật · phiên ${dmy(a[12])}</h4><div class="qs">${t.join('')}</div></div>`}
  const qf=x=>{const m=String(x||'').match(/Q(\d)\/(\d{2,4})/);return m?`Q${m[1]}/${m[2].length===2?'20'+m[2]:m[2]}`:''};
  const F=px&&px.fin;const qLab=qf(px&&px.ratios&&px.ratios.q)||qf(F&&F.q&&F.q[F.q.length-1]);
  const yoy=(a)=>a&&a.length>=5&&a[a.length-5]>0&&a[a.length-1]!=null?(a[a.length-1]/a[a.length-5]-1)*100:null;
  let kq='';if(F&&F.q&&F.np&&F.np.length){const n=F.np.length,last=F.np[n-1],rv=F.rev&&F.rev[n-1];const ttm=n>=4&&F.np.slice(-4).every(v=>v!=null)?F.np.slice(-4).reduce((a,b)=>a+b,0):null;
    const ty2=v=>v==null?'–':vn(v,0)+' tỷ';const yo=v=>v==null?'':`<small style="display:inline;margin-left:6px" class="${cl(v)}">${sg(v)} so cùng kỳ</small>`;
    const mx=Math.max(...F.np.map(v=>Math.abs(v||0)))||1;
    kq=`<div class="qb"><h4>Kết quả kinh doanh ${qf(F.q[n-1])}</h4><div class="qm" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div><small>${esc(F.revLabel||'Doanh thu')}</small><b>${ty2(rv)}</b>${yo(yoy(F.rev))}</div><div><small>LNST cổ đông mẹ</small><b class="${cl(last)}">${ty2(last)}</b>${yo(yoy(F.np))}</div></div>
      <div class="qq">${F.q.map((q,i)=>{const v=F.np[i];return `<div><i style="height:${Math.max(4,Math.abs(v||0)/mx*54)}px;background:${(v||0)>=0?'var(--acc)':'var(--dn)'}"></i><b>${v==null?'–':vn(v,0)}</b><small>${esc(q)}</small></div>`}).join('')}</div>${ttm!=null?`<p class="q0" style="margin:8px 0 0">LNST 4 quý gần nhất: <b style="color:var(--ink)">${vn(ttm,0)} tỷ</b></p>`:''}</div>`}
  const hf=hs&&hs.f;let kn='';const km=await getJ('/data/kn-ma.json');
  if(km&&km.rows&&km.w){const v3=km.rows[code]||[0,0,0];
    const cells=[1,5,20].map((k,i)=>{const w=km.w[k];if(!w)return '';const v=v3[i];return `<div><small>${k==1?'Phiên '+dmy(w[1]).slice(0,5):k+' phiên ('+dmy(w[0]).slice(0,5)+'–'+dmy(w[1]).slice(0,5)+')'}</small><b class="${cl(v)}">${v==null?'0 tỷ':(v>0?'+':'')+vn(v,1)+' tỷ'}</b></div>`}).join('');
    kn=`<div class="qb"><h4>Khối ngoại ròng</h4><div class="qm">${cells}</div><p class="q0" style="margin:8px 0 0;font-size:12px">Cùng số liệu và khoảng phiên với mục Dòng tiền.</p></div>`}
  const own=(hs&&hs.own||[]).filter(o=>o[1]!=null).sort((a,b)=>b[1]-a[1]).slice(0,3);
  const ow=own.length?`<div class="qb"><h4>Cổ đông lớn</h4><div class="qe" style="grid-template-columns:minmax(0,1fr) auto">${own.map(o=>`<span>${esc(o[0])}</span><b>${vn(o[1]*100,2)}%</b>`).join('')}</div></div>`:'';
  const hn=(hs&&hs.news||[]).slice(0,3);
  const news=NEWS.filter(x=>x.code===code||(x.codes||[]).includes(code)).slice(0,6);
  const evs=(EV&&EV.items||[]).filter(e=>e[0]===code);
  const rp=sec?RP.filter(x=>x.s===sec).slice(0,1):[];
  qc.innerHTML=`<div class="qh"><div><div class="cd">${code}</div><div class="nm">${sym&&sym.n?esc(sym.n)+' · ':''}${sym&&sym.ex?esc(sym.ex)+' · ':''}${sec?`<b>${esc(sec)}</b>`:''}</div></div>
     <div class="pr">${L?`<b>${vn(L[4],0)}</b><span class="${cl(ch)}">${sg(ch)}</span><small>${dmy(L[0])}${LV&&lb?' · giá trong phiên':''}</small>`:''}</div><button type="button" class="x" id="qx" aria-label="Đóng">×</button></div>
   <div class="qg"><div>
     <div class="qb"><h4>Diễn biến 120 phiên</h4>${spark(bars)}<div class="qm" style="margin-top:10px">${cell('1 tuần',sg(ret(5)),cl(ret(5)))}${cell('1 tháng',sg(ret(20)),cl(ret(20)))}${cell('3 tháng',sg(ret(60)),cl(ret(60)))}</div></div>
     <div class="qb"><h4>Định giá, hiệu quả${qLab?' · theo BCTC '+qLab:''}</h4><div class="qm">${cell('P/E',r&&r[1]>0?vn(r[1],1)+'x':'–')}${cell('P/B',r&&r[2]>0?vn(r[2],2)+'x':'–')}${cell('ROE',r?pc(r[3]):'–')}${cell('Biên LN ròng',r?pc(r[4]):'–')}${cell('Vốn hoá',r&&r[5]?vn(r[5],0)+' tỷ':'–')}${cell('KL phiên',L&&L[5]?vn(L[5],0):'–')}</div></div>
     ${kq}${tags}
   </div><div>
     <div class="qb"><h4>Tin liên quan (${TIN_NGAY} ngày)</h4>${news.length?`<div class="qn">${news.map(x=>`<div><small>${esc(x.d||'')}</small><b>${esc(x.t)}</b></div>`).join('')}</div>`:`<div class="q0">Không có tin nổi bật về mã này trong ${TIN_NGAY} ngày.</div>`}${hn.length?`<h4 style="margin-top:12px">Tin doanh nghiệp gần đây</h4><div class="qn">${hn.map(x=>`<div style="border-left-color:var(--pur)"><small>${dmy(x[0])}</small><b>${esc(x[1])}</b></div>`).join('')}</div>`:''}</div>${kn}${ow}
     <div class="qb"><h4>Sự kiện sắp tới</h4>${evs.length?`<div class="qe">${evs.map(e=>`<b>${dmy(e[1])}</b><span>${esc(e[2])}${e[3]&&e[3]!==e[2]?': '+esc(e[3]):''}</span>`).join('')}</div>`:'<div class="q0">Chưa có sự kiện trong 30 ngày tới.</div>'}</div>
     ${sec&&EVA[sec]?`<div class="qb"><h4>Ngành ${esc(sec)}</h4><div class="qs"><span class="${EVA[sec].lv[1]==='up'?'p':EVA[sec].lv[1]==='dn'?'n':''}">${EVA[sec].lv[0]}</span>${CH[sec]!=null?`<span class="${CH[sec]>0?'p':CH[sec]<0?'n':''}">Hôm nay ${sg(CH[sec])}</span>`:''}${EVA[sec].r20!=null?`<span>1 tháng ${sg(EVA[sec].r20)}</span>`:''}${rp.length?'<span>Có báo cáo ngành</span>':''}</div></div>`:''}
   </div></div>
   <div class="qf">${sec?`<button type="button" id="qsec">Mở ngành ${esc(sec)} →</button>`:''}<a class="bt" style="background:var(--card);border:1px solid var(--line);border-radius:10px;padding:8px 14px;font-weight:600;text-decoration:none" href="/tra-cuu/?ma=${code}" target="_blank" rel="noopener">Đồ thị đầy đủ ↗</a></div>
   <p class="ft" style="margin-top:10px">Tự động cập nhật: giá mỗi 15 phút trong phiên, chỉ số kỹ thuật và khối ngoại sau phiên, tài chính theo BCTC quý. Dữ liệu giá: ${L?dmy(L[0]):'–'}${LV&&lb&&lvTime()?' lúc '+lvTime().slice(0,5):''}. Số liệu tham khảo, không phải khuyến nghị mua/bán.</p>`;
  $('qx').onclick=closeQ;const bs=$('qsec');if(bs)bs.onclick=()=>{closeQ();const i=ORDER.indexOf(sec);if(i>=0)drawDet(i)}};
const closeQ=()=>{$('qo').hidden=true;$('qi').value=''};
/* ===== xuất nhập khẩu (xnk.json, số liệu Cục Thống kê, cập nhật tay hằng tháng) ===== */
const xnkHtml=()=>{if(!XN)return '<div class="em">Chưa có số liệu xuất nhập khẩu.</div>';const T=XN.thang,L=T[T.length-1],P=T[T.length-2];
  const u=v=>vn(v,2),bal=(x,m)=>x-m,bt=v=>`<b class="${cl(v)}">${v>=0?'Xuất siêu':'Nhập siêu'} ${u(Math.abs(v))}</b>`;
  const mom=(a,b)=>b?(a/b-1)*100:null;
  const card=(l,v,sub)=>`<div><small>${l}</small><b>${v}</b>${sub?`<i>${sub}</i>`:''}</div>`;
  const W=900,H=260,pad=34,bw=(W-pad*2)/T.length,mx=Math.max(...T.map(x=>Math.max(x.xk,x.nk)))*1.12;
  const y=v=>H-24-(v/mx)*(H-48);
  const bars=T.map((x,j)=>{const x0=pad+j*bw;const b=bal(x.xk,x.nk);return `<rect x="${x0+bw*.14}" y="${y(x.xk)}" width="${bw*.33}" height="${H-24-y(x.xk)}" rx="3" fill="#0E7490"><title>T${x.t}: xuất khẩu ${u(x.xk)} tỷ USD</title></rect><rect x="${x0+bw*.5}" y="${y(x.nk)}" width="${bw*.33}" height="${H-24-y(x.nk)}" rx="3" fill="#A78BFA"><title>T${x.t}: nhập khẩu ${u(x.nk)} tỷ USD</title></rect><text x="${x0+bw/2}" y="${H-8}" text-anchor="middle" fill="#55657D" font-size="13">T${x.t}</text><text x="${x0+bw/2}" y="${Math.min(y(x.xk),y(x.nk))-6}" text-anchor="middle" font-size="12" font-weight="700" fill="${b>=0?'#059669':'#DC2626'}">${b>=0?'+':''}${vn(b,1)}</text>`}).join('');
  const svg=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">${[0,.25,.5,.75,1].map(k=>`<line x1="${pad}" x2="${W-pad}" y1="${y(mx*k/1.12)}" y2="${y(mx*k/1.12)}" stroke="#DCE3EE" stroke-width="1"/>`).join('')}${bars}</svg>`;
  const rows=[...T].reverse().map(x=>{const b=bal(x.xk,x.nk),lb=bal(x.lk_xk,x.lk_nk);return `<tr><td>T${x.t}</td><td>${u(x.xk)}</td><td>${u(x.nk)}</td><td class="${cl(b)}">${b>0?'+':''}${u(b)}</td><td>${u(x.lk_xk)}</td><td>${u(x.lk_nk)}</td><td class="${cl(lb)}">${lb>0?'+':''}${u(lb)}</td><td>${x.tg_xk!=null?'+'+vn(x.tg_xk,1)+'%':'–'}</td><td>${x.tg_nk!=null?'+'+vn(x.tg_nk,1)+'%':'–'}</td></tr>`}).join('');
  const bL=bal(L.xk,L.nk),bY=bal(L.lk_xk,L.lk_nk);
  const sect=(id,t,body)=>`<div class="xb" id="${id}" style="margin-top:14px"><h4>${t}</h4>${body}</div>`;
  const pct=v=>v==null?'–':`<b class="${cl(v)}">${v>0?'+':''}${vn(v,1)}%</b>`;
  /* 4. mục tiêu và cùng kỳ */
  const M=XN.muc_tieu;const c25=T.map(x=>({t:x.t,x:x.tg_xk!=null?x.lk_xk/(1+x.tg_xk/100):null,m:x.tg_nk!=null?x.lk_nk/(1+x.tg_nk/100):null}));
  const lw=900,lh=240,lp=40,lmx=Math.max(...T.map(x=>Math.max(x.lk_xk,x.lk_nk)))*1.08,lx=j=>lp+j*(lw-lp*2)/Math.max(1,T.length-1),ly=v=>lh-26-(v/lmx)*(lh-46);
  const line=(arr,col,dash)=>`<polyline fill="none" stroke="${col}" stroke-width="3" ${dash?'stroke-dasharray="7 6"':''} points="${arr.map((v,j)=>v==null?'':`${lx(j).toFixed(1)},${ly(v).toFixed(1)}`).join(' ')}"/>`;
  const lsvg=`<svg viewBox="0 0 ${lw} ${lh}" style="width:100%;height:auto;display:block">${[0,.25,.5,.75,1].map(k=>`<line x1="${lp}" x2="${lw-lp}" y1="${ly(lmx*k/1.08)}" y2="${ly(lmx*k/1.08)}" stroke="#DCE3EE"/><text x="${lp-6}" y="${ly(lmx*k/1.08)+4}" text-anchor="end" font-size="11" fill="#55657D">${Math.round(lmx*k/1.08)}</text>`).join('')}${line(T.map(x=>x.lk_xk),'#0E7490')}${line(c25.map(x=>x.x),'#0E7490',1)}${line(T.map(x=>x.lk_nk),'#A78BFA')}${line(c25.map(x=>x.m),'#A78BFA',1)}${T.map((x,j)=>`<text x="${lx(j)}" y="${lh-8}" text-anchor="middle" font-size="12" fill="#55657D">T${x.t}</text>`).join('')}</svg>`;
  const s4=M?sect('xnk-mt',M.tg_xk?`So với mục tiêu và cùng kỳ năm trước`:`So với cùng kỳ năm trước`,`<div class="xm" style="grid-template-columns:repeat(${M.tg_xk?3:2},minmax(0,1fr))">${M.tg_xk?`<div><small>Mục tiêu xuất khẩu cả năm</small><b>Tăng ${esc(M.tg_xk)}</b><i>${esc(M.xk_can)} · ${esc(M.nguon)}</i></div>`:''}<div><small>Thực hiện ${L.t} tháng</small><b>${u(L.lk_xk)} tỷ USD</b><i class="up">${L.tg_xk!=null?'+'+vn(L.tg_xk,1)+'% so với cùng kỳ'+(M.tg_xk?', đã vượt mức cần đạt cả năm':''):''}</i></div><div><small>Cán cân ${L.t} tháng so với cùng kỳ</small><b class="${cl(bY)}">${bY>=0?'Xuất siêu':'Nhập siêu'} ${u(Math.abs(bY))}</b><i>Cùng kỳ năm trước: xuất siêu ${u(M.can_can_cung_ky)} tỷ USD</i></div></div>
    <h4 style="margin-top:14px">Lũy kế từ đầu năm (tỷ USD) <span class="lg"><i style="background:#0E7490"></i>Xuất khẩu <i style="background:#A78BFA"></i>Nhập khẩu · nét liền: ${XN.nam} · nét đứt: ${XN.nam-1}</span></h4>${lsvg}<p class="q0" style="font-size:12px;margin:6px 0 0">Đường ${XN.nam-1} suy ra từ số lũy kế ${XN.nam} và tốc độ tăng so với cùng kỳ.</p>`):'';
  /* 1. mặt hàng */
  const mh=(XN.mat_hang_xk||[]),mmx=Math.max(...mh.map(x=>x.gt),1);
  const s1=mh.length?sect('xnk-mh',`Mặt hàng xuất khẩu chủ lực · ${esc(XN.ky||'')}`,`<div class="xh">${mh.map(x=>`<div class="xr"><div class="xn"><b>${esc(x.ten)}</b>${x.gc?`<small>${esc(x.gc)}</small>`:''}</div><div class="xv"><span class="bw"><i style="width:${Math.max(2,x.gt/mmx*100)}%"></i></span><b>${u(x.gt)}</b>${pct(x.tg)}</div><div class="xc">${(x.ma||[]).map(c=>`<button type="button" data-q="${c}">${c}${PX[c]!=null?`<em class="${cl(PX[c])}">${sg(PX[c])}</em>`:''}</button>`).join('')}</div></div>`).join('')}</div>
    ${XN.mat_hang_nk&&XN.mat_hang_nk.length?`<h4 style="margin-top:14px">Mặt hàng nhập khẩu lớn</h4><div class="xm" style="grid-template-columns:repeat(auto-fill,minmax(170px,1fr))">${XN.mat_hang_nk.map(x=>`<div><small>${esc(x.ten)}</small><b>${u(x.gt)}</b><i>${x.tg!=null?(x.tg>0?'+':'')+vn(x.tg,1)+'% so với cùng kỳ':''}</i></div>`).join('')}</div>`:''}
    ${XN.nong_lam_thuy_san?`<p class="q0" style="margin:10px 0 0">Nông, lâm, thủy sản: xuất khẩu <b style="color:var(--ink)">${u(XN.nong_lam_thuy_san.xk)} tỷ USD</b> (+${vn(XN.nong_lam_thuy_san.tg,1)}%), nhập khẩu ${u(XN.nong_lam_thuy_san.nk)} tỷ USD (+${vn(XN.nong_lam_thuy_san.tg_nk,1)}%) · ${esc(XN.nong_lam_thuy_san.nguon)}</p>`:''}
    <p class="q0" style="font-size:12px;margin:6px 0 0">Đơn vị: tỷ USD, % so với cùng kỳ. Bấm mã để xem nhanh cổ phiếu (mã chỉ để tra cứu, không phải khuyến nghị).</p>`):'';
  /* 2. thị trường */
  const TT=XN.thi_truong;const cmx=TT?Math.max(...TT.can_can.map(x=>Math.abs(x.gt)),1):1;
  const s2=TT?sect('xnk-tt',`Thị trường · ${esc(XN.ky||'')}`,`<div class="xm" style="grid-template-columns:repeat(2,minmax(0,1fr));margin-bottom:12px"><div><small>Thị trường xuất khẩu lớn nhất</small><b>${esc(TT.xk_lon_nhat.ten)} · ${u(TT.xk_lon_nhat.gt)} tỷ USD</b></div><div><small>Thị trường nhập khẩu lớn nhất</small><b>${esc(TT.nk_lon_nhat.ten)} · ${u(TT.nk_lon_nhat.gt)} tỷ USD</b></div></div>
    <div class="xd">${TT.can_can.map(x=>{const w=Math.abs(x.gt)/cmx*50;return `<div class="xdr"><span>${esc(x.ten)}</span><div class="dv"><i style="${x.gt>=0?`left:50%;width:${w}%;background:#059669`:`right:50%;width:${w}%;background:#DC2626`}"></i></div><b class="${cl(x.gt)}">${x.gt>=0?'Xuất siêu':'Nhập siêu'} ${u(Math.abs(x.gt))}</b><small>${x.tg!=null?(x.tg>0?'+':'')+vn(x.tg,1)+'% so với cùng kỳ':''}</small></div>`}).join('')}</div>`):'';
  /* 3. khu vực */
  const K=XN.khu_vuc;const s3=K?sect('xnk-kv',`Khu vực kinh tế · ${esc(XN.ky||'')}`,`<div class="xkv"><div><h5>Trong nước</h5><p>Xuất khẩu <b>${u(K.xk_tn)}</b> ${pct(K.tg_xk_tn)}</p><p>Nhập khẩu <b>${u(K.nk_tn)}</b> ${pct(K.tg_nk_tn)}</p><p class="bl">Cán cân ${bt(K.xk_tn-K.nk_tn)}</p><p class="sh">Chiếm ${vn(K.xk_tn/(K.xk_tn+K.xk_fdi)*100,1)}% xuất khẩu</p></div><div><h5>Có vốn đầu tư nước ngoài (FDI, kể cả dầu thô)</h5><p>Xuất khẩu <b>${u(K.xk_fdi)}</b> ${pct(K.tg_xk_fdi)}</p><p>Nhập khẩu <b>${u(K.nk_fdi)}</b> ${pct(K.tg_nk_fdi)}</p><p class="bl">Cán cân ${bt(K.xk_fdi-K.nk_fdi)}</p><p class="sh">Chiếm ${vn(K.xk_fdi/(K.xk_tn+K.xk_fdi)*100,1)}% xuất khẩu</p></div></div><p class="q0" style="font-size:12px;margin:8px 0 0">Đơn vị: tỷ USD. Cán cân từng khu vực tính từ số xuất khẩu và nhập khẩu.</p>`):'';
  /* 5. lịch và Hải quan */
  const HQ=XN.hai_quan||[],LC=XN.lich||[];
  const s5=(HQ.length||LC.length)?sect('xnk-lc','Số liệu Hải quan theo kỳ nửa tháng và lịch công bố',`${HQ.length?`<div class="xm" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr))">${HQ.map(h=>{const b=h.xk-h.nk;return `<div><small>${esc(h.ky)}</small><b>XK ${u(h.xk)} · NK ${u(h.nk)}</b><i class="${cl(b)}">${b>=0?'Xuất siêu':'Nhập siêu'} ${u(Math.abs(b))} tỷ USD</i></div>`}).join('')}</div>`:''}${LC.length?`<div class="xl">${LC.map(x=>`<div><b>${esc(x.viec)}</b><span>${esc(x.khi)}</span></div>`).join('')}</div>`:''}`):'';
  /* 6. FDI */
  const F=XN.fdi;const tr=v=>v<1?vn(v*1000,1)+' triệu':u(v)+' tỷ';
  const fbar=(arr,col)=>{const mx=Math.max(...arr.map(x=>x.gt),.001);return `<div class="xfb">${arr.map(x=>`<div><span>${esc(x.ten)}</span><span class="bw"><i style="width:${Math.max(2,x.gt/mx*100)}%;background:${col}"></i></span><b>${tr(x.gt)}</b><small>${x.tt!=null?vn(x.tt,1)+'%':''}</small></div>`).join('')}</div>`};
  const s6=F?sect('xnk-fdi',`Vốn đầu tư trực tiếp nước ngoài (FDI) · ${esc(F.ky)}`,`<div class="xm" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">
    ${card('Tổng vốn đăng ký',u(F.tong_dk)+' tỷ USD',`<span class="up">+${vn(F.tg_tong_dk,1)}%</span> · cùng kỳ ${u(F.tong_dk_cung_ky)} tỷ USD`)}
    ${card('Cấp mới',u(F.cap_moi.gt)+' tỷ USD',`${vn(F.cap_moi.du_an,0)} dự án (+${vn(F.cap_moi.tg_da,1)}%) · vốn +${vn(F.cap_moi.tg,1)}%`)}
    ${card('Điều chỉnh tăng vốn',u(F.dieu_chinh.gt)+' tỷ USD',`${vn(F.dieu_chinh.luot,0)} lượt · +${vn(F.dieu_chinh.tg,1)}%`)}
    ${card('Góp vốn, mua cổ phần',u(F.gop_von.gt)+' tỷ USD',`${vn(F.gop_von.luot,0)} lượt · +${vn(F.gop_von.tg,1)}%`)}
    <div style="border-color:var(--yel)"><small>Vốn thực hiện (giải ngân)</small><b style="color:#059669">${u(F.thuc_hien.gt)} tỷ USD</b><i>+${vn(F.thuc_hien.tg,1)}% · cùng kỳ ${u(F.thuc_hien.cung_ky)} tỷ USD · ${esc(F.thuc_hien.gc)}</i></div></div>
    <p class="q0" style="font-size:13px;margin:8px 0 0">Góp vốn, mua cổ phần gồm ${vn(F.gop_von.tang_von_dl.luot,0)} lượt làm tăng vốn điều lệ (${u(F.gop_von.tang_von_dl.gt)} tỷ USD) và ${vn(F.gop_von.mua_cp.luot,0)} lượt mua lại cổ phần trong nước không tăng vốn điều lệ (${u(F.gop_von.mua_cp.gt)} tỷ USD).</p>
    <div class="xfg">
      <div><h5>Vốn thực hiện theo ngành</h5>${fbar(F.nganh_thuc_hien,'#059669')}</div>
      <div><h5>Vốn đăng ký theo ngành</h5>${fbar(F.nganh_dk,'#0E7490')}<p class="sh">${esc(F.nganh_dk_gc)}</p></div>
      <div><h5>Đối tác lớn (vốn cấp mới)</h5>${fbar(F.doi_tac_moi,'#D4AE5E')}<p class="sh">${esc(F.doi_tac_gc)}</p></div>
      ${F.dia_phuong?`<div><h5>Địa phương dẫn đầu (tổng vốn đăng ký)</h5>${fbar(F.dia_phuong,'#A78BFA')}</div>`:''}
      <div><h5>Góp vốn, mua cổ phần theo ngành</h5>${fbar(F.nganh_gop_von,'#EA580C')}</div>
      ${F.ra_nuoc_ngoai?`<div><h5>Việt Nam đầu tư ra nước ngoài</h5><p class="sh" style="margin:0 0 6px">Tổng <b style="color:var(--ink)">${u(F.ra_nuoc_ngoai.tong)} tỷ USD</b> (gấp ${vn(F.ra_nuoc_ngoai.lan_tong,1)} lần cùng kỳ): cấp mới ${F.ra_nuoc_ngoai.moi_da} dự án ${u(F.ra_nuoc_ngoai.moi)} tỷ USD; ${F.ra_nuoc_ngoai.dc_luot} lượt điều chỉnh ${u(F.ra_nuoc_ngoai.dc)} tỷ USD · ${F.ra_nuoc_ngoai.so_nuoc} quốc gia nhận vốn</p>${fbar(F.ra_nuoc_ngoai.nuoc,'#DC2626')}<p class="sh">${esc(F.ra_nuoc_ngoai.nganh)}</p></div>`:''}
    </div>
    <p class="q0" style="font-size:12px;margin:8px 0 0">Đơn vị: USD.</p>`):'';
  const nav=`<div class="chips xnav">${[['xnk-mt','Cùng kỳ'],['xnk-ct','Từng tháng'],['xnk-mh','Mặt hàng'],['xnk-tt','Thị trường'],['xnk-kv','Khu vực'],['xnk-fdi','FDI'],['xnk-lc','Hải quan, lịch công bố'],['xnk-bs','Bảng số liệu']].map(([id,t])=>`<button type="button" data-go="${id}">${t}</button>`).join('')}</div>`;
  return nav+`<div class="xg">
    <div class="xb"><h4>Tháng ${L.t}/${XN.nam}</h4><div class="xm">${card('Xuất khẩu',u(L.xk)+' tỷ USD',P?`${sg(mom(L.xk,P.xk))} so với tháng trước`:'')}${card('Nhập khẩu',u(L.nk)+' tỷ USD',P?`${sg(mom(L.nk,P.nk))} so với tháng trước`:'')}${card('Tổng kim ngạch',u(L.xk+L.nk)+' tỷ USD','')}<div><small>Cán cân thương mại</small>${bt(bL)}<i>tỷ USD</i></div></div></div>
    <div class="xb"><h4>Lũy kế ${L.t} tháng năm ${XN.nam}</h4><div class="xm">${card('Xuất khẩu',u(L.lk_xk)+' tỷ USD',L.tg_xk!=null?`+${vn(L.tg_xk,1)}% so với cùng kỳ`:'')}${card('Nhập khẩu',u(L.lk_nk)+' tỷ USD',L.tg_nk!=null?`+${vn(L.tg_nk,1)}% so với cùng kỳ`:'')}${card('Tổng kim ngạch',u(L.lk_xk+L.lk_nk)+' tỷ USD','')}<div><small>Cán cân thương mại</small>${bt(bY)}<i>tỷ USD</i></div></div></div>
  </div>
  ${s4}
  <div class="xb" id="xnk-ct" style="margin-top:14px"><h4>Kim ngạch từng tháng (tỷ USD) <span class="lg"><i style="background:#0E7490"></i>Xuất khẩu <i style="background:#A78BFA"></i>Nhập khẩu <span style="color:#059669">+ xuất siêu</span> / <span style="color:#DC2626">− nhập siêu</span></span></h4>${svg}</div>
  ${s1}${s2}${s3}${s6}${s5}
  <div class="xb" id="xnk-bs" style="margin-top:14px"><h4>Bảng số liệu (tỷ USD)</h4><div class="xtw"><table class="xt"><thead><tr><th>Tháng</th><th>Xuất khẩu</th><th>Nhập khẩu</th><th>Cán cân</th><th>XK lũy kế</th><th>NK lũy kế</th><th>Cán cân lũy kế</th><th>XK lũy kế so cùng kỳ</th><th>NK lũy kế so cùng kỳ</th></tr></thead><tbody>${rows}</tbody></table></div></div>
  <p class="ft">Nguồn: ${esc(XN.nguon)}${XN.nguon_chi_tiet?' '+esc(XN.nguon_chi_tiet):''}</p>`};
/* chữ chạy */
const drawTicker=()=>{const on=ls.get('ls-tk')==='1';$('tk').hidden=!on;document.body.classList.toggle('tk-on',on);$('tkb').textContent='Chữ chạy: '+(on?'Bật':'Tắt');if(!on)return;
  const parts=IXR.map(([k,x])=>`<span><b>${k}</b>${vn(x.c)} <i class="${cl(x.chp)}" style="font-style:normal">${sg(x.chp)}</i></span>`).concat(NEWS.slice(0,18).map(it=>`<span><b>●</b>${esc(it.t)}</span>`));
  const tr=$('tkr');tr.innerHTML=parts.join('');requestAnimationFrame(()=>{tr.style.animationDuration=Math.max(30,tr.scrollWidth/110)+'s'})};

const getJ=u=>fetch(u,{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
const loadRp=async()=>{RP=[];RPU='';const j=await getJ('bao-cao.json');if(!j)return;RPU=j.updated||'';
  RP=(j.items||[]).map(r=>Object.assign(r,{s:secOf(r.n)||r.n})).sort((a,b)=>(dk(b.d)||0)-(dk(a.d)||0))};const load=()=>Promise.all([
  fetch('/data/tin-7-ngay.txt',{cache:'no-cache'}).then(r=>r.ok?r.text():'').catch(()=>'').then(t=>t.trim()?t:fetch('/tin-noi-bat.txt',{cache:'no-cache'}).then(r=>r.ok?r.text():'').catch(()=>'')),
  getJ('/data/sector-map.json'),getJ('/data/summary.json'),getJ('/data/ta.json'),getJ('/data/lich-su-kien.json'),getJ('/data/rank.json'),getJ('/data/live.json'),getJ('/data/sectors.json'),getJ('/data/khoi-ngoai.json'),getJ('xnk.json'),
  fetch('/ban-tin/danh-sach.txt',{cache:'no-cache'}).then(r=>r.ok?r.text():'').catch(()=>''),
  fetch('/nhan-dinh.txt',{cache:'no-cache'}).then(r=>r.ok?r.text():'').catch(()=>''),loadRp()
]).then(([t,sm,su,ta,ev,rk,lv,sx,kn,xn,bt,nd])=>{
  XN=xn&&xn.thang&&xn.thang.length?xn:null;
  KN=kn&&kn.per?kn:null;
  SEC={};MKT=sx&&sx.mkt||null;SECD=sx&&sx.date||'';SECP='';{const u=String(sx&&sx.updated||'');if(SECD&&u.slice(0,10)===SECD&&u.slice(11,16)<'15:00')SECP=u.slice(11,16)}if(sx&&sx.sectors)for(const x of sx.sectors)SEC[x.name]=x;
  BT=parseBlocks(bt)[0]||null;ND=parseBlocks(nd)[0]||null;if(ND&&!ND.t&&!ND.li.length)ND=null;
  LV=lv;SM=sm;applyLive(lv);TA=ta;EV=ev;RK={};if(rk&&rk.groups)for(const rows of Object.values(rk.groups))for(const r of rows)RK[r[0]]=r;PX=sectorChg();calcEval();
  NEWS=parse(t).map(it=>Object.assign(it,classify(it))).sort((a,b)=>b.ts-a.ts);
  const names=SECT.map(x=>x[0]);const cnt=n=>NEWS.filter(x=>x.s===n).length+RP.filter(x=>x.s===n).length*2;
  const has=names.filter(n=>cnt(n)).sort((a,b)=>cnt(b)-cnt(a));
  ORDER=[MAC,EVT,SIG,XNK,...has];if(NEWS.some(x=>x.s===OTH))ORDER.push(OTH);ORDER.push(...names.filter(n=>!cnt(n)));
  const LB={VNINDEX:'VN-Index',VN30:'VN30',HNXINDEX:'HNX-Index',HNX:'HNX-Index',HNXIndex:'HNX-Index',UPCOM:'UPCoM',VN30F1M:'VN30F1M'};
  let note='';
  if(lv&&lv.idx&&Object.keys(lv.idx).length){IXR=Object.entries(lv.idx).filter(([k,x])=>x&&x.c).map(([k,x])=>[LB[k]||k,{c:x.c,chp:x.p?(x.c/x.p-1)*100:null,t:x.d}]);
    const t=new Date((lv.updated+7*3600)*1000);note=`Cập nhật ${String(t.getUTCHours()).padStart(2,'0')}:${String(t.getUTCMinutes()).padStart(2,'0')} ${dmy(IXR[0][1].t)}`}
  else{IXR=su&&su.idx?Object.entries(su.idx).filter(([k,x])=>x&&x.c).map(([k,x])=>[LB[k]||k,x]):[];const dd=IXR.length&&IXR[0][1].t;note=dd?`Đóng cửa ${dmy(dd)}`:''}
  $('ix').innerHTML=IXR.map(([k,x])=>`<div><small>${k}</small><b>${vn(x.c)}</b><span class="${cl(x.chp)}">${sg(x.chp)}</span></div>`).join('')+(note?`<div class="nt">${note}</div>`:'');
  drawTicker();
  /* mở thẳng một mục theo địa chỉ, ví dụ /ung-dung/livestream/#tin-hieu */
  if(!window.__hashDone){window.__hashDone=1;const H={'vi-mo':MAC,'lich-su-kien':EVT,'tin-hieu':SIG,'xuat-nhap-khau':XNK};const k=decodeURIComponent(location.hash.slice(1));const nm=H[k]||ORDER.find(n=>nk(n)===nk(k.replace(/-/g,' ')));if(nm&&ORDER.indexOf(nm)>=0){drawHome();drawDet(ORDER.indexOf(nm));return}}
  drawHome();if(CUR!=null){const k=CURN?ORDER.indexOf(CURN):CUR;if(k>=0){CUR=k;drawDet(k,true)}}});

function start(){
  const d=nowVN();const W=['Chủ nhật','Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7'];
  $('today').textContent=`${W[d.getUTCDay()]}, ${String(d.getUTCDate()).padStart(2,'0')}/${String(d.getUTCMonth()+1).padStart(2,'0')}/${d.getUTCFullYear()}`;
  $('grid').onclick=e=>{const b=e.target.closest('.tl');if(b)drawDet(+b.dataset.i)};
  $('dov').onclick=bamDet;
  $('rl').onclick=load;
  $('qf').onsubmit=e=>{e.preventDefault();quick($('qi').value);$('qi').blur()};
  $('qo').onclick=e=>{if(e.target.id==='qo')closeQ()};
  $('tkb').onclick=()=>{ls.set('ls-tk',ls.get('ls-tk')==='1'?'0':'1');drawTicker()};
  $('fs').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen()};
  document.addEventListener('keydown',e=>{const tg=e.target.tagName;if(!$('qo').hidden&&e.key==='Escape'){closeQ();return}if(e.key==='/'&&tg!=='INPUT'&&tg!=='TEXTAREA'){e.preventDefault();$('qi').focus();return}if(CUR==null||tg==='TEXTAREA'||tg==='INPUT'||!$('qo').hidden)return;if(e.key==='Escape'){if(ZO)zoom('');else back()}else if(e.key==='ArrowRight')drawDet((CUR+1)%ORDER.length);else if(e.key==='ArrowLeft')drawDet((CUR-1+ORDER.length)%ORDER.length)});
  load();
  /* trong giờ giao dịch tự tải lại số liệu mỗi 60 giây */
  setInterval(()=>{const d=nowVN(),wd=d.getUTCDay(),m=d.getUTCHours()*60+d.getUTCMinutes();if(wd>=1&&wd<=5&&m>=535&&m<=920&&!document.hidden)load()},60000);
}
start();
})();
