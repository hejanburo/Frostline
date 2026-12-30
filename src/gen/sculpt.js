// SDF yontucu: kapsül/elipsoid alanlarını yumuşak birleştirip "surface nets" ile organik, derili ağ üretir.
// Tek parça yüzey olduğundan vücut/kıyafet parçaları birbirinin içinden geçemez.
import * as THREE from '../../vendor/three.module.js';
import {clamp,noise3} from '../core/util.js';
const smin=(a,b,k)=>{if(k<=0)return Math.min(a,b);const h=clamp(.5+.5*(b-a)/k);return b+(a-b)*h-k*h*(1-h)};
function sd(p,x,y,z){let X=x-p.a[0],Y=y-p.a[1],Z=z-p.a[2];
  if(p.t=='ell'){if(p.q){[X,Y,Z]=[X*p.q[0]+Y*p.q[3]+Z*p.q[6],X*p.q[1]+Y*p.q[4]+Z*p.q[7],X*p.q[2]+Y*p.q[5]+Z*p.q[8]]}const r=p.r,k0=Math.hypot(X/r[0],Y/r[1],Z/r[2]),k1=Math.hypot(X/(r[0]*r[0]),Y/(r[1]*r[1]),Z/(r[2]*r[2]));return k1<1e-6?-Math.min(...r):k0*(k0-1)/k1}
  if(p.t=='box'){const r=p.rd||.02,a=Math.abs(X)-p.r[0]+r,b=Math.abs(Y)-p.r[1]+r,c=Math.abs(Z)-p.r[2]+r;return Math.hypot(Math.max(a,0),Math.max(b,0),Math.max(c,0))+Math.min(Math.max(a,b,c),0)-r}
  const B=p.b,bx=B[0]-p.a[0],by=B[1]-p.a[1],bz=B[2]-p.a[2],h=clamp((X*bx+Y*by+Z*bz)/(bx*bx+by*by+bz*bz));const q=p.sq||[1,1,1];return Math.hypot((X-bx*h)*q[0],(Y-by*h)*q[1],(Z-bz*h)*q[2])/Math.min(...q)*1-(p.r0+(p.r1-p.r0)*h)*(1/Math.min(...q))*Math.min(...q)}
const ext=p=>{const R=p.t=='ell'?Math.max(...p.r):p.t=='box'?Math.hypot(...p.r):Math.max(p.r0,p.r1);const b=p.b||p.a;return[0,1,2].map(i=>[Math.min(p.a[i],b[i])-R,Math.max(p.a[i],b[i])+R])};
// prims: {t,a,b,r,r0,r1,k,cut,m:stil,bs:[kemik],}; bones:{ad:[x,y,z,x2,y2,z2]}
export function sculpt(prims,res,bones,names,{fold}={}){
  const lo=[9e9,9e9,9e9],hi=[-9e9,-9e9,-9e9];for(const p of prims){if(p.cut)continue;p.e=ext(p);for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p.e[i][0]);hi[i]=Math.max(hi[i],p.e[i][1])}}
  const pad=res*3,o=lo.map(v=>v-pad),n=hi.map((v,i)=>Math.ceil((v-lo[i]+pad*2)/res)+1),[nx,ny,nz]=n,F=new Float32Array(nx*ny*nz).fill(1);
  for(const p of prims){p.e=ext(p);const mg=Math.max(p.k||0,res*3)+res*2,a=[0,1,2].map(i=>Math.max(0,Math.floor((p.e[i][0]-mg-o[i])/res))),b=[0,1,2].map(i=>Math.min(n[i]-1,Math.ceil((p.e[i][1]+mg-o[i])/res)));
    for(let z=a[2];z<=b[2];z++)for(let y=a[1];y<=b[1];y++){let q=(z*ny+y)*nx+a[0];for(let x=a[0];x<=b[0];x++,q++){const d=sd(p,o[0]+x*res,o[1]+y*res,o[2]+z*res);F[q]=p.cut?-smin(-F[q],d,p.k||0):smin(F[q],d,p.k||0)}}}
  const id=new Int32Array(nx*ny*nz).fill(-1),P=[],I=[],sx=1,sy=nx,sz=nx*ny,co=[0,sx,sy,sx+sy,sz,sx+sz,sy+sz,sx+sy+sz],ed=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[4,5],[4,6],[3,7],[5,7],[6,7]];
  for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){const q=x+y*sy+z*sz;let m=0;for(let i=0;i<8;i++)if(F[q+co[i]]<0)m|=1<<i;if(!m||m==255)continue;let cx=0,cy=0,cz=0,c=0;
    for(const[a,b]of ed){if(((m>>a)&1)==((m>>b)&1))continue;const fa=F[q+co[a]],fb=F[q+co[b]],t=fa/(fa-fb);cx+=(a&1)+((b&1)-(a&1))*t;cy+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t;cz+=(a>>2)+((b>>2)-(a>>2))*t;c++}
    id[q]=P.length/3;P.push(o[0]+(x+cx/c)*res,o[1]+(y+cy/c)*res,o[2]+(z+cz/c)*res)}
  for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const q=x+y*sy+z*sz,s=F[q]<0;
    const Qd=(a,b,c,d,f)=>{if(a<0||b<0||c<0||d<0)return;f?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c)};
    if(s!=F[q+sx]<0)Qd(id[q-sy-sz],id[q-sz],id[q],id[q-sy],s);if(s!=F[q+sy]<0)Qd(id[q-sx-sz],id[q-sx],id[q],id[q-sz],s);if(s!=F[q+sz]<0)Qd(id[q-sx-sy],id[q-sy],id[q],id[q-sx],s)}
  const nv=P.length/3,smp=(x,y,z)=>{x=(x-o[0])/res;y=(y-o[1])/res;z=(z-o[2])/res;const X=clamp(x|0,0,nx-2),Y=clamp(y|0,0,ny-2),Z=clamp(z|0,0,nz-2),u=x-X,v=y-Y,w=z-Z,q=X+Y*sy+Z*sz;const l=(a,b,t)=>a+(b-a)*t;return l(l(l(F[q],F[q+1],u),l(F[q+sy],F[q+sy+1],u),v),l(l(F[q+sz],F[q+sz+1],u),l(F[q+sy+sz],F[q+sy+sz+1],u),v),w)};
  const N=new Float32Array(nv*3),T=new Uint8Array(nv*4),M=new Float32Array(nv*4),SI=new Uint16Array(nv*4),SW=new Float32Array(nv*4),solid=prims.filter(p=>!p.cut),cuts=prims.filter(p=>p.cut&&p.m);
  for(let v=0;v<nv;v++){let x=P[v*3],y=P[v*3+1],z=P[v*3+2];const h=res;let gx=smp(x+h,y,z)-smp(x-h,y,z),gy=smp(x,y+h,z)-smp(x,y-h,z),gz=smp(x,y,z+h)-smp(x,y,z-h),l=Math.hypot(gx,gy,gz)||1;gx/=l;gy/=l;gz/=l;
    let bd=9,bp=solid[0],br=9;for(const p of solid){if(x<p.e[0][0]-.1*1||x>p.e[0][1]+.1||y<p.e[1][0]-.1||y>p.e[1][1]+.1)continue;const r=sd(p,x,y,z),d=p.win?Math.abs(r)<res*.8?-9:9:r-(p.pri||0);if(d<bd){bd=d;bp=p;br=r}}
    // oyulmuş boşluğun iç yüzü (göz çukuru, ağız, kukuleta) oyan parçanın malzemesini alır
    let cm=null;if(br<-res*.7)for(const p of cuts)if(Math.abs(sd(p,x,y,z))<Math.max(res,(p.k||0)*.6)){cm=p.m;break}
    if(fold){const f=fold(x,y,z,bp);if(f){P[v*3]+=gx*f;P[v*3+1]+=gy*f;P[v*3+2]+=gz*f;const e=.012,fx=fold(x+e,y,z,bp)-f,fy=fold(x,y+e,z,bp)-f,fz=fold(x,y,z+e,bp)-f;gx-=fx/e;gy-=fy/e;gz-=fz/e;l=Math.hypot(gx,gy,gz);gx/=l;gy/=l;gz/=l}}
    N.set([gx,gy,gz],v*3);const m=cm||bp.m,c=typeof m.c=='function'?m.c(x,y,z,[gx,gy,gz]):m.c;for(let i=0;i<3;i++)T[v*4+i]=clamp(c[i]/2)*255;T[v*4+3]=clamp(c[3]??m.e??0)*255;M.set([m.l||0,m.t||0,m.cov||0,m.ice||0],v*4);
    if(bones){const w=[];for(const bn of bp.bs){const s=bones[bn].seg,ax=s[3]-s[0],ay=s[4]-s[1],az=s[5]-s[2],t=clamp(((x-s[0])*ax+(y-s[1])*ay+(z-s[2])*az)/(ax*ax+ay*ay+az*az+1e-9));const d=Math.hypot(x-s[0]-ax*t,y-s[1]-ay*t,z-s[2]-az*t)/(s[6]||1);w.push([1/(d**5+1e-7),names.indexOf(bn)])}
      w.sort((a,b)=>b[0]-a[0]);let S=0;for(let i=0;i<4&&i<w.length;i++)S+=w[i][0];for(let i=0;i<4&&i<w.length;i++){SI[v*4+i]=w[i][1];SW[v*4+i]=w[i][0]/S}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('tint',new THREE.BufferAttribute(T,4,true));g.setAttribute('mat',new THREE.BufferAttribute(M,4));
  if(bones){g.setAttribute('skinIndex',new THREE.BufferAttribute(SI,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(SW,4))}g.setIndex(nv>65535?new THREE.BufferAttribute(new Uint32Array(I),1):new THREE.BufferAttribute(new Uint16Array(I),1));g.computeBoundingSphere();return g}
