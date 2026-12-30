// Paylaşılan GLSL parçaları: gökyüzü, sis, IBL, uber materyal.
// Ters kenarlı smoothstep GLSL'de tanımsızdır (bazı telefon GPU'larında siyah/titrek piksel) -> güvenli sürüm
export const SST=`float sst(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
#define smoothstep sst
`;
export const COMMON=/*glsl*/`
uniform float uTime;uniform vec3 uSunDir,uSunCol,uAmbS,uAmbG,uFogCol,uFogSun;uniform vec4 uFogP;// yoğunluk,yükseklik,düşüm,kapalı mekan
uniform sampler2D uNoise,uEnv;uniform float uEnvI;uniform vec4 uPL[6];uniform vec3 uPC[6];
${SST}// NaN/sonsuz pikseller bloom ile kareye yayılıp siyah blok yapar -> kaynağında temizle
vec3 safe(vec3 c){return any(isnan(c))||any(isinf(c))?vec3(0.):clamp(c,vec3(0.),vec3(60.));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec4 nz(vec2 p){return texture(uNoise,p);}
vec2 eq(vec3 d){return vec2(atan(d.x,-d.z)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);}
vec3 env(vec3 d,float l){return textureLod(uEnv,eq(d),l).rgb;}
vec3 fogColor(vec3 v){float s=max(dot(v,uSunDir),0.);return uFogCol+uFogSun*(pow(s,5.)*.55+pow(s,40.)*.6);}
float fogAmt(vec3 wp){vec3 v=wp-cameraPosition;float l=length(v);float h=exp(-max((cameraPosition.y+wp.y)*.5-uFogP.y,0.)*uFogP.z);
 return 1.-exp(-pow(l*uFogP.x,1.35)*mix(.35,1.,h));}
vec3 applyFog(vec3 c,vec3 wp){vec3 v=normalize(wp-cameraPosition);return mix(c,fogColor(v),fogAmt(wp));}
`;
export const SKY=/*glsl*/`
uniform vec3 uTop,uMid,uHor,uCloudA,uCloudB;uniform vec4 uSkyP;// aurora,yıldız,bulut,fırtına
uniform vec3 uAurA,uAurB;uniform float uFlash,uWarp;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// Perde aurora: her katman, azimuta bağlı keskin alt kenar + yukarı sönen dikey ışınlar.
vec3 aurora(vec3 d){float el=asin(clamp(d.y,-1.,1.)),az=atan(d.x,-d.z);vec3 c=vec3(0);

#ifndef AURN
#define AURN 4
#endif
 for(int i=0;i<AURN;i++){float f=float(i);
  float a=az*.159+f*.271;float n=nz(vec2(a*.55+uTime*.0021*(1.+f*.4),.13+f*.21)).r,n2=nz(vec2(a*1.9-uTime*.004,.57+f*.13)).g;
  float base=.03+f*.085+(n-.42)*.52+(n2-.5)*.13;float h=el-base;
  float ray=nz(vec2(a*9.+uTime*.006*(f-1.5),.31+f*.2+el*.012)).b*.6+nz(vec2(a*31.+uTime*.01,.77+el*.02)).r*.55;ray=smoothstep(.25,.95,ray);
  float len=.1+.42*nz(vec2(a*2.4-uTime*.003,.9)).g;float k=smoothstep(-.012,.03,h)*exp(-max(h,0.)/len);
  k*=.10+1.3*ray*ray;k*=smoothstep(.30,.72,nz(vec2(a*1.1+uTime*.0015,.41+f*.17)).r+.12);
  float edge=exp(-abs(h-.012)*26.);
  c+=mix(uAurA,uAurB,smoothstep(.03,.34,h))*k*(1.-.14*f)+uAurA*edge*k*.9;}
 return c*smoothstep(-.02,.06,d.y)*(1.+.22*float(4-AURN));}
vec3 sky(vec3 d,bool hi){
 if(uWarp>0.){float w=nz(d.xy*.35+uTime*.004).r-.5;d=normalize(d+vec3(w,nz(d.zy*.3-uTime*.003).g-.5,w)*uWarp);}
 float y=max(d.y,0.);vec3 c=mix(uHor,uMid,smoothstep(0.,.24,y));c=mix(c,uTop,smoothstep(.14,.75,y));
 float s=max(dot(d,uSunDir),0.);float hz=exp(-y*5.);
 c+=uFogSun*(pow(s,4.)*.35*hz+pow(s,22.)*.5+pow(s,180.)*1.2);
 if(uSkyP.y>0.&&hi){vec3 q=d*170.;vec3 g=floor(q);float h=h21(g.xy+g.z*17.3);vec3 r=fract(q)-.5;
  c+=step(.9965,h)*smoothstep(.34,.0,length(r))*uSkyP.y*(.5+2.*h21(g.zy))*(.7+.3*sin(uTime*3.+h*900.))*smoothstep(.02,.2,d.y);}
 if(uSkyP.x>0.)c+=aurora(d)*uSkyP.x;
 if(uSkyP.z>0.&&d.y>0.005){vec2 p=d.xz/(d.y+.12);vec2 w=vec2(nz(p*.031+uTime*.0004).r,nz(p*.027+7.3).g)-.5;
  p=p*vec2(.055,.10)+w*.32+uTime*.0009;p=mat2(.86,.5,-.5,.86)*p;
  float n=nz(p).r*.5+nz(p*2.3+.3).g*.27+nz(p*vec2(5.1,3.)+.7).b*.15+nz(p*vec2(13.,7.)).r*.08;
  float cov=mix(.72,.28,uSkyP.z);float k=smoothstep(cov,cov+.24,n);float lit=smoothstep(cov+.34,cov,n);
  vec3 cc=mix(uCloudB,uCloudA,clamp(lit*.75+pow(s,3.)*.6,0.,1.));cc+=uFogSun*pow(s,8.)*.7*lit;
  c=mix(c,cc,k*.92*smoothstep(.005,.12,d.y));}
 c+=vec3(.55,.65,1.)*uFlash*(.25+nz(d.xz*.2).r*.9);
 return c;}
`;
// Katman sabitleri: karo ölçeği(1/m), metaliklik, doygunluk
const T=[.22,.10,.13,.45,.42,.5,.42,.3,.16,.24,.2,.22,.2,.3,1.6,.9],M=[0,0,0,0,0,.45,.6,0,0,0,0,0,0,0,0,0],S=[.4,.35,1,.8,.8,.75,.2,.85,.3,.5,.7,1,.8,.8,0,0];
const B=[1,1.25,1,1.3,1.35,1.3,2.4,1.25,1.7,1.1,1.3,1,1.25,1.3,1.2,1.1];// Tablo köşe başına okunur, piksele hazır gider. Piksel gölgelendiricide sabit diziyi değişken sırayla okumak
// her pikselde bütün tabloyu belleğe açtırıyordu: tek başına kare süresinin dörtte üçüydü.
export const LAY=T.map((t,i)=>[t,M[i],S[i],B[i]]);const LV=`flat varying vec4 vLy;flat varying float vLm;`;
export const UBER_V=/*glsl*/`
uniform vec4 uLay[16];${LV}
attribute vec4 tint;attribute vec4 mat;varying vec3 vRl,vN,vP,vNL;varying vec4 vT;varying vec2 vC;flat varying ivec2 vL;varying float vR;
uniform float uTime,uPix;uniform vec4 uRng;
#ifdef LITE
uniform vec3 uSunDir,uSunCol,uAmbS,uAmbG,uFogCol,uFogSun;uniform vec4 uFogP;uniform sampler2D uEnv;uniform float uEnvI;uniform vec4 uPL[6];uniform vec3 uPC[6];
varying vec4 vFg;varying mediump vec3 vAm,vPt;
#endif
#include <common>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#ifdef SWAY
uniform float uWind;
#endif
void main(){
 #include <beginnormal_vertex>
 #include <skinbase_vertex>
 #include <skinnormal_vertex>
 #include <defaultnormal_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 float sc=length(modelMatrix[1].xyz);vR=.5;
 #ifdef USE_INSTANCING
  sc*=length(instanceMatrix[1].xyz);vec2 ih=mod(floor((modelMatrix*instanceMatrix[3]).xz*2.),289.);vR=fract(sin(dot(ih,vec2(12.98,78.23)))*4375.5);
  #ifdef SWAY
   float sw=max(transformed.y,0.);transformed.xz+=(vec2(sin(uTime*1.3+vR*30.),cos(uTime*1.1+vR*20.))*.012+sin(uTime*3.7+transformed.x*2.+vR*9.)*.006)*sw*uWind;
  #endif
  #ifdef BOB
   transformed.y+=sin(uTime*.7+vR*40.)*.045+transformed.x*sin(uTime*.5+vR*20.)*.03;
  #endif
 #endif
 // İnce çelik (ray, travers, ayak) uzakta 1 pikselin altına inip kopmasın: piksel ayak izi kadar kalınlaştır
 if(mat.z<-1.5){vec4 q=vec4(transformed,1.);
  #ifdef USE_INSTANCING
   q=instanceMatrix*q;
  #endif
  transformed+=normal*max(-(modelViewMatrix*q).z*uPix*.5-.008,0.);}
 #include <project_vertex>
 #include <worldpos_vertex>
 #include <shadowmap_vertex>
 vec4 w=vec4(transformed,1.);
 #ifdef USE_INSTANCING
  w=instanceMatrix*w;
 #endif
 vec3 vW=(modelMatrix*w).xyz;vRl=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;vN=normalize((vec4(transformedNormal,0.)*viewMatrix).xyz);
 #ifdef WORLDMAP
  vP=vW;vNL=vN;
 #else
  vP=position*sc;vNL=normal;
 #endif
 vT=tint;vC=mat.zw;
 #ifdef FARM
  vT=vec4(uRng.rgb,0.);vC.x=uRng.w;
 #endif
 vL=ivec2(mat.xy+.5);vLy=uLay[vL.x];vLm=uLay[vL.y].x;
 #ifdef LITE
 // Hafif yol: sis, ortam ışığı ve fenerler köşe başına hesaplanır (piksel başına değil)
 float ds=length(vRl);vec3 vd=vRl/max(ds,1e-4);float fs=max(dot(vd,uSunDir),0.),f2=fs*fs,f4=f2*f2,f8=f4*f4;
 float fh=exp(-max((cameraPosition.y+vW.y)*.5-uFogP.y,0.)*uFogP.z);vFg=vec4(uFogCol+uFogSun*(f4*fs*.55+f8*f8*f8*f8*f8*.6),1.-exp(-pow(ds*uFogP.x,1.35)*mix(.35,1.,fh)));
 #ifdef FARM
 vFg.a=min(.86,vFg.a*.62+.12);
 #endif
 vec3 nn=vN;
 #ifdef DOUBLE_SIDED
 if(dot(nn,vd)>0.)nn=-nn;
 #endif
 vAm=mix(uAmbG,uAmbS,nn.y*.5+.5)+textureLod(uEnv,vec2(atan(nn.x,-nn.z)*.15915494+.5,asin(clamp(nn.y,-1.,1.))*.31830989+.5),5.).rgb*uEnvI*.55;
 #ifdef ENCL
 vAm*=mix(.16,1.,uFogP.w);
 #endif
 vPt=vec3(0.);
 #ifndef FARM
 for(int i=0;i<NPL;i++){vec3 L=uPL[i].xyz-vW;float dl=length(L);if(dl<uPL[i].w){float at=1.-dl/uPL[i].w;vPt+=uPC[i]*(at*at/(1.+dl*dl*.03)*(max(dot(nn,L/dl),0.)*.85+.15));}}
 #endif
 #endif
}`;
export const UBER_F=/*glsl*/`
precision highp sampler2DArray;
${COMMON}
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform sampler2DArray uAlb,uNrm;uniform float uWet,uGhost,uRim,uEmis;uniform vec3 uRimC;
// vRl: kameraya göre konum. Başlangıçtan 10 km ötede bile türevler ve normaller hassas kalır
varying vec3 vRl,vN,vP,vNL;varying vec4 vT;varying vec2 vC;flat varying ivec2 vL;varying float vR;
${LV}
uniform vec3 uCrk;
vec2 ax(vec3 p,int a){return a==0?p.zy:a==1?p.xz:p.xy;}
void main(){
 #ifdef GHOST
  if(uGhost>0.&&ign(gl_FragCoord.xy+uTime*60.)<uGhost)discard;
 #endif
 vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 vW=vRl+cameraPosition,toC=-vRl;float dist=length(toC);vec3 V=toC/dist;
 float dn=ign(gl_FragCoord.xy);
 vec3 b=pow(abs(vNL),vec3(9.));b/=max(b.x+b.y+b.z,1e-5);int a=dn<b.x?0:dn<b.x+b.y?1:2;
 
 #ifdef WORLDMAP
 vec3 px=dFdx(vRl),py=dFdy(vRl);
 #else
 vec3 px=dFdx(vP),py=dFdy(vP);
 #endif
 int l=vL.x;float s=vLy.x;vec2 q=ax(vP,a),qx=ax(px,a),qy=ax(py,a);
 vec2 uv=q*s;vec3 alb=textureGrad(uAlb,vec3(uv,l),qx*s,qy*s).rgb;vec3 nr=textureGrad(uNrm,vec3(uv,l),qx*s,qy*s).rgb;
 float macro=nz(q*.013+vR).r*.6+nz(q*.061).g*.4;
 alb=mix(vec3(dot(alb,vec3(.3,.6,.1))),alb,vLy.z);alb*=vLy.w;float metal=vLy.y;float ice=vC.y;vec3 tn=vT.rgb*2.;
 bool pol=vC.x<-1.5;if(pol){alb=vec3(.40);metal=vC.y;ice=0.;nr=vec3(.5,.5,mix(.38,.17,vC.y));}// pürüzsüz çelik: cov=-2, ice=metallik
 // Buz: kırılmış bakış yönüyle içeride ikinci bir çatlak katmanı (paralaks derinlik)
 if(ice>.01){vec3 rv=-refract(-V,N,.76);vec2 off=ax(rv,a)*.55;vec3 deep=textureGrad(uAlb,vec3((q+off)*s*.63+.37,2),qx*s,qy*s).rgb;
  alb=mix(alb,alb*.45+deep*deep*.85,ice*.75);
 #ifndef ENCL
  alb=mix(vec3(dot(alb,vec3(.25,.55,.2))),alb,.55)*mix(1.,1.12,smoothstep(.2,.9,N.y));// açık havada buz: soluk ve kar tozlu
 #endif
 }
 alb*=tn*(pol?.9+macro*.2:.62+macro*.76);
 float cov=vC.x>0.?smoothstep(0.,.3,N.y-(1.-vC.x)*1.05+(macro-.5)*.7+(nr.b-.5)*.2):0.;
 if(cov>.01){int m=vL.y;float t=vLm;vec3 ca=textureGrad(uAlb,vec3(q*t,m),qx*t,qy*t).rgb;
  #ifdef LOW
  vec3 cn=vec3(.5,.5,.8);
  #else
  vec3 cn=textureGrad(uNrm,vec3(q*t,m),qx*t,qy*t).rgb;
  #endif

  if(m==0)ca*=1.2*mix(vec3(.82,.92,1.08),vec3(1.05),macro);
  alb=mix(alb,ca,cov);nr=mix(nr,cn,cov);metal*=1.-cov;ice*=1.-cov*.85;}
 // Türev tabanlı teğet uzayı
 vec2 nxy=(nr.xy*2.-1.)*(ice>.3?.75:1.)*clamp(1.6-dist*.012,.35,1.);
 vec3 dp1=dFdx(vRl),dp2=dFdy(vRl);vec3 d2=cross(dp2,N),d1=cross(N,dp1);vec3 Tn=d2*qx.x+d1*qy.x,Bn=d2*qx.y+d1*qy.y;
 float im=inversesqrt(max(max(dot(Tn,Tn),dot(Bn,Bn)),1e-20));vec3 n=normalize(Tn*im*nxy.x+Bn*im*nxy.y+N*sqrt(max(1.-dot(nxy,nxy),.05)));
 float rough=clamp(nr.b,.08,1.);if(cov>.5&&vL.y==0)rough=.75;
 float wet=uWet*smoothstep(.2,.8,N.y*.5+.5)*(1.-ice);wet*=smoothstep(.25,.6,macro+uWet*.3);rough=mix(rough,.12,wet*.85);alb*=1.-.45*wet;
 if(ice>.3)rough=clamp(rough*.62,.09,.6);
 float nl=dot(n,uSunDir),nv=clamp(dot(n,V),.03,1.);float sh=nl>-.4?getShadowMask():1.;
 float occ=clamp(1.-dot(nxy,nxy)*.7,.3,1.);
 #ifdef ENCL
  sh*=uFogP.w;
 #endif
 vec3 dif=uSunCol*max(nl,0.)*sh;
 vec3 amb=mix(uAmbG,uAmbS,n.y*.5+.5);amb+=env(n,5.)*uEnvI*.55;amb*=occ;
 #ifdef ENCL
  amb*=mix(.16,1.,uFogP.w);
 #endif
 vec3 f0=mix(vec3(ice>.3?.05:.04),alb,metal);f0=mix(f0,vec3(.06),wet);
 vec3 H=normalize(V+uSunDir);float nh=max(dot(n,H),0.);float r2=rough*rough;r2*=r2;float D=r2/(3.1416*pow(nh*nh*(r2-1.)+1.,2.)+1e-4);
 float G=.25/mix(nv*max(nl,.01),1.,.35+rough*.4);vec3 Fh=f0+(1.-f0)*pow(1.-clamp(dot(H,V),0.,1.),5.);
 vec3 spec=uSunCol*min(D*G,18.)*Fh*max(nl,0.)*sh;
 vec3 Fr=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);vec3 R=reflect(-V,n);
 spec+=mix(env(R,rough*5.5)*uEnvI,uAmbS*.7,uFogP.w*.8)*Fr*occ;
 for(int i=0;i<NPL;i++){float iq=ice*.35;vec3 L=uPL[i].xyz-vW;float dl=length(L);if(dl<uPL[i].w){L/=dl;float at=pow(1.-dl/uPL[i].w,2.)/(1.+dl*dl*.03);
   float pl=dot(n,L);dif+=uPC[i]*at*(max(pl,0.)*(1.-ice*.45)+iq*max(-pl,0.)+iq*.4);vec3 hh=normalize(L+V);
   spec+=uPC[i]*at*pow(max(dot(n,hh),0.),mix(90.,8.,rough))*f0*mix(9.,1.,rough);}}
 vec3 c=alb*(1.-metal)*(dif*.9+amb)+spec;
 if(ice>.01){float th=pow(max(dot(-V,normalize(uSunDir+N*.35)),0.),3.);float wr=max(nl*.5+.5,0.);
  vec3 tl=vec3(.10,.55,.78)*tn;c+=ice*tl*(uSunCol*(th*.75+wr*wr*.14)*mix(sh,1.,.45)+uAmbS*(.35+.5*pow(1.-nv,2.))+env(-N,5.)*uEnvI*.25)*(.45+macro*.9);}
 c+=vT.rgb*2.*vT.a*uEmis;
 if(vC.x<-.1&&!pol){vec2 k=q*.085;k+=(nz(q*.03).rg-.5)*.25;float e=abs(nz(k).r-.5),e2=abs(nz(k*2.7+.3).g-.5);float g=smoothstep(.022,.0,e)+smoothstep(.013,0.,e2)*.45;g*=smoothstep(.35,.65,nz(q*.02+.6).b);c+=uCrk*(g*3.2+smoothstep(.09,0.,e)*.16)*(.75+.25*sin(uTime*1.7+q.x));}
 #ifdef GHOST
  c+=uRimC*pow(1.-nv,3.)*uRim;
 #endif
  #ifdef FARM
  gl_FragColor=vec4(safe(mix(c,fogColor(-V),min(.86,fogAmt(vW)*.62+.12))),1.);
 #else
  gl_FragColor=vec4(safe(applyFog(c,vW)),1.);
 #endif
}`;

// Telefon yolu. Aynı malzeme verisi ve renkler; piksel başına 4-6 doku okuması, tek gölge okuması, döngü ve türev yok.
// Tam yol piksel başına ~25 okuma yapıyordu: orta sınıf telefon düşük ayarda bile kaldıramıyordu.
export const LITE_F=/*glsl*/`
precision mediump sampler2DArray;
uniform highp float uTime;uniform vec3 uSunDir,uSunCol,uAmbS,uCrk,uRimC;uniform vec4 uFogP,uPL[6];uniform vec3 uPC[6];uniform sampler2D uNoise,uEnv;uniform float uEnvI,uWet,uGhost,uRim,uEmis;uniform sampler2DArray uAlb,uNrm;
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
varying vec3 vRl,vN,vP,vNL;varying vec4 vT;varying vec2 vC;flat varying ivec2 vL;varying float vR;varying vec4 vFg;varying mediump vec3 vAm,vPt;
${LV}
${SST}vec4 nz(vec2 p){return texture(uNoise,p);}
mediump float shade(){mediump float v=1.;
 #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
 vec3 c=vDirectionalShadowCoord[0].xyz;c.z+=directionalLightShadows[0].shadowBias;vec2 e=abs(c.xy-.5);
 if(receiveShadow&&max(e.x,e.y)<.5&&c.z<=1.)v=mix(1.,texture(directionalShadowMap[0],c),directionalLightShadows[0].shadowIntensity);
 #endif
 return v;}
void main(){
 #ifdef GHOST
  if(uGhost>0.&&fract(52.9829189*fract(dot(gl_FragCoord.xy+uTime*60.,vec2(.06711056,.00583715))))<uGhost)discard;
 #endif
 int l=vL.x,m=vL.y;mediump vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 V=normalize(-vRl),an=abs(vNL);
 int a=an.y>max(an.x,an.z)?1:an.x>an.z?0:2;vec2 q=a==0?vP.zy:a==1?vP.xz:vP.xy;
 mediump vec3 alb=texture(uAlb,vec3(q*vLy.x,l)).rgb,ca=texture(uAlb,vec3(q*vLm,m)).rgb;mediump float macro=nz(q*.013+vR).r;
 #if LITE>1
 mediump vec3 nr=texture(uNrm,vec3(q*vLy.x,l)).rgb;
 #else
 mediump vec3 nr=vec3(.5,.5,.55+.3*(.5-alb.g));
 #endif
 alb=mix(vec3(dot(alb,vec3(.3,.6,.1))),alb,vLy.z)*vLy.w;mediump float metal=vLy.y,ice=vC.y;mediump vec3 tn=vT.rgb*2.;
 bool pol=vC.x<-1.5;if(pol){alb=vec3(.40);metal=vC.y;ice=0.;nr=vec3(.5,.5,mix(.38,.17,vC.y));}
 #ifndef ENCL
 if(ice>.01)alb=mix(vec3(dot(alb,vec3(.25,.55,.2))),alb,.55)*mix(1.,1.12,smoothstep(.2,.9,N.y));
 #endif
 alb*=tn*(pol?.9+macro*.2:.62+macro*.76);
 mediump float cov=vC.x>0.?smoothstep(0.,.3,N.y-(1.-vC.x)*1.05+(macro-.5)*.7+(nr.b-.5)*.2):0.;
 if(m==0)ca*=1.2*mix(vec3(.82,.92,1.08),vec3(1.05),macro);
 alb=mix(alb,ca,cov);metal*=1.-cov;ice*=1.-cov*.85;
 mediump float rough=clamp(mix(nr.b,.75,cov),.08,1.),occ=1.;mediump vec3 n=N;
 #if LITE>1
 mediump vec2 nx=(nr.xy*2.-1.)*(1.-cov*.6);n=normalize(N+(a==0?vec3(0.,nx.y,nx.x):a==1?vec3(nx.x,0.,nx.y):vec3(nx,0.)));occ=clamp(1.-dot(nx,nx)*.7,.3,1.);
 #endif
 mediump float wet=uWet*smoothstep(.2,.8,N.y*.5+.5)*(1.-ice)*smoothstep(.25,.6,macro+uWet*.3);rough=mix(rough,.12,wet*.85);alb*=1.-.45*wet;if(ice>.3)rough=clamp(rough*.62,.09,.6);
 float nl=dot(n,uSunDir),nv=clamp(dot(n,V),.03,1.);mediump float sh=nl>-.2?shade():1.;
 #ifdef ENCL
 sh*=uFogP.w;
 #endif
 mediump vec3 dif=uSunCol*(max(nl,0.)*sh)+vPt,amb=vAm*occ,f0=mix(mix(vec3(.045),alb,metal),vec3(.06),wet);
 float fr=1.-nv;fr*=fr;fr=fr*fr*(1.-nv);
 mediump vec3 Fr=f0+(max(vec3(1.-rough),f0)-f0)*fr,sp=uAmbS*.7;
 // ortam yansıması yalnız parlak yüzeyde okunur (çelik, buz, ıslak zemin)
 if(rough<.5){vec3 R=reflect(-V,n);sp=mix(textureLod(uEnv,vec2(atan(R.x,-R.z)*.15915494+.5,asin(clamp(R.y,-1.,1.))*.31830989+.5),rough*5.5).rgb*uEnvI,sp,uFogP.w*.8);}
 sp*=Fr*occ;
 #ifndef FARM
 float nh=max(dot(n,normalize(V+uSunDir)),0.),r2=rough*rough;r2*=r2;float k=nh*nh*(r2-1.)+1.;sp+=uSunCol*(min(r2/(3.1416*k*k+1e-4)*.25/mix(nv*max(nl,.01),1.,.35+rough*.4),18.)*max(nl,0.)*sh)*f0;
 // fenerin çelikteki parıltısı
 if(metal>.3){vec3 L=uPL[0].xyz-cameraPosition-vRl;float dl=length(L),at=max(1.-dl/uPL[0].w,0.);L/=dl;sp+=uPC[0]*(at*at/(1.+dl*dl*.03)*pow(max(dot(n,normalize(L+V)),0.),mix(90.,8.,rough))*mix(9.,1.,rough))*f0;}
 #endif
 vec3 c=alb*(1.-metal)*(dif*.9+amb)+sp;
 if(ice>.01){mediump float wr=max(nl*.5+.5,0.),th=max(dot(-V,uSunDir),0.);c+=ice*vec3(.10,.55,.78)*tn*(uSunCol*(th*th*th*.75+wr*wr*.14)*mix(sh,1.,.45)+uAmbS*(.35+.5*(1.-nv)*(1.-nv))+vAm*.15)*(.45+macro*.9);}
 c+=vT.rgb*2.*vT.a*uEmis;
 if(vC.x<-.1&&!pol){vec2 k=q*.085;k+=(nz(q*.03).rg-.5)*.25;float e=abs(nz(k).r-.5);float g=smoothstep(.022,.0,e);c+=uCrk*(g*2.6+smoothstep(.09,0.,e)*.16)*(.75+.25*sin(uTime*1.7+q.x));}
 #ifdef GHOST
 c+=uRimC*((1.-nv)*(1.-nv)*(1.-nv)*uRim);
 #endif
 gl_FragColor=vec4(clamp(mix(c,vFg.rgb,vFg.a),0.,60.),1.);
}`;
