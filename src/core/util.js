// Ortak matematik, tohumlu rastgelelik ve gürültü. Üç.js'e bağımlı değildir (test edilebilir).
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export const TAU=Math.PI*2;
export function rng(seed){let a=seed>>>0;const f=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};
  f.range=(a,b)=>a+(b-a)*f();f.int=(a,b)=>Math.floor(f.range(a,b+1));f.pick=l=>l[Math.floor(f()*l.length)];f.sign=()=>f()<.5?-1:1;f.chance=p=>f()<p;return f}
export const hash3=(x,y,z)=>{let h=(Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(z|0,1440662683))|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
export function noise2(x,y,s=0){const X=Math.floor(x),Y=Math.floor(y),f=x-X,g=y-Y,u=f*f*(3-2*f),v=g*g*(3-2*g);
  const a=hash3(X,Y,s),b=hash3(X+1,Y,s),c=hash3(X,Y+1,s),d=hash3(X+1,Y+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
export function noise3(x,y,z,s=0){const Z=Math.floor(z),f=z-Z,u=f*f*(3-2*f);const a=noise2(x,y,s+Z*57),b=noise2(x,y,s+(Z+1)*57);return a+(b-a)*u}
export function fbm2(x,y,o=4,s=0){let a=.5,r=0;for(let i=0;i<o;i++){r+=a*noise2(x,y,s+i*13);x=x*2.03+1.7;y=y*2.03+9.2;a*=.5}return r}
export function fbm3(x,y,z,o=3,s=0){let a=.5,r=0;for(let i=0;i<o;i++){r+=a*noise3(x,y,z,s+i*13);x*=2.03;y*=2.03;z*=2.03;a*=.5}return r}
export function ridge2(x,y,o=5,s=0){let a=.5,r=0,p=1;for(let i=0;i<o;i++){let n=1-Math.abs(noise2(x,y,s+i*13)*2-1);n*=n;r+=n*a*p;p=n;x=x*2.03+3.1;y=y*2.03+1.3;a*=.5}return r}
export const hex=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255].map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
