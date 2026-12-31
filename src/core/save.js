// Kalıcı ilerleme (localStorage) + içerik verisi
const KEY='frostline.v1';
const D={shards:0,best:0,bestScore:0,unlocked:1,chapter:0,logs:[],relic:0,key:0,artifact:0,crystal:0,runs:0,dist:0,up:{magnet:0,shield:0,ghost:0,boost:0,slow:0,brake:0,double:0},inv:{shield:0,lamp:0},shop:-1,mis:{},missions:{},cnt:{},set:{quality:'auto',lang:'tr',music:.7,sfx:1,shake:1,blur:1,free:false,fps:'auto',dbg:0},tour:false,paid:[]};
export const S=structuredClone(D);
try{const s=JSON.parse(localStorage.getItem(KEY)||'{}');for(const k in s)if(k in S)S[k]=typeof S[k]=='object'&&!Array.isArray(S[k])?{...S[k],...s[k]}:s[k]}catch{}
export const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));return true}catch{return false}};
// Sıfırlama, parayla alınmış bakiyeyi silmez
export const wipe=()=>{const{set,paid,shards,key}=S;Object.assign(S,structuredClone(D),{set,paid});if(paid.length)Object.assign(S,{shards,key});save()};
export const COST=[0,150,300,500,700,950,1200,1500,1800,2200,2600,3200];
// Bot ölçümü: dakikada ~145 taş. Örnek: Subway Surfers 500, 1000, 3000, 10000, 60000
export const UPC=l=>[750,1500,4500,12000,30000][l];
// Seviye toplam sürülen yoldan hesaplanır: 2. seviye 400 m, 3. seviye 1600 m, 4. seviye 3600 m...
export const level=()=>{const q=Math.sqrt(S.dist/400),n=Math.floor(q),a=n*n*400,b=(n+1)*(n+1)*400;return{n:n+1,k:(S.dist-a)/(b-a)}};
export const SHOP={key:3000,shield:900,lamp:600};
