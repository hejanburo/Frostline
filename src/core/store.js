// Gerçek parayla satın alma. Fiyatı ve ödemeyi her zaman mağaza yönetir; oyun kart bilgisi görmez, fiyat yazmaz.
// Sağlayıcı: Android uygulamasında Play Billing köprüsü (android/…/Store.java), Trusted Web Activity içinde Digital Goods API. İkisi de useStore() için aynı dört işlevi verir.
import {S,save} from './save.js';import {native} from './native.js';
export const PACKS={kor_1000:{k:'shards',n:1000},kor_3500:{k:'shards',n:3500},kor_9000:{k:'shards',n:9000},anahtar_3:{k:'key',n:3},anahtar_10:{k:'key',n:10},anahtar_25:{k:'key',n:25}};
const PLAY='https://play.google.com/billing';
export const store={ready:false,price:{},busy:false,on:null};
let P=null;
// Teslim: aynı satın alma jetonu yalnız bir kez sayılır. Önce kaydedilir, sonra mağazada tüketilir; arada kapanırsa açılışta tamamlanır.
async function deliver(id,token){const p=PACKS[id];if(!p||!token)return false;const nw=!S.paid.includes(token);if(nw){S[p.k]+=p.n;S.paid.push(token);if(!save()){S[p.k]-=p.n;S.paid.pop();return false}}
  try{await P.consume(token)}catch(e){console.warn('consume',e)}return nw}
// s: list(ids)->[{id,price}], buy(id)->{token,done(ok)}|null (vazgeçildi), pending()->[{id,token}], consume(token)
export async function useStore(s){try{const l=await s.list(Object.keys(PACKS));P=s;store.price=Object.fromEntries(l.filter(x=>PACKS[x.id]&&x.price).map(x=>[x.id,x.price]));store.ready=Object.keys(store.price).length>0;await restore();store.on?.()}catch(e){store.ready=false;console.warn('store',e)}}
export async function restore(){if(!P)return;for(const x of await P.pending())await deliver(x.id,x.token)}
// 'ok' | 'cancel' | 'fail' | 'later' (ödeme onay bekliyor; onaylanınca restore teslim eder)
export async function purchase(id){if(!store.ready||store.busy||!store.price[id])return'fail';store.busy=true;try{const r=await P.buy(id);if(!r)return'cancel';if(r.later)return'later';const ok=await deliver(id,r.token);await r.done?.(ok);return ok?'ok':'fail'}catch(e){console.warn('buy',e);return'fail'}finally{store.busy=false}}
const play=g=>({
  list:async ids=>(await g.getDetails(ids)).map(d=>({id:d.itemId,price:new Intl.NumberFormat(S.set.lang,{style:'currency',currency:d.price.currency}).format(+d.price.value)})),
  buy:async id=>{const q=new PaymentRequest([{supportedMethods:PLAY,data:{sku:id}}],{total:{label:id,amount:{currency:'USD',value:'0'}}});let r;try{r=await q.show()}catch(e){if(e.name=='AbortError')return null;throw e}return{token:r.details.purchaseToken,done:ok=>r.complete(ok?'success':'fail')}},
  pending:async()=>(await g.listPurchases()).map(x=>({id:x.itemId,token:x.purchaseToken})),
  consume:t=>g.consume(t)});
const app={list:ids=>native.call('products',JSON.stringify(ids)),buy:async id=>{const r=await native.call('buy',id);return r=='pending'?{later:true}:r},pending:()=>native.call('pending'),consume:t=>native.call('consume',t)};
export async function initStore(){if(native.on){const go=async()=>{if(store.busy)return;if(!store.ready)return useStore(app);const n=S.paid.length;try{await restore()}catch(e){console.warn('restore',e)}if(S.paid.length!=n)store.on?.()};native.when('resume',go);native.when('store',go);return go()}
  if(!('getDigitalGoodsService'in window)||!window.PaymentRequest)return;try{await useStore(play(await window.getDigitalGoodsService(PLAY)))}catch{}}
