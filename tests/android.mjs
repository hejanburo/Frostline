// CI: APK'yı sanal telefona kurar, WebView'a DevTools ile bağlanıp açılışı, reklam ve satış köprüsünü dener. Çıktılar out/
import {execFileSync as X} from 'node:child_process';import {writeFileSync,appendFileSync} from 'node:fs';
const PK='com.hejanburo.frostline.test',adb=(...a)=>X('adb',a,{maxBuffer:5e7}),sl=m=>new Promise(r=>setTimeout(r,m));
const log=(...a)=>{const s=Math.round((Date.now()-T0)/1e3)+'s '+a.map(x=>typeof x=='string'?x:JSON.stringify(x)).join(' ');console.log(s);appendFileSync('out/test.txt',s+'\n')};
const shot=n=>{try{writeFileSync(`out/${n}.png`,adb('exec-out','screencap','-p'))}catch(e){log('shot',e.message)}};
const top=()=>{const s=adb('shell','dumpsys','activity','activities').toString();return(s.match(/(?:topResumedActivity|ResumedActivity)[^\n]*/)||[''])[0].trim()};
writeFileSync('out/test.txt','');let phase2=false;const T0=Date.now();
// Yazılımsal ekran kartı çok yavaştır: süre dolunca eldekiyle bitir
setTimeout(()=>{log('SÜRE DOLDU');finish(phase2?0:1)},9*60e3);
const finish=b=>{try{const lc=adb('logcat','-d').toString();writeFileSync('out/logcat.txt',lc.split('\n').filter(l=>/frostline|chromium|AndroidRuntime|Ads|FATAL|Billing|ANR in|Reason:/i.test(l)).slice(-1500).join('\n'));ok('çökme yok',!/FATAL EXCEPTION[\s\S]{0,300}frostline/.test(lc))}catch(e){log(e.message)}log(bad||b?'HATA VAR':'hepsi tamam');process.exit(bad||b?1:0)};
let bad=0;const ok=(n,v,x='')=>{log(v?'OK ':'HATA',n,x);if(!v)bad++};
let ws,id=0;const wt=new Map();
async function connect(){for(let i=0;i<60;i++){try{const pid=adb('shell','pidof',PK).toString().trim();adb('forward','tcp:9333',`localabstract:webview_devtools_remote_${pid}`);const l=await(await fetch('http://127.0.0.1:9333/json')).json();const p=l.find(x=>x.url.includes('/www/index.html'));if(p){ws=new WebSocket(p.webSocketDebuggerUrl);await new Promise((y,n)=>{ws.onopen=y;ws.onerror=n});ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.method=='Runtime.exceptionThrown')log('EXC',m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);if(m.method=='Runtime.consoleAPICalled'&&/error|warning/.test(m.params.type))log('con',m.params.args.map(a=>a.value??a.description).join(' ').slice(0,300));wt.get(m.id)?.(m)};await cmd('Runtime.enable');return true}}catch{}await sl(2000)}return false}
const cmd=(method,params={},ms=120000)=>new Promise((y,n)=>{const i=++id,t=setTimeout(()=>{wt.delete(i);n(Error('timeout '+method))},ms);wt.set(i,m=>{clearTimeout(t);wt.delete(i);y(m.result)});ws.send(JSON.stringify({id:i,method,params}))});
const ev=async(s,ms)=>{const r=await cmd('Runtime.evaluate',{expression:`(async()=>{${s}})()`,awaitPromise:true,returnByValue:true},ms);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
const until=async(s,n=60,g=2000)=>{for(let i=0;i<n;i++){try{const v=await ev('return '+s);if(v)return v}catch{}await sl(g)}return null};
// Zayıf sanal telefonda sistemin kendi ana ekranı takılıp dokunuşları yutan bir pencere açar
const calm=()=>{try{adb('shell','am','force-stop','com.google.android.apps.nexuslauncher')}catch{}};
const N="const n=await import('/www/src/core/native.js');";
try{
  adb('shell','wm','size','360x640');adb('shell','wm','density','160');adb('shell','settings','put','secure','immersive_mode_confirmations','confirmed');adb('shell','settings','put','global','hide_error_dialogs','1');adb('install','-r','out/Frostline-test.apk');adb('logcat','-c');
  const go=()=>adb('shell','am','start','-W','-n',PK+'/com.hejanburo.frostline.MainActivity');go();
  ok('WebView bağlantısı',await connect());
  // 1) Köprü: ekran kartı olmayan sanal telefon 3B sahnede kapanabildiği için aynı uygulama içinde boş sayfada denenir
  await cmd('Page.navigate',{url:'https://appassets.androidplatform.net/www/css/style.css'});await sl(4000);
  ok('köprü',await until(`!!window.FrostNative`,20));await ev(N+`window.R={};n.ads.init();return 1`);
  const ads=await until(`(await import('/www/src/core/native.js')).ads.rewarded&&(await import('/www/src/core/native.js')).ads.interstitial`,60);ok('test reklamları yüklendi',ads);
  log('mağaza',await ev(N+`return Promise.race([n.native.call('products','["kor_1000"]').then(x=>x,e=>'cevap: '+e.message),new Promise(r=>setTimeout(()=>r('CEVAP YOK'),15000))])`));
  if(ads)for(const[k,f]of[['interstitial','geçiş reklamı'],['rewarded','ödüllü reklam']]){
    await ev(N+`n.native.call('${k}').then(v=>R.${k}=v,e=>R.${k}='hata '+e.message);return 1`);
    let t='';for(let i=0;i<20&&!/AdActivity/.test(t);i++){await sl(1500);t=top()}ok(f+' açıldı',/AdActivity/.test(t),t);calm();await sl(5000);shot('3-'+k);
    await sl(k=='rewarded'?40000:8000);calm();await sl(1000);shot('4-'+k);for(let i=0;i<3&&/AdActivity/.test(top());i++){adb('shell','input','keyevent','4');await sl(3000)}
    for(const x of['335','25'])if(/AdActivity/.test(top())){adb('shell','input','tap',x,'25');await sl(3000)}
    ok(f+' kapandı',!/AdActivity/.test(top()),top());await sl(2000);const v=await ev(`return R.${k}??null`,30000).catch(e=>e.message);ok(f+' oyuna sonuç verdi',v===true,v)}
  calm();await sl(1000);await ev(`__native.back=()=>{window.BK=1;return true};return 1`);adb('shell','input','keyevent','4');await sl(2500);ok('geri tuşu oyuna ulaşır',await ev('return window.BK===1')&&/MainActivity/.test(top()),top());
  await ev(`__native.back=null;return 1`);adb('shell','input','keyevent','4');await sl(3000);ok('geri tuşu gerekince çıkarır',!/frostline.*MainActivity/.test(top()),top());
  // 2) Oyunun kendisi açılır mı
  writeFileSync('out/logcat.txt',adb('logcat','-d').toString().split('\n').filter(l=>/frostline|AndroidRuntime|FATAL|Billing|ANR in|Reason:/i.test(l)).join('\n'));phase2=true;adb('shell','am','force-stop',PK);await sl(1500);go();ok('yeniden bağlantı',await connect());
  // Bu adım bilgi içindir: yazılımsal çizimde sanal telefon bazen kendi kapanır
  log('oyun menüsü açıldı mı',await until(`!!window.FROST&&document.getElementById('boot').classList.contains('off')`,200));await ev('window.__hold=1').catch(()=>{});await sl(1500);shot('2-menu');
}catch(e){ok('test',false,e.stack)}
finish(0);
