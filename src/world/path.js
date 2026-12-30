// Parkur omurgası: x=X(d), y=Y(d), z=-d. Yön sınırlı olduğu için yol asla kendini kesmez,
// arazi ızgarası katlanmaz. Eğim ve yön ikinci derece filtreyle sürekli (C2'ye yakın).
import {rng,clamp,lerp} from '../core/util.js';
const s5=t=>t*t*t*(t*(t*6-15)+10),d5=t=>30*t*t*(t-1)*(t-1);// C2 sürekli geçiş ve türevi
// Hız treni omurgası. b=zemin taban çizgisi (arazi buna oturur), y=b+tepe profili (tırmanış/düşüş).
export class Path{
  constructor(seed,cfgAt,spanAt){this.r=rng(seed*7+11);this.cfgAt=cfgAt;this.spanAt=spanAt;this.X=[0];this.Y=[0];this.A=[0];this.G=[0];this.B=[0];this.base=0;
    this.va=0;this.vg=0;this.ta=0;this.tg=0;this.bg=0;this.next=50;this.el={d0:0,d1:18,h0:0,h1:0};this.up=true;this.rolls=[]}
  get end(){return this.base+this.X.length-1}
  // sıradaki tepe profili parçası; sahne sınırında (özellikle tünel ağzında) yere iner
  hill(p){const r=this.r,h=this.el.h1,c=this.cfgAt(p),sp=this.spanAt?.(p),nx=sp&&this.spanAt(sp.d1+1),amp=c.amp??16,sl=c.slope??1;const mk=(h1,L)=>this.el={d0:p,d1:p+Math.max(8,Math.round(L)),h0:h,h1};
    if(sp){const lim=sp.z.shell||nx.z.shell?0:Math.min(amp,nx.z.path.amp??16),left=sp.d1-p,need=Math.max(0,h-lim)*2.0/sl+14;if(left<need+34){if(h>lim+.5&&left>12)return mk(lim,Math.max(10,left-6));return mk(Math.min(h,lim),Math.max(8,left+(sp.z.shell||nx.z.shell?12:2)))}
      // düzlükte namlu takla (yalnız açık alanda, yerden yeterince yüksekte)
      if(!sp.z.shell&&h>8.5&&left>90+h*2.2&&p>240&&!this.up&&this.lastRoll!==sp.i&&r.chance(.5)){this.lastRoll=sp.i;const L=52;this.rolls.push({d0:p+3,d1:p+L-3,s:r.sign()});return mk(h-1.5,L)}}
    if(this.up){this.up=false;let d=Math.max(2,amp*r.range(.62,1)-h);if(sp)while(d>2&&p+d*2.35/sl+4+Math.max(0,h+d-(sp.z.shell||nx.z.shell?0:amp))*2/sl+50>sp.d1)d*=.8;return mk(h+d,d*2.35/sl+4)}
    if(h>amp*.45||r.chance(.3)){const lo=r.chance(.3)&&amp>8?amp*r.range(.2,.4):0;this.up=!(lo&&r.chance(.7));if(h-lo>1.2)return mk(lo,(h-lo)*1.95/sl+3)}
    this.up=true;return mk(h,r.range(10,24))}
  ensure(d){while(this.end<d+3){const i=this.X.length-1,p=this.end,c=this.cfgAt(p);
      if(p>=this.next){let s=this.r()<.5?-1:1;if(Math.abs(this.ta)>c.curve*.4)s=-Math.sign(this.ta);this.ta=s*c.curve*1.3*this.r.range(.45,1);
        const y=this.B[i];let g=this.r.range(-1,1)*.07;if(y>c.y+c.dy*.5)g=-.12;if(y<c.y-c.dy*.5)g=.12;if(Math.abs(y-c.y)>c.dy+4)g=clamp((c.y-y)/60,-.3,.3);this.tg=g;this.next=p+this.r.range(c.seg*.7,c.seg*1.4)}
      const w=c.stiff;this.va+=((this.ta-this.A[i])*w*w-2*w*this.va);this.vg+=((this.tg-this.bg)*w*w-2*w*this.vg);
      const a=this.A[i]+this.va;this.bg+=this.vg;const q=p+1;while(q>this.el.d1)this.hill(this.el.d1);const e=this.el,L=e.d1-e.d0,t=clamp((q-e.d0)/L),b=this.B[i]+this.bg;
      this.A.push(a);this.X.push(this.X[i]+a);this.B.push(b);this.Y.push(b+lerp(e.h0,e.h1,s5(t)));this.G.push(this.bg+(e.h1-e.h0)*d5(t)/L)}}
  prune(d){const n=Math.floor(d)-this.base;if(n>200){for(const k of['X','Y','A','G','B'])this[k].splice(0,n);this.base+=n;while(this.rolls.length&&this.rolls[0].d1<this.base)this.rolls.shift()}}
  at(d,o={}){this.ensure(d+7);d=Math.max(d,this.base);const q=d-this.base,i=Math.floor(q),t=q-i,j=i+1;const{X,Y,A,G,B}=this;
    // Hermite konum, doğrusal eğim
    const t2=t*t,t3=t2*t,h0=2*t3-3*t2+1,h1=t3-2*t2+t,h2=-2*t3+3*t2,h3=t3-t2;
    o.x=h0*X[i]+h1*A[i]+h2*X[j]+h3*A[j];o.y=h0*Y[i]+h1*G[i]+h2*Y[j]+h3*G[j];o.a=lerp(A[i],A[j],t);o.g=lerp(G[i],G[j],t);o.b=lerp(B[i],B[j],t);
    const S=n=>{const a=Math.max(0,n-6),b=Math.min(A.length-1,n+6);return(A[b]-A[a])/(b-a)};o.k=lerp(S(i),S(j),t);return o}
  roll(d){for(const r of this.rolls)if(d>r.d0&&d<r.d1)return r.s*Math.PI*2*s5((d-r.d0)/(r.d1-r.d0));return 0}
  rolling(a,b=a){return this.rolls.some(r=>b>r.d0&&a<r.d1)}
  // Yatay hız çarpanı: tepede yavaş, dipte hızlı (enerji korunumu yaklaşımı); eğimde d ekseni boyunca izdüşüm
  vk(d){const p=this.at(d,this._v||(this._v={}));return clamp(1.30-.024*(p.y-p.b),.74,1.3)/Math.pow(Math.hypot(1,p.g,p.a),.85)}
  // d'deki engel, L metre geriden göz hizasında görünüyor mu? (kör tepe arkasına engel konmaz)
  sees(d,L){const a=this.at(Math.max(this.base,d-L)).y+1.3,b=this.at(d).y+.9;for(let i=1;i<10;i++){const t=i/10;if(this.at(Math.max(this.base,d-L+L*t)).y>lerp(a,b,t)+.1)return false}return true}
  // Yol çerçevesi: sağ (r), yukarı (u), ileri (f). Viraj yatışı ve takla dahil.
  frame(d,o={}){const p=this.at(d,o),n=Math.hypot(p.a,1),L=Math.hypot(n,p.g);
    const fx=p.a/L,fy=p.g/L,fz=-1/L,q=-p.k*(this.cfgAt(d).bank??24),bank=1.0*Math.tanh(q)+this.roll(d),c=Math.cos(bank),s=Math.sin(bank);
    const rx=1/n,rz=p.a/n;// yatay sağ
    const ux=-rz*fy,uy=rz*fx-rx*fz,uz=rx*fy; // r × f
    o.f=[fx,fy,fz];o.r=[rx*c+ux*s,uy*s,rz*c+uz*s];o.u=[ux*c-rx*s,uy*c,uz*c-rz*s];o.bank=bank;o.ds=L;return o}
  point(d,u,h,o=[0,0,0]){const f=this.frame(d,this._f||(this._f={}));o[0]=f.x+f.r[0]*u+f.u[0]*h;o[1]=f.y+f.r[1]*u+f.u[1]*h;o[2]=-d+f.r[2]*u+f.u[2]*h;return o}
  // Yerçekimine hizalı nokta (tünel, bina ve destekler rayla birlikte yatmaz). fl: zemine göre
  level(d,u,h,fl,o=[0,0,0]){const p=this.at(d,this._l||(this._l={})),n=Math.hypot(p.a,1);o[0]=p.x+u/n;o[1]=(fl?p.b:p.y)+h;o[2]=-d+u*p.a/n;return o}
}
