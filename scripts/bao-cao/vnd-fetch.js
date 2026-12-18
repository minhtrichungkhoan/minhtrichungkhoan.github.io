// Chạy trong trình duyệt tích hợp, trên trang https://mkw-v2.vndirect.com.vn/... (cùng nguồn gốc).
// Đặt D = ngày giao dịch (YYYY-MM-DD). Trả về JSON đầy đủ cho bản tin.
const D='__DATE__';const A='https://api-finfo.vndirect.com.vn/v4/';const j=u=>fetch(A+u).then(r=>r.json()).then(r=>r.data);
const prev=(await j(`trading_calendars?q=holiday:false~date:lt:${D}&sort=date:desc&size=1&fields=date`))[0].date;
const idx={};for(const c of ['VNINDEX','HNX','UPCOM']){idx[c]=(await j(`index_intraday_histories?sort=time:desc&q=code:${c}~tradingDate:${D}&size=1`))[0]||(await j(`index_intraday_latest?sort=time:desc&q=code:${c}&size=1`))[0];
 const p=(await j(`vnmarket_prices?q=code:${c}~date:lt:${D}&sort=date:desc&size=1&fields=close,date`))[0];const x=idx[c];idx[c]={last:x.last,prevClose:p&&p.close,high:x.high,low:x.low,up:x.advance,ref:x.noChange,dn:x.decline,vol:x.accumulatedVol,val:+x.accumulatedVal.toFixed(2),ptVal:+x.accumulatedPtVal.toFixed(2),time:x.time};}
const ser=async d=>{const s=await j(`index_intraday_histories?sort=time:asc&q=code:VNINDEX~tradingDate:${d}&fields=tradingDate_Time,accumulatedVal&size=100000`);const o={};for(const x of s){const h=x.tradingDate_Time.slice(11,13),m=+x.tradingDate_Time.slice(14,16);const t=h+':'+String(m-m%5).padStart(2,'0');o[t]=Math.round(x.accumulatedVal)}return o};
const liq={today:await ser(D),prev:await ser(prev)};
const fr0=await j(`foreigns?q=code:HNX,VNINDEX,UPCOM&sort=tradingDate:desc&size=60&fields=code,tradingDate,buyVal,sellVal,netVal,netVol`);const fr=fr0.map(x=>[x.code,x.tradingDate.slice(5),+(x.buyVal/1e9).toFixed(2),+(x.sellVal/1e9).toFixed(2),+(x.netVal/1e9).toFixed(2),+(x.netVol/1e6).toFixed(2)]);
const pe0=await j(`ratios?q=ratioCode:PRICE_TO_EARNINGS~code:VNINDEX&sort=reportDate:desc&size=260&fields=value,reportDate`);const pv=pe0.map(x=>x.value);const pe={last:pe0[0].reportDate,val:+pv[0].toFixed(2),min1Y:+Math.min(...pv).toFixed(2),max1Y:+Math.max(...pv).toFixed(2),minDate:pe0[pv.indexOf(Math.min(...pv))].reportDate};
JSON.stringify({D,prev,idx,liq,fr,pe})
