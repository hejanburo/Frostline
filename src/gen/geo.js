// Prosedürel modelleme çekirdeği: şekiller üret, gürültüyle yontup tek bir ağa birleştir.
// Stil: c=renk çarpanı(1 nötr), l=doku katmanı, t=üst örtü katmanı, cov=örtü miktarı, ice=yarı saydamlık, e=ışıma
import * as THREE from '../../vendor/three.module.js';
import {fbm3,noise3,rng,clamp,TAU} from '../core/util.js';
export const L={SNOW:0,CLIFF:1,ICE:2,BARK:3,PLANK:4,RUST:5,METAL:6,FOREST:7,BASALT:8,WALL:9,CONC:10,SAND:11,STONE:12,MUD:13,CLOTH:14,SKIN:15};
const M4=THREE.Matrix4,V=THREE.Vector3,Q=THREE.Quaternion,EU=THREE.Euler;
export const xf=(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new M4().compose(new V(x,y,z),new Q().setFromEuler(new EU(rx,ry,rz)),new V(sx,sy,sz));
const icoC={};
export function ico(sub){if(icoC[sub])return icoC[sub];const t=(1+5**.5)/2;let p=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(v=>{const l=Math.hypot(...v);return v.map(a=>a/l)});
  let f=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];
  for(let s=0;s<sub;s++){const c={},g=[];const mid=(a,b)=>{const k=a<b?a*1e6+b:b*1e6+a;if(c[k]!==undefined)return c[k];const m=p[a].map((v,i)=>v+p[b][i]),l=Math.hypot(...m);p.push(m.map(v=>v/l));return c[k]=p.length-1};
    for(let i=0;i<f.length;i+=3){const[a,b,d]=[f[i],f[i+1],f[i+2]],x=mid(a,b),y=mid(b,d),z=mid(d,a);g.push(a,x,z,b,y,x,d,z,y,x,y,z)}f=g}
  return icoC[sub]={p:p.flat(),i:f}}
export const cube=(()=>{const p=[],i=[];for(const[a,b,c]of[[0,1,2],[1,2,0],[2,0,1]])for(const s of[-1,1]){const o=p.length/3;for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const q=[0,0,0];q[a]=s*.5;q[b]=u*.5;q[c]=v*.5;p.push(...q)}s>0?i.push(o,o+1,o+2,o,o+2,o+3):i.push(o,o+2,o+1,o,o+3,o+2)}return{p,i}})();
// Halkalı gövde: R(v,a) yarıçap, yükseklik h, kapaklı
export function cyl(seg,rings,R,h=1,cap=true){const p=[],i=[];for(let j=0;j<=rings;j++)for(let k=0;k<=seg;k++){const v=j/rings,a=k/seg*TAU,r=typeof R=='function'?R(v,a%TAU):R;p.push(Math.cos(a)*r,v*h,Math.sin(a)*r)}
  const w=seg+1;for(let j=0;j<rings;j++)for(let k=0;k<seg;k++){const a=j*w+k;i.push(a,a+w,a+1,a+1,a+w,a+w+1)}
  if(cap)for(const[j,y]of[[0,0],[rings,h]]){const o=p.length/3;p.push(0,y,0);for(let k=0;k<=seg;k++)p.push(p[(j*w+k)*3],y,p[(j*w+k)*3+2]);for(let k=0;k<seg;k++)j?i.push(o,o+k+2,o+k+1):i.push(o,o+k+1,o+k+2)}return{p,i}}
// Eğri boyunca tüp; pts:[x,y,z][], R(t)
export function tube(pts,R,seg=6){const p=[],i=[],n=pts.length;let ref=new V(0,1,0);const T=new V,A=new V,B=new V;for(let j=0;j<n;j++){const a=pts[Math.max(0,j-1)],b=pts[Math.min(n-1,j+1)];T.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();if(Math.abs(T.dot(ref))>.95)ref=Math.abs(T.y)>.9?new V(1,0,0):new V(0,1,0);A.crossVectors(T,ref).normalize();B.crossVectors(A,T);const r=typeof R=='function'?R(j/(n-1)):R;
    for(let k=0;k<=seg;k++){const u=k/seg*TAU,c=Math.cos(u)*r,s=Math.sin(u)*r;p.push(pts[j][0]+A.x*c+B.x*s,pts[j][1]+A.y*c+B.y*s,pts[j][2]+A.z*c+B.z*s)}}
  const w=seg+1;for(let j=0;j<n-1;j++)for(let k=0;k<seg;k++){const a=j*w+k;i.push(a,a+1,a+w,a+1,a+w+1,a+w)}return{p,i}}
export const quad=(w=1,h=1)=>({p:[-w/2,0,0,w/2,0,0,w/2,h,0,-w/2,h,0],i:[0,1,2,0,2,3],open:1});
// Yüzey yontma: fn(x,y,z,nx,ny,nz)->[x,y,z]
export function warp(s,fn){const p=s.p.slice();for(let i=0;i<p.length;i+=3){const r=fn(p[i],p[i+1],p[i+2]);p[i]=r[0];p[i+1]=r[1];p[i+2]=r[2]}return{p,i:s.i,open:s.open}}
// Kırık kaya/buz: küreyi rastgele düzlemlerle kes + fbm
export function rockShape(seed,sub=3,cuts=9,rough=.16,freq=1.6,flatB=true){const r=rng(seed),pl=[];for(let i=0;i<cuts;i++){const v=new V(r()*2-1,r()*2-1,r()*2-1).normalize();pl.push([v.x,v.y,v.z,r.range(.5,.86)])}
  return warp(ico(sub),(x,y,z)=>{let s=1;for(const q of pl){const d=x*q[0]+y*q[1]+z*q[2];if(d*s>q[3])s=q[3]/d}const n=1+(fbm3(x*freq+seed,y*freq,z*freq,3,seed)-.45)*rough*2+(noise3(x*6,y*6,z*6,seed)-.5)*rough*.35;s*=n;y*=s;if(flatB&&y<-.35)y=-.35-(y+.35)*.1;return[x*s,y,z*s]})}
// Uzak model: yakın köşeleri ızgarada birleştirir. Yön ve malzeme ayrı tutulur, böylece keskin kenarlar ve dokular karışmaz
export function simplify(g,target){const P=g.attributes.position.array,N=g.attributes.normal.array,T=g.attributes.tint.array,M=g.attributes.mat.array,I=g.index.array,nv=P.length/3;if(I.length/3<=target)return g;g.computeBoundingBox();const b=g.boundingBox,S=Math.max(b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z)||1;let best=null;
  for(const k of[40,32,26,21,17,14,11,9,7,5]){const c=S/k,map=new Map(),id=new Uint32Array(nv),A=[];for(let v=0;v<nv;v++){const o=v*3,ax=Math.abs(N[o]),ay=Math.abs(N[o+1]),az=Math.abs(N[o+2]),d=ax>ay&&ax>az?(N[o]>0?0:1):ay>az?(N[o+1]>0?2:3):N[o+2]>0?4:5;
      const key=((Math.floor((P[o]-b.min.x)/c)*64+Math.floor((P[o+1]-b.min.y)/c))*64+Math.floor((P[o+2]-b.min.z)/c))*128+d*16+M[v*4];let q=map.get(key);if(q===undefined){map.set(key,q=A.length);A.push([0,0,0,0,0,0,0,0,0,0,0,v])}id[v]=q;const a=A[q];a[0]+=P[o];a[1]+=P[o+1];a[2]+=P[o+2];a[3]+=N[o];a[4]+=N[o+1];a[5]+=N[o+2];for(let i=0;i<4;i++)a[6+i]+=T[v*4+i];a[10]++}
    const J=[],seen=new Set();for(let i=0;i<I.length;i+=3){const x=id[I[i]],y=id[I[i+1]],z=id[I[i+2]];if(x==y||y==z||x==z)continue;const h=x<y&&x<z?x*1e10+y*1e5+z:y<z?y*1e10+z*1e5+x:z*1e10+x*1e5+y;if(seen.has(h))continue;seen.add(h);J.push(x,y,z)}
    if(best&&J.length/3<target*.35)break;best=[A,J];if(J.length/3<=target)break}
  const[A,J]=best,n=A.length,o=new THREE.BufferGeometry(),p=new Float32Array(n*3),m=new Float32Array(n*3),t=new Uint8Array(n*4),w=new Float32Array(n*4);A.forEach((a,i)=>{const l=Math.hypot(a[3],a[4],a[5])||1;for(let k=0;k<3;k++){p[i*3+k]=a[k]/a[10];m[i*3+k]=a[3+k]/l}for(let k=0;k<4;k++){t[i*4+k]=a[6+k]/a[10];w[i*4+k]=M[a[11]*4+k]}});
  o.setAttribute('position',new THREE.BufferAttribute(p,3));o.setAttribute('normal',new THREE.BufferAttribute(m,3));o.setAttribute('tint',new THREE.BufferAttribute(t,4,true));o.setAttribute('mat',new THREE.BufferAttribute(w,4));o.setIndex(new THREE.BufferAttribute(n>65535?new Uint32Array(J):new Uint16Array(J),1));o.computeBoundingSphere();return o}
export class Builder{
  constructor(){this.p=[];this.n=[];this.t=[];this.m=[];this.i=[]}
  add(s,st,mat,o={}){const n=s.p.length/3,P=new Float32Array(n*3),e=mat?mat.elements:null;
    for(let k=0;k<n;k++){const x=s.p[k*3],y=s.p[k*3+1],z=s.p[k*3+2];if(e){P[k*3]=e[0]*x+e[4]*y+e[8]*z+e[12];P[k*3+1]=e[1]*x+e[5]*y+e[9]*z+e[13];P[k*3+2]=e[2]*x+e[6]*y+e[10]*z+e[14]}else{P[k*3]=x;P[k*3+1]=y;P[k*3+2]=z}}
    let I=s.i;if(!s.open){let cx=0,cy=0,cz=0;for(let k=0;k<n;k++){cx+=P[k*3];cy+=P[k*3+1];cz+=P[k*3+2]}cx/=n;cy/=n;cz/=n;let vol=0;for(let k=0;k<I.length;k+=3){const a=I[k]*3,b=I[k+1]*3,c=I[k+2]*3;const ax=P[a]-cx,ay=P[a+1]-cy,az=P[a+2]-cz,bx=P[b]-cx,by=P[b+1]-cy,bz=P[b+2]-cz,dx=P[c]-cx,dy=P[c+1]-cy,dz=P[c+2]-cz;vol+=ax*(by*dz-bz*dy)-ay*(bx*dz-bz*dx)+az*(bx*dy-by*dx)}if(vol<0){I=I.slice();for(let k=0;k<I.length;k+=3){const t=I[k];I[k]=I[k+1];I[k+1]=t}}}
    const N=new Float32Array(n*3),push=(x,y,z,nx,ny,nz)=>{this.p.push(x,y,z);this.n.push(nx,ny,nz);const c=typeof st.c=='function'?st.c(x,y,z,ny):(st.c||[1,1,1]);this.t.push(clamp(c[0]/2)*255,clamp(c[1]/2)*255,clamp(c[2]/2)*255,clamp(c[3]??st.e??0)*255);this.m.push(st.l||0,st.t||0,st.cov||0,st.ice||0)};
    const base=this.p.length/3;const fn=(a,b,c)=>{const ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];return[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx]};
    if(o.flat){let q=base;for(let k=0;k<I.length;k+=3){const a=I[k]*3,b=I[k+1]*3,c=I[k+2]*3,f=fn(a,b,c),l=Math.hypot(...f)||1;for(const v of[a,b,c]){push(P[v],P[v+1],P[v+2],f[0]/l,f[1]/l,f[2]/l);this.i.push(q++)}}}
    else{for(let k=0;k<I.length;k+=3){const a=I[k]*3,b=I[k+1]*3,c=I[k+2]*3,f=fn(a,b,c);for(const v of[a,b,c]){N[v]+=f[0];N[v+1]+=f[1];N[v+2]+=f[2]}}
      if(o.weld){const map=new Map();for(let k=0;k<n;k++){const key=Math.round(P[k*3]*500)+','+Math.round(P[k*3+1]*500)+','+Math.round(P[k*3+2]*500);const g=map.get(key);if(g!==undefined){N[g*3]+=N[k*3];N[g*3+1]+=N[k*3+1];N[g*3+2]+=N[k*3+2]}else map.set(key,k);}for(let k=0;k<n;k++){const g=map.get(Math.round(P[k*3]*500)+','+Math.round(P[k*3+1]*500)+','+Math.round(P[k*3+2]*500));N[k*3]=N[g*3];N[k*3+1]=N[g*3+1];N[k*3+2]=N[g*3+2]}}
      for(let k=0;k<n;k++){const l=Math.hypot(N[k*3],N[k*3+1],N[k*3+2])||1;push(P[k*3],P[k*3+1],P[k*3+2],N[k*3]/l,N[k*3+1]/l,N[k*3+2]/l)}for(const v of I)this.i.push(base+v)}
    return this}
  box(x,y,z,w,h,d,st,rx=0,ry=0,rz=0){return this.add(cube,st,xf(x,y,z,rx,ry,rz,w,h,d))}
  build(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(this.p),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(this.n),3));
    g.setAttribute('tint',new THREE.BufferAttribute(new Uint8Array(this.t),4,true));g.setAttribute('mat',new THREE.BufferAttribute(new Float32Array(this.m),4));g.setIndex(this.p.length/3>65535?new THREE.BufferAttribute(new Uint32Array(this.i),1):new THREE.BufferAttribute(new Uint16Array(this.i),1));g.computeBoundingSphere();return g}
}
