// Render hattı: HDR hedef -> gökyüzü -> bloom/ışın huzmesi/SSAO -> birleştirme (ACES) -> FXAA. Dinamik çözünürlük.
import * as THREE from '../../vendor/three.module.js';
import {COMMON,SST,SKY,UBER_V,UBER_F,LITE_F,LAY} from './shaders.js';
import {noise2,clamp,damp} from '../core/util.js';
// cap: en yüksek iç piksel sayısı; dyn bunun içinde kare hızına göre küçülür. tex: doku kenarı
// lite: hafif gölgelendirici (1: kabartmasız, 2: kabartmalı); sh: gölge kaç karede bir çizilir; lod: [yakın model kaç m, orta model kaç m, ekranda en küçük boy]
const PC={
  low:{lite:1,cap:.58e6,tex:256,shadow:1024,sh:2,npl:2,ao:0,rays:0,blur:0,msaa:0,view:200,parts:.4,props:.5,env:8,lod:[24,70,.010]},
  medium:{lite:2,cap:.9e6,tex:512,shadow:1024,sh:1,npl:3,ao:0,rays:0,blur:0,msaa:0,view:300,parts:.7,props:.75,env:4,lod:[34,110,.007]},
  high:{cap:1.6e6,tex:512,shadow:2048,sh:1,npl:4,ao:1,rays:1,blur:8,msaa:4,view:420,parts:1,props:1,env:2,lod:[90,220,.003]},
  ultra:{cap:2.6e6,tex:512,shadow:2048,sh:1,npl:6,ao:1,rays:1,blur:10,msaa:4,view:480,parts:1.4,props:1.2,env:1,lod:[110,260,.002]}};
// Telefonda her kademe hafif yoldan çizilir; kademeler keskinlik, görüş ve ayrıntıda ayrılır
const PHONE={
  low:{...PC.low,cap:.42e6,shadow:512,sh:3,view:210,parts:.3,props:.45},
  medium:{...PC.low,lite:2,cap:.6e6,tex:512,view:250,props:.55,lod:[28,85,.009]},
  high:{...PC.medium,cap:.9e6,sh:2,view:290,parts:.6,props:.65,lod:[32,100,.008]},
  ultra:{...PC.medium,cap:1.3e6,view:320,props:.8,lod:[38,130,.006]}};
// Kare hızı kademeleri. d: çözünürlük, e: gölge/görüş tasarrufu, h: 30 karede sabitle (dalgalanan 40 kare, sabit 30'dan daha takılı görünür)
const LV=[{d:1,e:0},{d:.86,e:0},{d:.74,e:1},{d:.62,e:1},{d:.52,e:2},{d:.86,e:1,h:1},{d:.7,e:2,h:1},{d:.55,e:2,h:1}];
const lvKey=n=>'frostline.lv3.'+n,lvGet=n=>{try{return Math.min(LV.length-1,Math.max(0,+localStorage.getItem(lvKey(n))||0))}catch{return 0}},lvSet=(n,v)=>{try{localStorage.setItem(lvKey(n),v)}catch{}};
const V3=(...a)=>new THREE.Vector3(...a),V4=(...a)=>new THREE.Vector4(...a),C=(...a)=>new THREE.Color(...a);
export const U={uTime:{value:0},uSunDir:{value:V3(0,.3,-1).normalize()},uSunCol:{value:C(1,1,1)},uAmbS:{value:C(.3,.4,.5)},uAmbG:{value:C(.1,.1,.12)},
  uFogCol:{value:C(.2,.3,.4)},uFogSun:{value:C(0,0,0)},uFogP:{value:V4(.003,0,.02,0)},uNoise:{value:null},uEnv:{value:null},uEnvI:{value:1},
  uPL:{value:Array.from({length:6},()=>V4(0,-999,0,1))},uPC:{value:Array.from({length:6},()=>C(0,0,0))},uAlb:{value:null},uNrm:{value:null},uWet:{value:0},uWind:{value:1},uCrk:{value:C(0,0,0)},uRng:{value:V4(.5,.5,.5,.8)},
  uTop:{value:C()},uMid:{value:C()},uHor:{value:C()},uCloudA:{value:C()},uCloudB:{value:C()},uSkyP:{value:V4()},uAurA:{value:C()},uAurB:{value:C()},uFlash:{value:0},uWarp:{value:0},uPix:{value:.002},uLay:{value:LAY.map(a=>V4(...a))}};
const ACES=`vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}`;
const GRADE=`c*=exposure*tint;c=aces(c*1.15);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat*(1.-danger*.45)*(1.-slow*.5));c=clamp((c-.5)*contrast+.5,0.,1.);
       c=mix(c,c*vec3(.75,.95,1.25),slow*.5);
       float v=dot(d*vec2(1.05,.8),d*vec2(1.05,.8));c*=1.-smoothstep(.08,.62,v)*.62*vig;
       if(danger>0.){float e=smoothstep(.12,.5,v+.12*texture(uNoise,uv*1.5+uTime*.02).r);c=mix(c,vec3(.0,.012,.02),e*danger*(.75+.25*sin(uTime*7.)));}
       if(frost>0.){vec4 n=texture(uNoise,uv*vec2(1.6,2.8));float e=smoothstep(.62-frost*.45,.9,length(d*vec2(1.5,1.))+n.r*.35+n.b*.12-.12);c=mix(c,vec3(.72,.88,.98)*(.45+n.g*.7),e*.7*min(1.,frost*1.5));}
       c=pow(c,vec3(1./2.2));c+=(j-.5)*(1./255.)+(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*97.,vec2(12.9898,78.233)))*43758.5453)-.5)*grain;`;
const FS_V=`varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,1.,1.);}`;
export class Engine{
  constructor(canvas,qName,phone){this.Q=phone?PHONE:PC;this.phone=phone;this.vs=16.7;
    const r=this.r=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance',stencil:false,depth:false});
    r.autoClear=false;r.debug.checkShaderErrors=/[?&]dev/.test(location.search);r.info.autoReset=false;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.outputColorSpace=THREE.LinearSRGBColorSpace;
    this.q=this.Q[qName];this.qName=qName;r.shadowMap.autoUpdate=false;this.scene=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(70,.56,.2,1400);
    this.sun=new THREE.DirectionalLight(0xffffff,1);this.sun.castShadow=true;const s=this.sun.shadow;s.mapSize.set(this.q.shadow,this.q.shadow);
    Object.assign(s.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:190});s.bias=-.0012;s.normalBias=.06;s.radius=2;this.scene.add(this.sun,this.sun.target);
    this.tri=new THREE.BufferGeometry();this.tri.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
    this.fsS=new THREE.Scene();this.fsM=new THREE.Mesh(this.tri);this.fsM.frustumCulled=false;this.fsS.add(this.fsM);this.fsC=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    U.uNoise.value=this.noiseTex();this.mats={};
    this.P={blur:{value:0},blurC:{value:new THREE.Vector2(.5,.55)},exposure:{value:1},vig:{value:1},tint:{value:C(1,1,1)},sat:{value:1.05},contrast:{value:1.04},bloom:{value:.5},heat:{value:0},frost:{value:0},drops:{value:0},ca:{value:.0},danger:{value:0},fade:{value:0},grain:{value:.022},raysI:{value:1},slow:{value:0}};
    this.r11=!!r.getContext().getExtension('EXT_color_buffer_float');this.buildSky();this.buildPost();this.setLv(lvGet(qName));this.resize()}
  noiseTex(){const N=256,d=new Uint8Array(N*N*4),per=(x,y,p,s)=>{const X=Math.floor(x),Y=Math.floor(y),f=x-X,g=y-Y,u=f*f*(3-2*f),v=g*g*(3-2*g);
      const h=(a,b)=>noise2(((a%p)+p)%p+.0,((b%p)+p)%p+.0,s);const a=h(X,Y),b=h(X+1,Y),c=h(X,Y+1),e=h(X+1,Y+1);return a+(b-a)*u+(c-a)*v+(a-b-c+e)*u*v};
    const ch=[];for(let k=0;k<4;k++){const f=new Float32Array(N*N);let lo=9,hi=-9;for(let j=0;j<N;j++)for(let i=0;i<N;i++){let a=.5,r=0,p=8;for(let o=0;o<5;o++){r+=a*per(i/N*p,j/N*p,p,k*31+o*7+3);p*=2;a*=.5}f[j*N+i]=r;lo=Math.min(lo,r);hi=Math.max(hi,r)}
      for(let i=0;i<N*N;i++)d[i*4+k]=clamp((f[i]-lo)/(hi-lo))*255}
    const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
  // Dokular sırayla ve tek tuvalle çözülür: 32 tuvali aynı anda açmak telefonda bellek taşmasına yol açıyordu
  async loadTextures(onP){const N=this.q.tex,L=16,A=new Uint8Array(N*N*4*L),B=new Uint8Array(N*N*4*L),M=N*N;let done=0;
    const lane=async(ids)=>{const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});const get=async(n,h)=>{const im=new Image();im.src=`assets/tex/${n}.webp`;await im.decode();c.width=N;c.height=h;x.drawImage(im,0,0,N,h);im.src='';return x.getImageData(0,0,N,h).data};
      for(const i of ids){A.set(await get('a'+i,N),i*M*4);const b=await get('n'+i,N*3),o=i*M*4;for(let k=0;k<M;k++){B[o+k*4]=b[k*4];B[o+k*4+1]=b[(k+M)*4];B[o+k*4+2]=b[(k+2*M)*4];B[o+k*4+3]=255}onP&&onP(++done/L)}c.width=c.height=0};
    const all=Array.from({length:L},(_,i)=>i),n=this.qName=='low'?2:4;await Promise.all(Array.from({length:n},(_,k)=>lane(all.filter(i=>i%n==k))));
    // GPU'ya yüklendikten sonra işlemci belleğindeki kopya bırakılır
    const mk=(d,srgb)=>{const t=new THREE.DataArrayTexture(d,N,N,L);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=this.q.lite?2:4;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.onUpdate=()=>{t.image.data=null;t.onUpdate=null};t.needsUpdate=true;return t};
    U.uAlb.value?.dispose();U.uNrm.value?.dispose();U.uAlb.value=mk(A,true);U.uNrm.value=mk(B,false);this.texN=N}
  // Uber materyal; opts: world(dünya izdüşümü), sway, ghost, side
  uber(o={}){const key=JSON.stringify(o);if(this.mats[key])return this.mats[key];const own={uGhost:{value:0},uRim:{value:0},uRimC:{value:C(.4,.8,1)},uEmis:{value:1},uFade:{value:o.fade||0}};
    const lights=THREE.UniformsUtils.clone(THREE.UniformsLib.lights);const m=new THREE.ShaderMaterial({uniforms:{...lights,...U,...own},vertexShader:UBER_V,fragmentShader:this.q.lite?LITE_F:UBER_F,lights:true,side:o.double?THREE.DoubleSide:THREE.FrontSide,
      defines:{NPL:this.q.npl,...(this.q.lite&&{LITE:this.q.lite}),...(o.world&&{WORLDMAP:1}),...(o.sway&&{SWAY:1}),...(o.ghost&&{GHOST:1}),...(o.bob&&{BOB:1}),...(o.encl&&{ENCL:1}),...(o.far&&{FARM:1})}});this.mats[key]=m;return m}
  fs(frag,uni,defs){return new THREE.ShaderMaterial({uniforms:uni,vertexShader:FS_V,fragmentShader:frag.includes('sst(')?frag:SST+frag,depthTest:false,depthWrite:false,defines:defs||{}})}
  buildSky(){this.uInv={value:new THREE.Matrix4()};
    const frag=(hi)=>`${COMMON}${SKY}varying vec2 vUv;uniform mat4 uInv;void main(){${hi?`vec4 p=uInv*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(p.xyz/p.w-cameraPosition);vec3 c=sky(d,true);if(uFogP.w>0.)c=mix(c,uFogCol,uFogP.w);if(d.y<.03)c=mix(c,fogColor(d),smoothstep(.03,-.05,d.y));`
      :`float a=(vUv.x-.5)*6.2831853,e=(vUv.y-.5)*3.14159265;vec3 d=vec3(sin(a)*cos(e),sin(e),-cos(a)*cos(e));vec3 c=sky(vec3(d.x,abs(d.y),d.z),false);if(d.y<0.)c=mix(c*.55,uAmbG,smoothstep(0.,-.5,d.y));c=mix(c,mix(uAmbG,uAmbS,d.y*.5+.5)*1.2,uFogP.w);c=min(c,vec3(12.));`}gl_FragColor=vec4(c,1.);}`;
    this.skyMat=this.fs(frag(true),{...U,uInv:this.uInv},this.q.lite?{AURN:2}:{});this.skyMat.depthTest=true;this.skyMat.depthFunc=THREE.LessEqualDepth;this.skyMat.transparent=true;this.skyMat.blending=THREE.NoBlending;this.sky=new THREE.Mesh(this.tri,this.skyMat);this.sky.frustumCulled=false;this.sky.renderOrder=-100;this.scene.add(this.sky);// opaklardan sonra, saydamlardan önce çizilir
    
    this.envMat=this.fs(frag(false),{...U},{AURN:2});this.envRT=new THREE.WebGLRenderTarget(128,64,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,wrapS:THREE.RepeatWrapping});
    this.envDummy=new THREE.DataTexture(new Uint8Array([90,90,90,255]),1,1);this.envDummy.needsUpdate=true}
  buildPost(){const P=this.P;this.uS=this.uS||{value:new THREE.Vector2(1,1)};for(const m of[this.mDown,this.mUp,this.mRays,this.mAO,this.mComp,this.mFX,this.mUpS,this.mLite])m?.dispose();
    this.mDown=this.fs(`varying vec2 vUv;uniform sampler2D t;uniform vec2 px,S;uniform float th;vec3 T(vec2 u){vec3 c=texture(t,clamp(u*S,px*.5,S-px*.5)).rgb;return any(isnan(c))||any(isinf(c))?vec3(0.):c;}void main(){vec3 c=T(vUv)*.25;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.);c+=T(vUv+o*px/S).rgb*.1875;}if(th>0.){c=min(c,vec3(24.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(th*.55,th*2.2,l);}gl_FragColor=vec4(c,1.);}`,{t:{value:null},px:{value:new THREE.Vector2()},S:{value:new THREE.Vector2(1,1)},th:{value:0}});
    this.mUp=this.fs(`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture(t,vUv).rgb*.25;for(int i=0;i<4;i++){float s=float(i)*1.5708;vec2 o=vec2(cos(s),sin(s));c+=texture(t,vUv+o*px*1.4).rgb*.125+texture(t,vUv+(o.xy+vec2(-o.y,o.x))*px).rgb*.0625;}gl_FragColor=vec4(c,1.);}`,{t:{value:null},px:{value:new THREE.Vector2()}});
    this.mUp.blending=THREE.AdditiveBlending;this.mUp.transparent=true;
    this.mRays=this.fs(`varying vec2 vUv;uniform sampler2D t,tD;uniform vec2 sun,S;uniform float I;void main(){vec2 d=(sun-vUv)/14.*.85;vec2 p=vUv+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.067,.0058))));float w=1.;vec3 a=vec3(0);for(int i=0;i<14;i++){vec2 ps=clamp(p,.002,.998)*S;float z=texture(tD,ps).r;if(z>.99999)a+=min(texture(t,ps).rgb,vec3(5.))*w;p+=d;w*=.93;}float f=smoothstep(1.1,.1,length((vUv-sun)*vec2(.6,1.)));gl_FragColor=vec4(a/14.*I*f,1.);}`,{t:{value:null},tD:{value:null},S:this.uS,sun:{value:new THREE.Vector2()},I:{value:0}});
    this.mAO=this.fs(`varying vec2 vUv;uniform sampler2D tD;uniform mat4 iP;uniform vec2 asp,S;vec3 vp(vec2 u){vec4 p=iP*vec4(vec3(u,texture(tD,clamp(u,.001,.999)*S).r)*2.-1.,1.);return p.xyz/p.w;}
      void main(){vec3 p=vp(vUv);if(-p.z>90.){gl_FragColor=vec4(1);return;}vec3 n=normalize(cross(dFdx(p),dFdy(p)));float R=.55,o=0.;float r0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;
      for(int i=0;i<9;i++){float f=(float(i)+.6)/9.;float a=r0+float(i)*2.4;vec2 k=vec2(cos(a),sin(a))*f*R*asp/max(-p.z,.6);k=clamp(k,-.12,.12);vec3 q=vp(vUv+k)-p;float l=length(q);o+=max(dot(n,q)/(l+.001)-.12,0.)*smoothstep(R*2.4,R*.3,l);}
      gl_FragColor=vec4(vec3(clamp(1.-o/9.*2.6,0.,1.)),1.);}`,{tD:{value:null},S:this.uS,iP:{value:new THREE.Matrix4()},asp:{value:new THREE.Vector2()}});
    this.compU={t:{value:null},tD:{value:null},tB:{value:null},tR:{value:null},tAO:{value:null},S:this.uS,near:{value:.2},far:{value:1400},uNoise:U.uNoise,uTime:U.uTime,px:{value:new THREE.Vector2()},...P};
    this.mComp=this.fs(`varying vec2 vUv;uniform sampler2D t,tD,tB,tR,tAO,uNoise;uniform float near,far,uTime,blur,exposure,vig,sat,contrast,bloom,heat,frost,drops,ca,danger,fade,grain,raysI,slow;uniform vec2 blurC,px,S;uniform vec3 tint;
      vec3 T(vec2 u){return texture(t,clamp(u*S,px*.5,S-px*.5)).rgb;}
      #ifdef DEPTH
      float Z(vec2 u){return texture(tD,clamp(u,.001,.999)*S).r;}
      #else
      float Z(vec2 u){return .9996;}
      #endif
      float lz(float d){return near*far/(far-d*(far-near));}
      ${ACES}
      void main(){vec2 uv=vUv;
       if(heat>0.){vec2 w=texture(uNoise,uv*vec2(1.3,.8)+vec2(0,-uTime*.16)).rg-.5;uv+=w*heat*.012*smoothstep(4.,40.,lz(Z(uv)));}
       if(drops>0.){for(int i=0;i<2;i++){vec2 g=uv*vec2(7.,13.)*(1.+float(i)*.8);g.y+=uTime*(.12+float(i)*.2);vec2 id=floor(g);vec4 r=texture(uNoise,(id+.5)/64.+float(i)*.37);vec2 f=fract(g)-.5-(r.rg-.5)*.6;float k=smoothstep(.2*r.b+.02,0.,length(f*vec2(1.,.75)))*step(1.-drops*.75,r.a+.18);uv+=f*k*.10;}}
       float z=lz(Z(uv));vec2 d=uv-blurC;float am=blur*smoothstep(.08,.75,length(d))*smoothstep(3.5,11.,z);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
       
       #if NB>0
       vec3 c=vec3(0);for(int i=0;i<NB;i++){float f=(float(i)+j)/float(NB);c+=min(T(uv-d*am*f),vec3(30.));}c/=float(NB);
       #else
       vec3 c=T(uv);
       #endif

       if(ca>.002){vec2 o=d*dot(d,d)*ca;c.r=mix(c.r,T(uv+o).r,.8);c.b=mix(c.b,T(uv-o).b,.8);}
       #ifdef AO
        float ao=0.;for(int i=0;i<4;i++)ao+=texture(tAO,uv+vec2(i<2?-1.:1.,(i&1)==0?-1.:1.)*px*1.5).r;c*=mix(1.,ao*.25,.85*smoothstep(90.,25.,z));
       #endif
       vec3 bl=texture(tB,uv).rgb;c=c+bl*bloom;
       #ifdef RAYS
        c+=texture(tR,uv).rgb*raysI;
       #endif
       ${GRADE}gl_FragColor=vec4(c*(1.-fade),1.);}`,this.compU,{NB:this.q.blur,...(this.q.ao&&{AO:1}),...(this.q.rays&&{RAYS:1}),...(this.q.blur&&{DEPTH:1})});
    // Hafif yol: kenar yumuşatma, parıltı, renk ve büyütme TEK geçişte doğrudan ekrana yazılır (telefonda her tam ekran geçişi pahalıdır)
    this.mLite=this.fs(`varying vec2 vUv;uniform sampler2D t,tB,uNoise;uniform float uTime,exposure,vig,sat,contrast,bloom,heat,frost,drops,danger,fade,grain,slow;uniform vec2 blurC,px,S;uniform vec3 tint;
      vec3 T(vec2 u){return texture(t,clamp(u,px*.5,S-px*.5)).rgb;}float L(vec3 c){float l=dot(c,vec3(.3,.59,.11));return l/(l+.6);}
      ${ACES}
      void main(){vec2 uv=vUv;
       if(heat>0.){vec2 w=texture(uNoise,uv*vec2(1.3,.8)+vec2(0,-uTime*.16)).rg-.5;uv+=w*heat*.009*smoothstep(.0,.3,uv.y);}
       if(drops>0.){vec2 g=uv*vec2(8.,15.);g.y+=uTime*.16;vec2 id=floor(g);vec4 r=texture(uNoise,(id+.5)/64.);vec2 f=fract(g)-.5-(r.rg-.5)*.6;float k=smoothstep(.2*r.b+.02,0.,length(f*vec2(1.,.75)))*step(1.-drops*.75,r.a+.18);uv+=f*k*.10;}
       vec2 d=uv-blurC,u=uv*S;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
       vec3 c=T(u);float m=L(c),a=L(T(u+vec2(-.5,-.5)*px)),b=L(T(u+vec2(.5,-.5)*px)),e=L(T(u+vec2(-.5,.5)*px)),h=L(T(u+vec2(.5,.5)*px));float lo=min(m,min(min(a,b),min(e,h))),hi=max(m,max(max(a,b),max(e,h)));
       if(hi-lo>max(.03,hi*.08)){vec2 dr=vec2(-((a+b)-(e+h)),(a+e)-(b+h));dr=clamp(dr/(min(abs(dr.x),abs(dr.y))+max((a+b+e+h)*.03,.008)),-6.,6.)*px;vec3 A=.5*(T(u-dr/6.)+T(u+dr/6.)),B=A*.5+.25*(T(u-dr*.5)+T(u+dr*.5));float lb=L(B);c=lb<lo||lb>hi?A:B;}
       c+=texture(tB,uv).rgb*bloom*1.2;
       ${GRADE}gl_FragColor=vec4(c*(1.-fade),1.);}`,this.compU);
    // Büyütme: kenar yumuşatma iç çözünürlükte biter, sonra Catmull-Rom ile (taşma kırpılarak) ekrana büyütülür.
    // İkisi aynı geçişte olursa düşük çözünürlükte kenarlar noktalı/dikişli görünür.
    this.mUpS=this.fs(`varying vec2 vUv;uniform sampler2D t;uniform vec2 px,S;vec3 T(vec2 u){return texture(t,clamp(u,px*.5,S-px*.5)).rgb;}
      void main(){vec2 p=vUv*S/px,c=floor(p-.5)+.5,f=p-c;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2;vec2 a=(c-1.)*px,b=(c+w2/w12)*px,d=(c+2.)*px;
       vec4 s=vec4(T(vec2(b.x,a.y)),1.)*w12.x*w0.y+vec4(T(vec2(a.x,b.y)),1.)*w0.x*w12.y+vec4(T(b),1.)*w12.x*w12.y+vec4(T(vec2(d.x,b.y)),1.)*w3.x*w12.y+vec4(T(vec2(b.x,d.y)),1.)*w12.x*w3.y;
       vec3 A=T(c*px),B=T((c+vec2(1,0))*px),C=T((c+vec2(0,1))*px),D=T((c+1.)*px);
       gl_FragColor=vec4(clamp(s.rgb/s.a,min(min(A,B),min(C,D)),max(max(A,B),max(C,D))),1.);}`,{t:{value:null},S:this.uS,px:{value:new THREE.Vector2()}});
    this.mFX=this.fs(`varying vec2 vUv;uniform sampler2D t;uniform vec2 px,S;float L(vec2 p){return dot(texture(t,p).rgb,vec3(.299,.587,.114));}void main(){vec2 u=clamp(vUv*S,px,S-px);float m=L(u),a=L(u+vec2(-1,-1)*px),b=L(u+vec2(1,-1)*px),c=L(u+vec2(-1,1)*px),d=L(u+vec2(1,1)*px);float lo=min(m,min(min(a,b),min(c,d))),hi=max(m,max(max(a,b),max(c,d)));
      vec3 o=texture(t,u).rgb;if(hi-lo>max(.04,hi*.09)){vec2 dr=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float rd=max((a+b+c+d)*.03125,.0078);dr=clamp(dr/(min(abs(dr.x),abs(dr.y))+rd),-8.,8.)*px;vec3 A=.5*(texture(t,u-dr/6.).rgb+texture(t,u+dr/6.).rgb);vec3 B=A*.5+.25*(texture(t,u-dr*.5).rgb+texture(t,u+dr*.5).rgb);float lb=dot(B,vec3(.299,.587,.114));o=(lb<lo||lb>hi)?A:B;}
      else{vec3 e=(texture(t,u+vec2(px.x,0)).rgb+texture(t,u-vec2(px.x,0)).rgb+texture(t,u+vec2(0,px.y)).rgb+texture(t,u-vec2(0,px.y)).rgb)*.25;o=clamp(o+(o-e)*.22,0.,1.);}gl_FragColor=vec4(o,1.);}`,{t:{value:null},S:this.uS,px:{value:new THREE.Vector2()}});
  }
  setQuality(n){if(n==this.qName&&this.main)return;this.qName=n;this.applyQ();this.resize();if(this.texN&&this.texN!=this.q.tex)this.loadTextures().catch(()=>{})}
  applyQ(){const n=this.qName,q=this.q=this.Q[n];this.setLv(lvGet(n));this.shInit=0;this.sun.shadow.mapSize.set(q.shadow,q.shadow);this.sun.shadow.map?.dispose();this.sun.shadow.map=null;
    for(const m of Object.values(this.mats)){m.fragmentShader=q.lite?LITE_F:UBER_F;m.defines.NPL=q.npl;if(q.lite)m.defines.LITE=q.lite;else delete m.defines.LITE;m.needsUpdate=true}this.skyMat.defines=q.lite?{AURN:2}:{};this.skyMat.needsUpdate=true;this.buildPost()}
  // Tamponlar pencere boyutuna göre BİR KEZ kurulur. Dinamik çözünürlük yalnızca görüş alanını (viewport) küçültür:
  // oyun sırasında bellek ayırma, siyah kare ve takılma olmaz.
  // Mobil tarayıcının adres çubuğu açılıp kapanınca yalnız en/boy oranı güncellenir, tamponlar yeniden kurulmaz
  resize(){const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight);if(this.main&&this.rq==this.qName&&w===this.vw&&Math.abs(h-this.vh)<this.vh*.22){this.cam.aspect=w/h;this.cam.updateProjectionMatrix();return}this.vw=w;this.vh=h;const dpr=Math.min(devicePixelRatio||1,3);this.r.setPixelRatio(1);
    const s=Math.min(dpr,Math.sqrt(this.q.cap/(w*h)));const W=Math.max(160,Math.round(w*s)),H=Math.max(160,Math.round(h*s));this.cam.aspect=w/h;this.cam.updateProjectionMatrix();if(this.main&&W==this.FW&&H==this.FH&&this.rq==this.qName)return;this.FW=W;this.FH=H;this.rq=this.qName;
    this.r.setSize(W,H,false);for(const t of this.rts||[]){t.depthTexture?.dispose();t.dispose()}
    // R11F_G11F_B10F: 16 bit RGBA'nın yarı belleği ve bant genişliği; desteklenmezse RGBA16F
    const hf={...(this.r11?{type:THREE.UnsignedInt101111Type,format:THREE.RGBFormat}:{type:THREE.HalfFloatType}),minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false};
    this.main=new THREE.WebGLRenderTarget(W,H,{...hf,depthBuffer:true,samples:this.q.msaa,resolveDepthBuffer:!!this.q.blur});if(this.q.blur)this.main.depthTexture=new THREE.DepthTexture(W,H,THREE.UnsignedIntType);
    const lt=this.q.lite;this.bl=[];let bw=lt?W>>1:W,bh=lt?H>>1:H;for(let i=0;i<(lt?4:6);i++){bw=Math.max(2,bw>>1);bh=Math.max(2,bh>>1);this.bl.push(new THREE.WebGLRenderTarget(bw,bh,hf))}
    const by={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false},one=k=>k?1:0;this.rRT=new THREE.WebGLRenderTarget(this.q.rays?W>>2:1,this.q.rays?H>>2:1,hf);this.aoRT=new THREE.WebGLRenderTarget(this.q.ao?W>>1:1,this.q.ao?H>>1:1,by);
    this.ldr=new THREE.WebGLRenderTarget(lt?1:W,lt?1:H,by);this.aa=new THREE.WebGLRenderTarget(lt?1:W,lt?1:H,by);this.rts=[this.main,...this.bl,this.rRT,this.aoRT,this.ldr,this.aa];this.view()}
  view(){this.W=Math.max(120,Math.round(this.FW*this.dyn));this.H=Math.max(120,Math.round(this.FH*this.dyn));this.main.viewport.set(0,0,this.W,this.H);this.ldr.viewport.set(0,0,this.W,this.H);this.aa.viewport.set(0,0,this.W,this.H);this.uS.value.set(this.W/this.FW,this.H/this.FH)}
  // Üzerine tamamen yazılacak hedefin eski içeriği atılır: telefon GPU'su onu bellekten geri okumaz
  pass(m,rt){this.fsM.material=m;this.r.setRenderTarget(rt);if(rt&&!m.transparent){const g=this.r.getContext();g.invalidateFramebuffer(g.FRAMEBUFFER,[g.COLOR_ATTACHMENT0])}this.r.render(this.fsS,this.fsC)}
  // Güneş gölgesi kamerası: oyuncunun önünü kapsar, titremeyi önlemek için teksel ızgarasına oturtulur.
  aimSun(x,y,z){const d=U.uSunDir.value,L=this.sun,t=48/this.q.shadow*4;x=Math.round(x/t)*t;y=Math.round(y/t)*t;z=Math.round(z/t)*t;L.target.position.set(x,y,z);L.position.set(x+d.x*95,y+Math.max(d.y,.12)*95,z+d.z*95)}
  render(frame){const r=this.r,cam=this.cam;if(this.lost)return;r.info.reset();cam.updateMatrixWorld();this.uInv.value.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse).invert();U.uPix.value=2*Math.tan(cam.fov*Math.PI/360)/this.H;
    if(!frame)this.envInit=this.shInit=0;this.fn=(this.fn||0)+1;frame=this.fn;if(frame%(this.q.env*(this.eco?2:1))===0||!this.envInit){U.uEnv.value=this.envDummy;this.pass(this.envMat,this.envRT);this.envInit=1}U.uEnv.value=this.envRT.texture;
    const so=this.eco==2&&this.q.lite;this.sun.shadow.intensity=so?0:1;if(!this.shInit||!so&&frame%(this.q.sh+this.eco)==0){r.shadowMap.needsUpdate=true;this.shInit=1}
    r.setRenderTarget(this.main);r.clear();r.render(this.scene,cam);const m=this.main,rt=m.texture,dt=m.depthTexture,FW=this.FW,FH=this.FH,S=this.uS.value,lt=this.q.lite;if(lt){const g=r.getContext();g.invalidateFramebuffer(g.FRAMEBUFFER,[g.DEPTH_ATTACHMENT])}
    const nb=lt&&this.eco==2?2:this.bl.length;let src=rt,sw=FW,sh=FH;for(let i=0;i<nb;i++){const u=this.mDown.uniforms;u.t.value=src;u.px.value.set(1/sw,1/sh);if(i)u.S.value.set(1,1);else u.S.value.copy(S);u.th.value=i?0:1.15;this.pass(this.mDown,this.bl[i]);src=this.bl[i].texture;sw=this.bl[i].width;sh=this.bl[i].height}
    for(let i=nb-1;i>0;i--){const u=this.mUp.uniforms;u.t.value=this.bl[i].texture;u.px.value.set(1/this.bl[i].width,1/this.bl[i].height);this.pass(this.mUp,this.bl[i-1])}
    if(lt){const c=this.compU;c.t.value=rt;c.tB.value=this.bl[0].texture;c.px.value.set(1/FW,1/FH);this.pass(this.mLite,null);return}
    if(this.q.rays){const v=(this._sv||(this._sv=V3())).copy(U.uSunDir.value).multiplyScalar(900).add(cam.position).project(cam),u=this.mRays.uniforms;const ok=v.z<1&&Math.abs(v.x)<1.6&&Math.abs(v.y)<1.6&&this.eco<2,I=ok?.55*(1-U.uFogP.value.w)*Math.min(1,U.uFogSun.value.r):0;u.sun.value.set(v.x*.5+.5,v.y*.5+.5);u.I.value=I;u.t.value=rt;u.tD.value=dt;if(I>.004||this.rayOn){this.pass(this.mRays,this.rRT);this.rayOn=I>.004}}
    if(this.q.ao){const u=this.mAO.uniforms;u.tD.value=dt;u.iP.value.copy(cam.projectionMatrixInverse);u.asp.value.set(cam.projectionMatrix.elements[0]*.5,cam.projectionMatrix.elements[5]*.5);this.pass(this.mAO,this.aoRT)}
    const c=this.compU;c.t.value=rt;c.tD.value=dt||null;c.tB.value=this.bl[0].texture;c.tR.value=this.rRT.texture;c.tAO.value=this.aoRT.texture;c.px.value.set(1/FW,1/FH);
    this.pass(this.mComp,this.ldr);const u=this.mFX.uniforms;u.t.value=this.ldr.texture;u.px.value.set(1/FW,1/FH);if(this.dyn>.995)this.pass(this.mFX,null);else{this.pass(this.mFX,this.aa);const v=this.mUpS.uniforms;v.t.value=this.aa.texture;v.px.value.set(1/FW,1/FH);this.pass(this.mUpS,null)}}
  setLv(n){const l=LV[n];this.lv=n;this.dyn=l.d;this.eco=l.e;this.half=!!l.h;this.ad=null;if(this.main)this.view()}
  // Ekranın yenileme aralığı (vs) ölçülür, kareler onun tam katına oturtulur: telefonda en çok 60, zorlanınca sabit 30
  // Aralık, son karelerin alt çeyreğinden bulunur; telefonda bilinen ekran hızlarına oturtulur (tek tük erken gelen kare ölçümü bozmaz)
  pace(raw){const R=this.rw||(this.rw=[]);if(raw>3&&raw<60)R.push(raw);if(R.length>=45){const v=R.sort((a,b)=>a-b)[11];this.rw=[];this.vs=this.phone?[16.667,11.111,8.333,6.944].reduce((a,b)=>Math.abs(Math.log(b/v))<Math.abs(Math.log(a/v))?b:a):Math.min(16.9,Math.max(4,v))}const v=this.vs;return this.gap=v*(this.half||this.fps=='30'?Math.max(1,Math.floor(34.5/v)):this.phone?Math.max(1,Math.floor(17.2/v)):1)}
  // Telefonun ısı uyarısı (0-4): izin verilen en iyi kademe kademeli düşer, soğuyunca kendiliğinden geri çıkar
  heat(n){this.hot=n}
  get floor(){return[0,0,1,3,5,6][this.hot||0]||0}
  // Kare hızına göre uyum: yaklaşık her saniye bakılır. Yetişmiyorsa bir (çok geride ise iki) kademe iner; uzun süre rahatsa bir kademe çıkmayı dener.
  // Çıkış tutmazsa sonraki deneme katlanarak ertelenir, böylece görüntü ileri geri oynamaz. Bulunan kademe sonraki açılış için saklanır.
  adapt(ms){const a=this.ad||(this.ad={t:0,n:0,late:0,ok:0,skip:900});if(ms>250){a.t=a.n=a.late=0;return}if(a.skip>0){a.skip-=ms;return}a.t+=ms;a.n++;const G=this.phone?Math.max(this.gap,16.667):this.gap;if(ms>G*1.5)a.late++;if(a.t<1000)return;
    const top=this.fps=='60'?4:LV.length-1,fl=Math.min(top,this.floor);if(this.lv<fl){this.setLv(this.lv+1);this.ad={t:0,n:0,late:0,ok:0,skip:4000};return}
    const avg=a.t/a.n,g=G,slow=avg>g*1.12||a.late>a.n*.12;a.t=a.n=a.late=0;const now=performance.now();
    if(slow){a.ok=0;if(++a.bad<2&&avg<g*1.3)return;a.bad=0;if(this.lv<top){if(this.up&&now-this.up<9000)this.hold=now+(this.bk=Math.min(600000,(this.bk||30000)*2));this.up=0;this.setLv(Math.min(top,this.lv+(avg>g*1.7?2:1)));lvSet(this.qName,this.lv)}}
    else{a.bad=0;if(++a.ok>=(this.half?20:10)&&this.lv>fl&&now>(this.hold||0)){this.up=now;this.setLv(this.lv-1);lvSet(this.qName,this.lv)}}}
  // Bağlam kaybından sonra: dokular yeniden yüklenir, ortam ve gölge haritası baştan çizilir
  async restore(){this.envInit=0;this.shInit=0;this.main=null;this.resize();await this.loadTextures();this.lost=0}
  get viewDist(){return this.q.view*(this.eco==2?.72:this.eco?.86:1)}
}
