// Parkur omurgası: x=X(d), y=Y(d), z=-d. Yön sınırlı olduğu için yol asla kendini kesmez,
// arazi ızgarası katlanmaz. Eğim ve yön ikinci derece filtreyle sürekli (C2'ye yakın).
import {rng,clamp,lerp} from '../core/util.js';
export class Path{
  constructor(seed,cfgAt){this.r=rng(seed*7+11);this.cfgAt=cfgAt;this.X=[0];this.Y=[0];this.A=[0];this.G=[0];this.base=0;
    this.va=0;this.vg=0;this.ta=0;this.tg=0;this.next=60;this.flat=[]}
  get end(){return this.base+this.X.length-1}
  // [a,b] aralığını düzleştir (boss, geçit, araç geçişi)
  calm(a,b){this.flat.push([a,b])}
  ensure(d){while(this.end<d+3){const i=this.X.length-1,p=this.end,c=this.cfgAt(p);
      if(p>=this.next){const calm=this.flat.some(f=>p>f[0]&&p<f[1]);
        const k=calm?.15:1;let s=this.r()<.5?-1:1;if(Math.abs(this.ta)>c.curve*.5)s=-Math.sign(this.ta);
        this.ta=s*c.curve*this.r.range(.35,1)*k;
        const y=this.Y[i];let g=this.r.range(-1,1)*c.hill*k;if(y>c.y+c.dy)g=-Math.abs(g)-c.hill*.35;if(y<c.y-c.dy)g=Math.abs(g)+c.hill*.35;this.tg=g;
        this.next=p+this.r.range(c.seg*.7,c.seg*1.4)}
      const w=c.stiff;this.va+=((this.ta-this.A[i])*w*w-2*w*this.va);this.vg+=((this.tg-this.G[i])*w*w-2*w*this.vg);
      const a=this.A[i]+this.va,g=this.G[i]+this.vg;this.A.push(a);this.G.push(g);this.X.push(this.X[i]+a);this.Y.push(this.Y[i]+g)}}
  prune(d){const n=Math.floor(d)-this.base;if(n>200){for(const k of['X','Y','A','G'])this[k].splice(0,n);this.base+=n}}
  at(d,o={}){this.ensure(d);d=Math.max(d,this.base);const q=d-this.base,i=Math.floor(q),t=q-i,j=i+1;const{X,Y,A,G}=this;
    // Hermite konum, doğrusal eğim
    const t2=t*t,t3=t2*t,h0=2*t3-3*t2+1,h1=t3-2*t2+t,h2=-2*t3+3*t2,h3=t3-t2;
    o.x=h0*X[i]+h1*A[i]+h2*X[j]+h3*A[j];o.y=h0*Y[i]+h1*G[i]+h2*Y[j]+h3*G[j];o.a=lerp(A[i],A[j],t);o.g=lerp(G[i],G[j],t);
    const i0=Math.max(0,i-3),i1=Math.min(X.length-1,i+4);o.k=(A[i1]-A[i0])/(i1-i0);return o}
  // Yol çerçevesi: sağ (r), yukarı (u), ileri (f). Virajda yatırma dahil.
  frame(d,o={}){const p=this.at(d,o),n=Math.hypot(p.a,1),L=Math.hypot(n,p.g);
    const fx=p.a/L,fy=p.g/L,fz=-1/L,bank=clamp(-p.k*this.cfgAt(d).bank,-.42,.42),c=Math.cos(bank),s=Math.sin(bank);
    const rx=1/n,rz=p.a/n;// yatay sağ
    const ux=-rz*fy,uy=rz*fx-rx*fz,uz=rx*fy; // r × f
    o.f=[fx,fy,fz];o.r=[rx*c+ux*s,uy*s,rz*c+uz*s];o.u=[ux*c-rx*s,uy*c,uz*c-rz*s];o.bank=bank;o.ds=L;return o}
  point(d,u,h,o=[0,0,0]){const f=this.frame(d,this._f||(this._f={}));o[0]=f.x+f.r[0]*u+f.u[0]*h;o[1]=f.y+f.r[1]*u+f.u[1]*h;o[2]=-d+f.r[2]*u+f.u[2]*h;return o}
}
