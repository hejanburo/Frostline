// Android uygulaması köprüsü (android/). Tarayıcıda FrostNative yoktur: native.on=false, reklam ve satış kapalı kalır.
const N=window.FrostNative,wait=new Map(),ev={};let n=0;
export const native={on:!!N,
  call:(m,a='')=>new Promise((y,x)=>{if(!N)return x(Error('web'));const id='c'+ ++n;wait.set(id,[y,x]);N.call(id,m,a)}),
  when:(k,f)=>{(ev[k]||(ev[k]=[])).push(f)}};
if(N)window.__native={reply(id,ok,v){const w=wait.get(id);if(!w)return;wait.delete(id);ok?w[0](v):w[1](Error(v))},event(k,v){for(const f of ev[k]||[])f(v)},back:null};
// Reklamlar: ödüllü olanı oyuncu seçer; sürüş sonu reklamı yalnız sonuç ekranından çıkarken, en sık 3 dakikada bir
const GAP=180e3;let last=performance.now(),runs=0,busy=false;
export const ads={rewarded:false,interstitial:false,privacy:false,on:null,
  init(){if(!N)return;const f=s=>{Object.assign(ads,s);ads.on?.()};native.when('ads',f);native.call('ads').then(f)},
  ran(){runs++},
  async reward(){if(!ads.rewarded||busy)return false;busy=true;try{const ok=await native.call('rewarded')===true;if(ok)last=performance.now();return ok}catch{return false}finally{busy=false}},
  async between(){if(!ads.interstitial||busy||runs<2||performance.now()-last<GAP)return;busy=true;try{if(await native.call('interstitial')===true)last=performance.now()}catch{}finally{busy=false}}};
