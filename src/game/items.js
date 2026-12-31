// Toplanabilirler + güç görselleri
import * as THREE from '../../vendor/three.module.js';
import {Builder,L,xf,ico,cyl,tube,cube,warp} from '../gen/geo.js';import {COMMON,SST} from '../render/shaders.js';import {U} from '../render/engine.js';import {TAU} from '../core/util.js';
const E=(c,e=.6)=>({l:L.SNOW,c,e}),gold={l:L.METAL,c:[1.9,1.4,.5],e:.12},st={l:L.STONE,c:[1.1,1,.85]};
const G={
 shard:b=>{for(const[x,y,s,r]of[[0,0,1,0],[.1,-.05,.62,.5],[-.09,-.08,.5,-.55]])b.add(warp(ico(0),(a,c,d)=>[a*.12*s+x,c*.3*s+y,d*.12*s]),{l:L.ICE,c:[1.5,.5,.05],e:.5,ice:.3},xf(0,0,0,0,r*2,r),{flat:1})},
 // lav üstünde turuncu seçilmez: Volkan'da camgöbeği
 shardC:b=>{for(const[x,y,s,r]of[[0,0,1,0],[.1,-.05,.62,.5],[-.09,-.08,.5,-.55]])b.add(warp(ico(0),(a,c,d)=>[a*.12*s+x,c*.3*s+y,d*.12*s]),{l:L.ICE,c:[.35,1.8,1.45],e:.62,ice:.3},xf(0,0,0,0,r*2,r),{flat:1})},
 crystal:b=>{b.add(cyl(6,1,v=>.17,.34),{l:L.ICE,c:[1.3,.55,1.95],e:.6,ice:.3},xf(0,-.17,0),{flat:1});for(const s of[-1,1])b.add(cyl(6,1,v=>.17*(1-v)+.001,.26),{l:L.ICE,c:[1.6,.8,2],e:.7},xf(0,s*.17,0,s<0?Math.PI:0),{flat:1})},
 relic:b=>{b.add(tube(Array.from({length:25},(_,i)=>{const a=i/24*TAU;return[Math.cos(a)*.27,Math.sin(a)*.27,0]}),.055,7),gold);b.add(ico(1),E([.4,1.9,1.5],.9),xf(0,0,0,0,0,0,.11));for(let i=0;i<3;i++){const a=i/3*TAU;b.add(tube([[0,0,0],[Math.cos(a)*.27,Math.sin(a)*.27,0]],.026,5),gold)}},
 key:b=>{b.add(tube(Array.from({length:17},(_,i)=>{const a=i/16*TAU;return[Math.cos(a)*.13,.2+Math.sin(a)*.13,0]}),.036,6),gold);b.add(tube([[0,.08,0],[0,-.36,0]],.036,6),gold);b.box(.09,-.31,0,.15,.05,.05,gold);b.box(.07,-.2,0,.11,.05,.05,gold)},
 artifact:b=>{b.box(0,0,0,.34,.46,.1,st);b.box(0,0,.055,.05,.32,.02,E([1.9,.7,.25],.9));b.box(0,.07,.055,.2,.05,.02,E([1.9,.7,.25],.9));b.box(0,-.09,.055,.13,.05,.02,E([1.9,.7,.25],.9))},
 pw_magnet:b=>{const c={l:L.METAL,c:[1.7,.25,.2],e:.25};b.add(tube(Array.from({length:13},(_,i)=>{const a=Math.PI+i/12*Math.PI;return[Math.cos(a)*.19,Math.sin(a)*.19,0]}),.085,8),c);for(const s of[-1,1]){b.box(s*.19,.09,0,.15,.18,.15,c);b.box(s*.19,.23,0,.16,.1,.16,{l:L.METAL,c:[2,2,2],e:.3})}},
 pw_shield:b=>{b.add(warp(cyl(6,1,.33,.09),(x,y,z)=>[x*.9,y,z]),{l:L.ICE,c:[.6,1.6,2],e:.45},xf(0,0,.045,Math.PI/2,Math.PI/6,0),{flat:1});b.add(ico(1),E([1.4,1.9,2],.8),xf(0,0,.06,0,0,0,.1))},
 pw_ghost:b=>{b.add(warp(ico(3),(x,y,z)=>[x*.24,y>0?y*.28:y*.3+.05*Math.sin(x*14),z*.2]),E([1.0,.75,1.95],.45));for(const s of[-1,1])b.add(ico(1),{l:L.SKIN,c:[.05,.02,.1]},xf(s*.085,.05,.17,0,0,0,.05))},
 pw_boost:b=>{for(let i=0;i<2;i++)for(const s of[-1,1])b.box(s*.1,.12-i*.22,0,.3,.1,.12,E([2,1.1,.15],.7),0,0,-s*.72)},
 pw_slow:b=>{for(const s of[-1,1]){b.add(cyl(12,1,v=>.19*v+.02,.24),E([.45,1.2,2],.55),xf(0,0,0,s<0?Math.PI:0));b.add(cyl(12,1,.22,.05),gold,xf(0,s*.27-.025,0))}},
 // fren işareti: halka, ünlem ve iki yanında balata
 pw_brake:b=>{const c=E([.35,1.9,1.05],.7);b.add(tube(Array.from({length:21},(_,i)=>{const a=i/20*TAU;return[Math.cos(a)*.2,Math.sin(a)*.2,0]}),.036,6),c);for(const s of[-1,1])b.add(tube(Array.from({length:9},(_,i)=>{const a=(i/8-.5)*1.7;return[s*Math.cos(a)*.31,Math.sin(a)*.31,0]}),.04,6),gold);b.box(0,.045,0,.06,.16,.07,c);b.box(0,-.09,0,.06,.05,.07,c)},
 pw_double:b=>{for(const s of[-1,1])b.add(warp(ico(0),(a,c,d)=>[a*.12,c*.27,d*.12]),E([2,1.55,.3],.65),xf(s*.13,0,0,0,0,s*.14),{flat:1})}};
export const PWC={magnet:[2,.4,.3],shield:[.5,1.6,2],ghost:[1.1,.7,2],boost:[2,1.1,.2],slow:[.5,1.2,2],brake:[.35,1.9,1.05],double:[2,1.6,.3]};
export class Items{
  constructor(eng,world,fx){Object.assign(this,{w:world,fx});this.g=new THREE.Group();eng.scene.add(this.g);this.m={};const mt=eng.uber({it:1});for(const k in G){const b=new Builder();G[k](b);const n=k.startsWith('shard')?170:8,m=new THREE.InstancedMesh(b.build(),mt,n);m.frustumCulled=false;m.count=0;m.castShadow=!k.startsWith('shard');this.g.add(m);this.m[k]=m}
    // güç küresi: Fresnel baloncuk
    const mk=()=>new THREE.ShaderMaterial({uniforms:{...U,uC:{value:new THREE.Color(.5,1.2,1.4)},uK:{value:1}},vertexShader:`varying vec3 vN,vV,vP;void main(){vP=position;
#ifdef USE_INSTANCING
vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vN=normalize(mat3(instanceMatrix)*normal);
#else
vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);
#endif
vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:SST+`uniform vec3 uC;uniform float uTime,uK;uniform sampler2D uNoise;varying vec3 vN,vV,vP;void main(){float f=pow(1.-abs(dot(normalize(vN),vV)),2.6);float n=texture(uNoise,vP.xy*.35+uTime*.05).r;vec3 a=abs(fract(vP*3.2+n*.4)-.5);float h=smoothstep(.06,.0,min(a.x,min(a.y,a.z)))*.35;gl_FragColor=vec4(uC*(f*1.7+h*f*2.+n*.06)*uK,1.);}`,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
    const bm=mk();const sg=new THREE.IcosahedronGeometry(1,4);this.bub=new THREE.InstancedMesh(sg,bm,24);this.bub.frustumCulled=false;this.bub.count=0;this.bub.renderOrder=8;this.g.add(this.bub);const sm=mk();sm.uniforms.uC.value.setRGB(.45,1.3,1.8);sm.uniforms.uK.value=0;this.sh=new THREE.Mesh(sg,sm);this.sh.matrixAutoUpdate=false;this.sh.renderOrder=9;this.sh.visible=false;this.g.add(this.sh)}
  // toplama dahil: got(item) çağrılır
  update(p,items,dt,got){const T=U.uTime.value,n={};let b=0;for(const k in this.m)n[k]=0;const mag=p.has('magnet'),t=[0,0,0];
    for(let i=0;i<items.length;i++){const o=items[i];if(o.gone||o.d<p.d-4){if(o.d<p.d-4||o.gone){items.splice(i--,1)}continue}if(o.d>p.d+150)break;
      if(mag&&!o.k.startsWith('pw')&&o.d-p.d<15&&o.d>p.d-1){o.pull=Math.min(1,(o.pull||0)+dt*3.2);const e=o.pull*o.pull;o.d+=(p.d+1.2-o.d)*e*.35+p.v*dt*e;o.u+=(p.u-o.u)*e*.3;o.h+=(0+1-o.h)*e*.3}
      const rr=o.k=='shard'?.72:.9;if(Math.abs(o.d-p.d-1.3)<.95+p.v*dt&&Math.abs(o.u-p.u)<rr&&!p.dead){o.gone=1;got(o,this.w.path.point(o.d,o.u,o.h,t));continue}
      const mk=o.mk||(o.mk=o.k=='shard'&&this.w.span(o.d).b==2?'shardC':o.k),m=this.m[mk];if(!m||n[mk]>=m.instanceMatrix.count)continue;const bob=Math.sin(T*2.4+o.d*.35)*.07,s=o.k=='shard'?.95:1.3;m.setMatrixAt(n[mk]++,this.w.frameM(o.d,o.u,o.h+bob,T*2.2+o.d*.22,s));if(o.k!='shard'&&b<24)this.bub.setMatrixAt(b++,this.w.frameM(o.d,o.u,o.h+bob,T,.66))}
    for(const k in this.m){const m=this.m[k];m.count=n[k];m.visible=n[k]>0;m.instanceMatrix.needsUpdate=true}this.bub.count=b;this.bub.visible=b>0;this.bub.instanceMatrix.needsUpdate=true;
    const s=p.has('shield'),u=this.sh.material.uniforms;this.sk=s?Math.min(1,(this.sk||0)+dt*4):Math.max(0,(this.sk||0)-dt*5);this.sh.visible=false;if(0){u.uK.value=this.sk*.42*(p.pw.shield<2.5&&s?.5+.5*Math.sin(T*16):1);this.sh.matrix.copy(this.w.frameM(p.d,p.u,0+(p.st=='slide'?.55:.95),T*.6,(s?1.02:1.02+(1-this.sk)*1.5)));this.sh.matrixWorldNeedsUpdate=true}}
  clear(){for(const k in this.m)this.m[k].count=0;this.bub.count=0;this.sh.visible=false}
  dispose(){}
}
