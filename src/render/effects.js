// Su/lav yüzeyi, şelale, bulut denizi ve durumsuz (stateless) GPU parçacıkları.
import * as THREE from '../../vendor/three.module.js';
import {COMMON,SST} from './shaders.js';import {U} from './engine.js';
const mat=(v,f,u,o={})=>new THREE.ShaderMaterial({vertexShader:SST+v,fragmentShader:f,uniforms:{...U,...u},...o});
const WV=`varying vec3 vW;uniform vec4 uWt;uniform float uTime;void main(){vec4 w=modelMatrix*vec4(position,1.);float k=smoothstep(140.,10.,length(w.xz-cameraPosition.xz));if(uWt.x<1.||uWt.x>2.5)w.y+=k*uWt.z*(sin(w.x*.21+uTime*.9)*.22+sin(w.z*.17-uTime*.7+w.x*.06)*.26);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
export function makeWater(){const g=new THREE.RingGeometry(.1,1300,72,40);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),r=Math.hypot(x,y),k=Math.pow(r/1300,1.9);p.setXYZ(i,x*k,0,-y*k)}g.computeBoundingSphere();
  const u={uWA:{value:new THREE.Color()},uWB:{value:new THREE.Color()},uWt:{value:new THREE.Vector4(0,1,1,0)}};
  const m=mat(WV,`${COMMON}varying vec3 vW;uniform vec3 uWA,uWB;uniform vec4 uWt;// tür,görünürlük,dalga
  void main(){vec3 tv=cameraPosition-vW;float ds=length(tv);vec3 V=tv/ds;vec2 p=vW.xz;float lod=clamp(60./ds,.06,1.);vec3 c;
   vec4 a=nz(p*.021+uTime*vec2(.006,.004)),b=nz(p*.057-uTime*vec2(.011,.007)),e=nz(p*.23+uTime*vec2(.03,-.02));
   if(uWt.x>.5&&uWt.x<1.5){// lav: soğuyan kabuk + akkor çatlak
    vec2 q=p*.03+(b.rg-.5)*.35+uTime*vec2(.0,.006);float n=nz(q).r*.55+nz(q*3.1+a.rg*.3).g*.45;float cr=smoothstep(.09,.0,abs(n-.5))+smoothstep(.62,.8,nz(p*.012-uTime*.004).b)*.6;
    c=uWB*(.5+e.r)+uWA*cr*(5.5+2.*sin(uTime*1.3+n*20.));c+=uWA*.35;}
   else{float amp=uWt.x>1.5&&uWt.x<2.5?.05:.16;vec2 g=((a.xy-.5)*.9+(b.xy-.5)*1.1+(e.xy-.5)*.8*lod)*amp*(.35+lod);vec3 N=normalize(vec3(g.x,1.,g.y));float nv=clamp(dot(N,V),.02,1.);float fr=.025+.975*pow(1.-nv,5.);
    vec3 R=reflect(-V,N);R.y=abs(R.y)+.02;vec3 rf=env(normalize(R),uWt.x>2.5?2.4:.6)*uEnvI;float dp=smoothstep(.0,.9,nv);
    vec3 body=mix(uWB,uWA,dp*.75+a.b*.25)*(uAmbS*1.2+uSunCol*.10+.05);
    if(uWt.x>2.5){// donmuş deniz: çatlaklı buz, altı karanlık
     vec2 q=p*.05+(a.rg-.5)*.16;vec3 d3=vec3(0);float ck=smoothstep(.035,.0,abs(nz(q).r-.5))+smoothstep(.02,.0,abs(nz(q*3.3).g-.5))*.5;float sn=smoothstep(.45,.7,nz(p*.018).b+e.r*.2);vec2 pr=-V.xz/max(V.y,.2)*.35;float ck2=smoothstep(.05,0.,abs(nz(q+pr*.05).r-.5));
     body=uWA*(.35+.5*b.b)*(uAmbS+uSunCol*.3)+uWB*(ck*.7+ck2*.28)*(uAmbS+uSunCol*.25);body=mix(body,vec3(.85,.93,1.)*(uAmbS+uSunCol*max(uSunDir.y,0.)*.9),sn*.85);fr*=1.-sn*.8;}
    else{float fo=smoothstep(.66,.78,a.b*.5+b.a*.35+e.b*.25);if(uWt.x<1.)body+=fo*.5*(uAmbS+uSunCol*.25);}
    if(uWt.x>1.5&&uWt.x<2.5){float sc=smoothstep(.5,.62,nz(p*.03+a.rg*.1).g+e.r*.12-.06);body=mix(body,uWB*(uAmbS+uSunCol*.2)*(.7+e.g),sc*.8);fr*=1.-sc*.75;}
    c=mix(body,rf,fr);vec3 H=normalize(V+uSunDir);c+=uSunCol*pow(max(dot(N,H),0.),uWt.x>2.5?60.:240.)*(uWt.x>2.5?.5:2.6)*(uWt.x>1.5&&uWt.x<2.5?.25:1.);
    for(int i=0;i<3;i++){vec3 L=uPL[i].xyz-vW;float d=length(L);if(d<uPL[i].w*1.6)c+=uPC[i]*pow(max(dot(reflect(-V,N),L/d),0.),18.)*.35*(1.-d/(uPL[i].w*1.6));}}
   float f=fogAmt(vW);c=mix(c,fogColor(-V),f);gl_FragColor=vec4(safe(c),1.);}`,u);const o=new THREE.Mesh(g,m);o.frustumCulled=false;return{mesh:o,u}}
export const fallMat=()=>mat(`varying vec2 vU;varying vec3 vW;uniform float uTime;varying float vK;void main(){vU=uv;vec3 p=position;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vK=normal.z;gl_Position=projectionMatrix*viewMatrix*w;}`,
  `${COMMON}varying vec2 vU;varying vec3 vW;void main(){float y=vU.y,x=vU.x;float v=y*2.2+pow(max(1.-y,0.),1.5)*.9;float t=uTime;
   float a=nz(vec2(x*2.2,v*.55+t*.42)).r,b=nz(vec2(x*6.1+a*.08,v*.8+t*.62)).g,c=nz(vec2(x*15.,v*1.5+t*.95)).b,e=nz(vec2(x*31.,v*2.7+t*1.3)).a;
   float s=a*.35+b*.32+c*.24+e*.18;float ed=smoothstep(0.,.10+.12*a,x)*smoothstep(1.,.90-.12*b,x);float al=smoothstep(.27,.52,s)*ed;al=mix(al,ed,smoothstep(.3,0.,y)*.7);
   vec3 V=normalize(cameraPosition-vW);float bk=pow(max(dot(-V,uSunDir),0.),3.);vec3 col=mix(vec3(.30,.48,.58),vec3(1.),smoothstep(.35,.68,s));
   vec3 l=uAmbS*1.25+uSunCol*(.20+.55*smoothstep(.45,.75,s)*.7+bk*1.1);col*=l;gl_FragColor=vec4(applyFog(col,vW),al*.97);}`,{},{transparent:true,depthWrite:false,side:THREE.DoubleSide});
export const cloudSeaMat=()=>mat(`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,`${COMMON}varying vec3 vW;uniform vec3 uCloudA,uCloudB;uniform float uFlash;uniform float uLay;
  void main(){vec2 p=vW.xz*.0035;vec2 w=nz(p*.6+uTime*.002).rg-.5;float n=nz(p+w*.3+uTime*vec2(.003,.001)+uLay).r*.6+nz(p*3.1+w*.5-uTime*.004).g*.3+nz(p*8.+uLay).b*.14;float a=smoothstep(.36,.62,n);vec3 c=mix(uCloudB,uCloudA,smoothstep(.4,.8,n))*(uAmbS*1.6+uSunCol*.25);c+=vec3(.6,.7,1.)*uFlash*smoothstep(.45,.7,nz(p*.7+uLay).b)*2.5;gl_FragColor=vec4(applyFog(c,vW),a*.92);}`,{uLay:{value:0}},{transparent:true,depthWrite:false,side:THREE.DoubleSide});
// ---- Hava durumu: kameraya sarılı kutu, tek çizim çağrısı ----
export function makeWeather(max){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);const s=new Float32Array(max*4);for(let i=0;i<s.length;i++)s[i]=i%4==1?(i>>2)/max:Math.random();g.setAttribute('seed',new THREE.InstancedBufferAttribute(s,4));g.instanceCount=max;
  const u={uWP:{value:new THREE.Vector4(1,.05,0,0)},uWC:{value:new THREE.Color()},uWO:{value:new THREE.Vector3()},uVel:{value:new THREE.Vector3()},uBox:{value:new THREE.Vector3(22,16,38)}};
  const m=mat(`attribute vec4 seed;uniform vec4 uWP;uniform vec3 uWO,uVel,uBox;uniform float uTime;varying vec2 vQ;varying float vA;varying vec3 vW;
   void main(){vQ=position.xy;vec3 o=seed.xyz*uBox*2.+uWO+vec3(sin(uTime*(.7+seed.w)+seed.x*40.),cos(uTime*.8+seed.y*30.)*.5,sin(uTime*.6+seed.z*50.))*.5;vec3 c=cameraPosition+vec3(0,2.,0);vec3 p=mod(o-c+uBox,uBox*2.)-uBox+c;
   vec3 toC=cameraPosition-p;float d=length(toC);vec3 V=toC/d;float s=uWP.y*(.5+seed.w);vec3 vl=uVel;float sp=length(vl);vec3 ax=sp>.01?vl/sp:vec3(0,1,0);vec3 sd=normalize(cross(ax,V)+1e-4);float st=1.+min(sp*uWP.w,16.);
   vec3 up=st>1.5?ax:normalize(cross(V,sd));p+=sd*position.x*s+up*position.y*s*st;vW=p;vA=smoothstep(.6,2.2,d)*smoothstep(uBox.z,uBox.z*.55,d)*(.35+.65*seed.x);if(seed.y>uWP.x)vA=0.;gl_Position=vA<=0.?vec4(2,2,2,1):projectionMatrix*viewMatrix*vec4(p,1.);}`,
   `${COMMON}varying vec2 vQ;varying float vA;varying vec3 vW;uniform vec3 uWC;uniform vec4 uWP;void main(){float r=dot(vQ,vQ);if(r>1.)discard;float a=(1.-r);a*=a*vA;vec3 l=uWP.z>.5?vec3(1.):uAmbS*1.3+uSunCol*.35;gl_FragColor=vec4(uWC*l,a*.85);}`,u,{transparent:true,depthWrite:false,blending:THREE.NormalBlending});
  const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=20;return{mesh:o,u,max}}
// ---- Patlama/püskürme yayıcıları: konum = p0+v·t+½g·t² GPU'da; CPU yalnızca tetikler ----
const PV=`attribute vec4 iA,iB,iC,iD;uniform float uTime;varying vec2 vQ;varying vec4 vC;varying float vT;varying vec3 vW;varying float vK;
 void main(){float age=(uTime-iA.w)/iB.w;vQ=position.xy;vK=iD.w;if(age<0.||age>1.){gl_Position=vec4(2,2,2,1);return;}float t=age*iB.w;float dr=iD.y;float td=dr>0.?(1.-exp(-dr*t))/dr:t;
 vec3 p=iA.xyz+iB.xyz*td+vec3(0,.5*iD.x*t*t,0);vec3 vel=iB.xyz*exp(-dr*t)+vec3(0,iD.x*t,0);float k=floor(iD.w);float s=iC.w*(k<1.?mix(.35,1.,sqrt(age))*(1.+age*1.6):k<2.?(1.-age*.6):1.);
 vec4 mv=viewMatrix*vec4(p,1.);if(k>1.5&&k<2.5)s=min(s,max(-mv.z,0.)*.022);// kıymık ekranı kaplamasın
 if(k>0.5&&k<1.5||k>2.5){vec2 v=(viewMatrix*vec4(vel,0.)).xy;float l=length(v);vec2 a=l>.01?v/l:vec2(0,1);mv.xy+=(a*position.y*(1.+min(l*iD.z,9.))+vec2(-a.y,a.x)*position.x)*s;}
 else{float r=iD.z*6.28+age*(iD.z-.5)*4.;mat2 R=mat2(cos(r),sin(r),-sin(r),cos(r));mv.xy+=R*position.xy*s;}
 vW=p;vT=age;vC=vec4(iC.rgb,fract(iD.w)*1.25);gl_Position=projectionMatrix*mv;vC.a*=smoothstep(.3,1.8,-mv.z);}`;
const PF=`${COMMON}varying vec2 vQ;varying vec4 vC;varying float vT;varying vec3 vW;varying float vK;
 void main(){float r=length(vQ);if(r>1.)discard;float k=floor(vK);float a;vec3 c=vC.rgb;
 if(k<.5){float n=nz(vQ*.22+vC.rg+vT*.12).r*.6+nz(vQ*.55+vC.gb).g*.5;a=smoothstep(1.,.1,r)*smoothstep(.22,.75,n+(1.-r)*.35)*(1.-vT)*smoothstep(0.,.1,vT);c*=(uAmbS*1.15+uSunCol*(.22+.3*n)+vec3(.02));for(int i=0;i<2;i++){float d=length(uPL[i].xyz-vW);c+=vC.rgb*uPC[i]*.05*max(0.,1.-d/uPL[i].w);}}
 else if(k<1.5){a=(1.-r)*(1.-vT*vT);a*=1.6;}
 else if(k<2.5){float sh=step(abs(vQ.x)*1.3+abs(vQ.y)*.8,.75);a=sh*(1.-vT*vT*vT);c*=uAmbS*1.4+uSunCol*(.35+.6*step(0.,vQ.x+vQ.y));}
 else{a=(1.-r*r)*(1.-vT);c*=uAmbS*1.5+uSunCol*.5;}
 if(k<.5||k>1.5)c=mix(c,fogColor(normalize(vW-cameraPosition)),fogAmt(vW));gl_FragColor=vec4(c,clamp(a*vC.a,0.,1.));}`;
// kind: 0 duman/buhar, 1 kıvılcım(ışıyan), 2 parça/kıymık, 3 su damlası
export class Particles{
  constructor(scene,max=2600){this.max=max;const mk=(add)=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);const a={};for(const n of['iA','iB','iC','iD']){const b=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4);b.setUsage(THREE.DynamicDrawUsage);if(n=='iA')b.array.fill(-99);g.setAttribute(n,b);a[n]=b}g.instanceCount=max;
      const m=new THREE.ShaderMaterial({vertexShader:SST+PV,fragmentShader:PF,uniforms:U,transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending});const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=add?22:21;o.visible=false;g.instanceCount=0;scene.add(o);return{a,o,i:0,n:0,end:-1,lo:1e9,hi:-1}};this.n=mk(false);this.p=mk(true);this.k=1}
  // o:{n,p,ps(yayılım),v,vs,life,g,drag,size,c,kind,a,st}
  emit(o){const b=o.kind==1?this.p:this.n,A=b.a,N=Math.max(1,Math.round(o.n*this.k)),R=()=>Math.random()*2-1,ps=o.ps||0,vs=o.vs||0,P=typeof ps=='number'?[ps,ps,ps]:ps,S=typeof vs=='number'?[vs,vs,vs]:vs;
    for(let q=0;q<N;q++){const i=b.i,j=i*4;b.i=(b.i+1)%this.max;if(i>=b.n)b.n=i+1;const v=o.v||[0,0,0];const r=.7+Math.random()*.6,cv=.85+Math.random()*.3;A.iA.array.set([o.p[0]+R()*P[0],o.p[1]+R()*P[1],o.p[2]+R()*P[2],U.uTime.value+(o.delay||0)*Math.random()],j);A.iB.array.set([v[0]+R()*S[0],v[1]+R()*S[1],v[2]+R()*S[2],o.life*r],j);A.iC.array.set([o.c[0]*cv,o.c[1]*cv,o.c[2]*cv,o.size*r],j);A.iD.array.set([o.g||0,o.drag||0,o.kind==1||o.kind==3?(o.st??.12):Math.random(),(o.kind||0)+Math.min(.79,(o.a??1)*.79)],j);b.end=Math.max(b.end,U.uTime.value+(o.delay||0)+o.life*r);b.lo=Math.min(b.lo,i);b.hi=Math.max(b.hi,i)}}
  // Canlı parçacık yoksa katman hiç çizilmez; varsa yalnız kullanılan yuvalar işlenir
  flush(){for(const b of[this.n,this.p]){const on=U.uTime.value<b.end;b.o.visible=on;if(!on&&b.hi<0){b.i=b.n=0;continue}b.o.geometry.instanceCount=b.n;if(b.hi<0)continue;for(const k in b.a){const t=b.a[k];t.clearUpdateRanges();t.addUpdateRange(b.lo*4,(b.hi-b.lo+1)*4);t.needsUpdate=true}b.lo=1e9;b.hi=-1}}
}
