// Kalıcı ilerleme (localStorage) + içerik verisi
const KEY='frostline.v1';
const D={shards:0,best:0,bestScore:0,unlocked:1,chapter:0,logs:[],relic:0,key:0,artifact:0,crystal:0,runs:0,dist:0,up:{magnet:0,shield:0,ghost:0,boost:0,slow:0,double:0},outfit:0,outfits:[0],mis:{},missions:{},set:{quality:'auto',lang:'tr',music:.7,sfx:1,shake:1,blur:1,free:false},tut:false};
export const S=structuredClone(D);
try{const s=JSON.parse(localStorage.getItem(KEY)||'{}');for(const k in s)if(k in S)S[k]=typeof S[k]=='object'&&!Array.isArray(S[k])?{...S[k],...s[k]}:s[k]}catch{}
export const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
export const wipe=()=>{const l=S.set;Object.assign(S,structuredClone(D));S.set=l;save()};
export const COST=[0,150,300,500,700,950,1200,1500,1800,2200,2600,3200];
export const UPC=l=>[80,180,350,600,1000][l];
