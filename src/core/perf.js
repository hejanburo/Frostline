// Telefonda hız testi: aynı sürüşü parçaları tek tek kapatarak ölçer, kasmanın kaynağı farktan okunur.
// Sonuç yalnız ekranda gösterilir, hiçbir yere gönderilmez.
import {S} from './save.js';import {World} from '../world/world.js';
export const VER='10';
// Gerçek sürüş kaydı: kare süreleri 1 ms'lik kutularda sayılır, sürüş bitince özeti telefonda saklanır
const LK='frostline.son';export function rideLog(eng){const H=new Uint32Array(251);let n=0,t=0,w=[0,''],z={},lo=9,hi=0,hot=0;return{
  add(ms,g){const k=Math.min(250,Math.round(ms));H[k]++;n++;t+=ms;const id=g.zoneId,q=z[id]||(z[id]=[0,0,0]);q[0]+=ms;q[1]++;if(ms>eng.gap*1.5)q[2]++;if(ms>w[0]&&n>30)w=[ms,id];lo=Math.min(lo,eng.lv);hi=Math.max(hi,eng.lv);hot=Math.max(hot,eng.hot||0)},
  ride(on){if(on)return;if(t>15000){let c=Math.max(1,n*.01),s=0,m=c;for(let i=250;i>=0&&m>0;i--){const k=Math.min(m,H[i]);s+=k*i;m-=k}const bad=Object.entries(z).filter(a=>a[1][1]>60).map(a=>[a[0],a[1][2]/a[1][1]]).sort((a,b)=>b[1]-a[1]).slice(0,3);
    try{localStorage.setItem(LK,JSON.stringify({v:VER,s:t/1000|0,fps:+(n*1000/t).toFixed(1),low:+(1000*c/s).toFixed(1),worst:[w[0]|0,w[1]],lo,hi,hot,q:eng.qName,bad:bad.map(a=>a[0]+' %'+(a[1]*100).toFixed(1))}))}catch{}H.fill(0);n=t=0;w=[0,''];z={};lo=9;hi=0;hot=0}}}}
const lastRide=tr=>{try{const r=JSON.parse(localStorage.getItem(LK));return r?[`${tr?'Son sürüş':'Last ride'} (v${r.v}, ${r.s} sn, ${r.q}): ${r.fps} fps, 1% low ${r.low}, ${tr?'en uzun':'longest'} ${r.worst[0]} ms (${r.worst[1]})`,`${tr?'Kademe':'Level'} ${r.lo}-${r.hi}, ${tr?'ısı':'heat'} ${r.hot}, ${tr?'takılan kareler':'late frames'}: ${r.bad.join(', ')}`]:[]}catch{return[]}};
const wait=ms=>new Promise(r=>setTimeout(r,ms)),SEC=5000;
export async function perfTest(App,eng,ui){
  const au=App.audio,g=App.game,tr=S.set.lang=='tr',lv=eng.lv,q=eng.q,sh=q.sh,out=[];if(App.bench||g.mode!='menu')return;
  let stop=0,rec=null,lp=performance.now(),draw=1,sim=1,n=0;const hid=()=>{if(document.hidden)stop=1};document.addEventListener('visibilitychange',hid);
  // Ayrıştırılan her adımda oyun ekranın verdiği her karede çalışır; hız kilidi ve uyum devre dışıdır
  App.bench={frame(t){const ms=t-lp;lp=t;const a=performance.now();if(sim)g.update(Math.min(ms,50)/1000);const b=performance.now();if(draw)eng.render(++n);const c=performance.now();ui.frame(g);if(rec&&ms>0){rec.ms.push(ms);rec.u+=b-a;rec.r+=c-b;rec.h+=performance.now()-c}}};
  const lab=document.createElement('div');lab.className='bench';
  try{
    au.start();await App.start('ride',0);ui.r.append(lab);g.intro=0;
    const hud=v=>ui.hud.classList.toggle('on',v),snd=v=>v?au.c?.resume():au.c?.suspend();
    const reset=()=>{eng.setLv(0);q.sh=sh;World.noCull=0;draw=sim=1;hud(true);snd(true)};
    const L=[['normal','normal',()=>{}],['ses kapalı','no sound',()=>snd(false)],['yazı kapalı','no text',()=>hud(false)],['düşük çözünürlük','low resolution',()=>{eng.dyn=.4;eng.view()}],['gölge kapalı','no shadows',()=>{q.sh=1e9}],['eleme kapalı','culling off',()=>{World.noCull=1}],['çizim kapalı','no drawing',()=>{draw=0}],['hepsi kapalı','all off',()=>{draw=sim=0;hud(false);snd(false)}],['normal (tekrar)','normal (again)',()=>{}]];
    for(let i=0;i<L.length&&!stop;i++){reset();L[i][2]();lab.textContent=(tr?'Hız testi ':'Speed test ')+(i+1)+'/'+L.length;await wait(1200);rec={ms:[],u:0,r:0,h:0};await wait(SEC);const R=rec;rec=null;if(stop)break;const m=R.ms.sort((a,b)=>a-b),k=m.length||1,sum=m.reduce((a,b)=>a+b,0),f=x=>(x/k).toFixed(1);
      if(m.length<3){out.push(L[i][tr?0:1]+': -');continue}
      out.push(`${L[i][tr?0:1]}: ${(k*1000/(sum||1)).toFixed(0)} fps, ${tr?'yavaş kare':'slow'} ${m[k*.95|0]?.toFixed(0)} ms, ${tr?'en uzun':'longest'} ${m[k-1]?.toFixed(0)} ms | ${f(R.u)}+${f(R.r)}+${f(R.h)}`)}
  }finally{q.sh=sh;World.noCull=0;eng.setLv(lv);document.removeEventListener('visibilitychange',hid);au.c?.resume();App.bench=null;lab.remove();App.menu()}
  if(stop)return ui.report(tr?'Test yarıda kaldı: bitene kadar oyundan çıkma ve ekranı kapatma.':'Test interrupted: keep the game open until it ends.');
  let gpu='?';try{const x=eng.r.getContext(),e=x.getExtension('WEBGL_debug_renderer_info');gpu=x.getParameter(e?e.UNMASKED_RENDERER_WEBGL:x.RENDERER)}catch{}
  const N=navigator,ua=N.userAgent,mod=(ua.match(/Android [^;)]*(; [^;)]+)?/)||[''])[0],cr=(ua.match(/Chrome\/(\d+)/)||[])[1];
  ui.report([`FROSTLINE v${VER}${/; wv\)/.test(ua)?' (app)':' (web)'}`,mod,`GPU: ${gpu}`,`CPU: ${N.hardwareConcurrency}, RAM: ${N.deviceMemory||'?'} GB, Chrome ${cr||'?'}`,`${tr?'Ekran':'Screen'}: ${innerWidth}x${innerHeight} @${devicePixelRatio}, ${Math.round(1000/eng.vs)} Hz`,`${tr?'Ayar':'Quality'}: ${S.set.quality}/${eng.qName}, ${eng.FW}x${eng.FH}, ${tr?'kademe':'level'} ${lv}`,`${tr?'Ses':'Audio'}: ${au.c?.sampleRate||'-'} Hz`,...lastRide(tr),'',...out].join('\n'))}
