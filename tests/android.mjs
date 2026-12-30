// CI: APK'yı sanal telefona kurar, WebView'a DevTools ile bağlanıp açılışı, reklam ve satış köprüsünü dener. Çıktılar out/
import {execFileSync as X} from 'node:child_process';import {writeFileSync,appendFileSync} from 'node:fs';
const PK='com.hejanburo.frostline.test',adb=(...a)=>X('adb',a,{maxBuffer:5e7}),sl=m=>new Promise(r=>setTimeout(r,m));
const log=(...a)=>{const s=Math.round((Date.now()-T0)/1e3)+'s '+a.map(x=>typeof x=='string'?x:JSON.stringify(x)).join(' ');console.log(s);appendFileSync('out/test.txt',s+'\n')};
const shot=n=>{try{writeFileSync(`out/${n}.png`,adb('exec-out','screencap','-p'))}catch(e){log('shot',e.message)}};
const top=()=>{const s=adb('shell','dumpsys','activity','activities').toString();return(s.match(/(?:topResumedActivity|ResumedActivity)[^\n]*/)||[''])[0].trim()};
writeFileSync('out/test.txt','');const T0=Date.now();
// Yazılımsal ekran kartı çok yavaştır: süre dolunca eldekiyle bitir
setTimeout(()=>{log('SÜRE DOLDU');shot('zaman-asimi');finish(1)},15*60e3);
const finish=b=>{try{const lc=adb('logcat','-d').toString();writeFileSync('out/logcat.txt',lc.split('\n').filter(l=>/frostline|chromium|AndroidRuntime|Ads|FATAL|Billing/i.test(l)).slice(-1500).join('\n'));ok('çökme yok',!/FATAL EXCEPTION[\s\S]{0,300}frostline/.test(lc))}catch(e){log(e.message)}log(bad||b?'HATA VAR':'hepsi tamam');process.exit(bad||b?1:0)};
let bad=0;const ok=(n,v,x='')=>{log(v?'OK ':'HATA',n,x);if(!v)bad++};
let ws,id=0;const wt=new Map();
async function connect(){for(let i=0;i<60;i++){try{const pid=adb('shell','pidof',PK).toString().trim();adb('forward','tcp:9333',`localabstract:webview_devtools_remote_${pid}`);const l=await(await fetch('http://127.0.0.1:9333/json')).json();const p=l.find(x=>x.url.includes('/www/index.html'));if(p){ws=new WebSocket(p.webSocketDebuggerUrl);await new Promise((y,n)=>{ws.onopen=y;ws.onerror=n});ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.method=='Runtime.exceptionThrown')log('EXC',m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);if(m.method=='Runtime.consoleAPICalled'&&/error|warning/.test(m.params.type))log('con',m.params.args.map(a=>a.value??a.description).join(' ').slice(0,300));wt.get(m.id)?.(m)};await cmd('Runtime.enable');return true}}catch{}await sl(2000)}return false}
const cmd=(method,params={},ms=120000)=>new Promise((y,n)=>{const i=++id,t=setTimeout(()=>{wt.delete(i);n(Error('timeout '+method))},ms);wt.set(i,m=>{clearTimeout(t);wt.delete(i);y(m.result)});ws.send(JSON.stringify({id:i,method,params}))});
const ev=async(s,ms)=>{const r=await cmd('Runtime.evaluate',{expression:`(async()=>{${s}})()`,awaitPromise:true,returnByValue:true},ms);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
const until=async(s,n=60,g=2000)=>{for(let i=0;i<n;i++){try{const v=await ev('return '+s);if(v)return v}catch{}await sl(g)}return null};
const DIE=`const G=FROST.game;await FROST.App.start('biome',0);window.__hold=1;for(let i=0;i<40;i++)G.update(.03);G.st.shards=12;G.p.hitK='stalker';G.p.dead='caught';G.die('caught');for(let i=0;i<420&&!G.over;i++)G.update(1/60);window.__hold=0;return G.over`;
try{
  adb('shell','wm','size','360x640');adb('shell','wm','density','160');
  adb('install','-r','out/Frostline-test.apk');adb('logcat','-c');adb('shell','am','start','-W','-n',PK+'/com.hejanburo.frostline.MainActivity');
  ok('WebView bağlantısı',await connect());await sl(3000);shot('1-acilis');
  ok('oyun açıldı',await until(`!!window.FROST&&document.getElementById('boot').classList.contains('off')`,150));await sl(1500);shot('2-menu');
  log('sayfa',await ev(`return{ua:navigator.userAgent,native:!!window.FrostNative,q:FROST.eng.qName,w:innerWidth,h:innerHeight,sat:getComputedStyle(document.documentElement).getPropertyValue('--sat')}`));
  const ads=await until(`(await import('./src/core/native.js')).ads.rewarded&&(await import('./src/core/native.js')).ads.interstitial`,40);log('reklam durumu',await ev(`const{ads}=await import('./src/core/native.js');return{r:ads.rewarded,i:ads.interstitial,p:ads.privacy}`));ok('test reklamları yüklendi',ads);
  log('mağaza',await ev(`const{native}=await import('./src/core/native.js');return Promise.race([native.call('products','["kor_1000"]').then(x=>x,e=>'cevap: '+e.message),new Promise(r=>setTimeout(()=>r('CEVAP YOK'),15000))])`));
  ok('sürüş ve yakalanma',await ev(DIE,400000));await sl(2500);shot('3-sonuc');
  log('düğmeler',await ev(`return[...document.querySelectorAll('.box [data-a]')].map(b=>b.dataset.a).join()`));
  if(ads){await ev(`document.querySelector('[data-a=adrev]').click()`);await sl(9000);const t=top();ok('ödüllü reklam açıldı',/AdActivity/.test(t),t);shot('4-odullu');await sl(35000);adb('shell','input','keyevent','4');await sl(4000);shot('5-odul-sonrasi');log('reklam sonrası',top(),await ev(`return{over:FROST.game.over,scr:FROST.ui.scr,adb:FROST.ui.adb,msg:document.querySelector('.pmsg')?.textContent}`).catch(e=>e.message))}
  if(/MainActivity/.test(top())){await ev(`FROST.App.menu()`);await sl(1000);adb('shell','input','keyevent','4');await sl(2500);ok('geri tuşu menüde uygulamadan çıkarır',!/frostline.*MainActivity/.test(top()),top())}
}catch(e){ok('test',false,e.stack)}
finish(0);
