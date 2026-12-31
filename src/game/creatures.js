// Yaratık yapay zekâsı. Engel rolündeki yaratıklar (havuzlu) + ana takipçi The Hollow.
import * as THREE from '../../vendor/three.module.js';import {SST} from '../render/shaders.js';
import * as A from '../gen/actors.js';import {PROPS} from '../gen/props.js';import {LW} from './player.js';import {U} from '../render/engine.js';
import {clamp,lerp,smooth,damp,rng} from '../core/util.js';
import {build,defOf,isFlyer,Hound,Flyer} from '../gen/bestiary.js';import {VOICE} from './lore.js';
// Yaratık deposu: her bölgenin beş yaratığı ayrı iş parçacığında yontulur. Bölge 0 her zaman bellekte kalır (yedek).
export const KIND={};const FAMS=['lord','hound','crawl','air','beast'],busy=new Map(),wait=new Map();let W=null,wi=0,coarse=1;
const wake=()=>{if(W)return W;W=[];try{const n=(navigator.hardwareConcurrency||2)>3?2:1;for(let i=0;i<n;i++){const w=new Worker(new URL('../gen/forge.worker.js',import.meta.url),{type:'module'});w.onmessage=e=>{const m=e.data,f=wait.get(m.id);if(!f)return;wait.delete(m.id);if(m.err)return f(null);const g=new THREE.BufferGeometry();for(const k in m.a)g.setAttribute(k,new THREE.BufferAttribute(...m.a[k]));g.setIndex(new THREE.BufferAttribute(m.i,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(m.s[0],m.s[1],m.s[2]),m.s[3]);f(g)};
  w.onerror=e=>{e.preventDefault?.();W=[];for(const[id,f]of[...wait]){wait.delete(id);f(null)}};W.push(w)}}catch{W=[]}return W};
// yol yaratıkları kısa süre ve hareketli görünür: yakalama sahnesindeki baş yaratıktan daha seyrek yontulur
const kOf=id=>coarse>1&&!id.startsWith('lord')?coarse*1.3:coarse;
const one=id=>{if(KIND[id])return Promise.resolve();if(busy.has(id))return busy.get(id);const w=wake(),p=new Promise(r=>{if(!w.length)return r(null);wait.set(id,r);w[wi++%w.length].postMessage({id,k:kOf(id)})}).then(async g=>{if(!g){await new Promise(r=>setTimeout(r,8));g=build(id,kOf(id))}KIND[id]={geo:g,def:defOf(id)};busy.delete(id)});busy.set(id,p);return p};
export const forge={set coarse(v){coarse=v},ready:b=>FAMS.every(f=>KIND[f+b]),
  ensure(b,on){let n=0;return Promise.all(FAMS.map(f=>one(f+b).then(()=>on?.(++n/FAMS.length))))},
  // bellek sınırı: yalnız gereken bölgeler tutulur
  trim(keep){for(const id in KIND)if(!keep.includes(+id.replace(/\D+/,''))){KIND[id].geo.dispose();delete KIND[id]}}};
const kindOf=(f,b)=>KIND[f+b]||KIND[f+0];
const eyeGeo=()=>new THREE.PlaneGeometry(1,1);
export const eyeMat=(c=[2,1.2,.25])=>new THREE.ShaderMaterial({uniforms:{...U,uC:{value:new THREE.Color(...c)},uO:{value:0},uS:{value:0}},vertexShader:`varying vec2 vU;void main(){vU=uv*2.-1.;vec4 c=modelViewMatrix*vec4(0,0,0,1);vec2 s=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));gl_Position=projectionMatrix*(c+vec4(position.xy*s,0,0));}`,
  fragmentShader:SST+`varying vec2 vU;uniform vec3 uC;uniform float uO,uS;float eye(vec2 p){float w=(1.-p.x*p.x)*.62*uO;float l=smoothstep(w,w-.12,abs(p.y))*step(abs(p.x),1.);float ir=smoothstep(.62,.35,length(p*vec2(1.,1.)-vec2(uS*.25,0.)));float sl=smoothstep(.05,.13,abs(p.x-uS*.25)+max(0.,abs(p.y)-.34)*.5);return l*(.12+ir*sl*1.3);}void main(){float k=eye(vU*1.15);float g=exp(-dot(vU,vU)*3.5)*.22*uO;gl_FragColor=vec4(uC*(k*1.8+g),clamp(k+g,0.,1.));}`,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
class Unit{constructor(k){this.k=k;this.free=true}}
export class CreaturePool{
  constructor(eng,world,fx,au){Object.assign(this,{e:eng,w:world,fx,a:au});this.g=new THREE.Group();eng.scene.add(this.g);this.all=[];this.mk=eng.uber({cr:1,ghost:1});this.mb=eng.uber({cr:2,ghost:1});this.mb.uniforms.uRim.value=1.6;this.mb.uniforms.uRimC.value.setRGB(.25,.9,.8);this.mk.uniforms.uRim.value=.42;this.hand=PROPS.hand(rng(4),1);this.b=0;this.bait={}}
  // taklitçinin kılığı: bölgede doğal duran bir nesne
  baitOf(b){if(this.bait[b])return this.bait[b];const g=(PROPS[['crystal','mossRock','lavaRock','crate','crystal','grave','statue','crate','mossRock','bones','rock','crystal'][b]]||PROPS.crystal)(rng(8),1);g.computeBoundingBox();const B=g.boundingBox,s=1.5/Math.max(B.max.x-B.min.x,B.max.y-B.min.y,B.max.z-B.min.z);g.userData.s=s;g.userData.y=-B.min.y*s;return this.bait[b]=g}
  // geride kalan bölgelerin boşta duran yaratıklarını bırak
  trim(keep){this.all=this.all.filter(c=>{if(!c.free||keep.includes(c.b))return true;this.g.remove(c.g);c.g.traverse(o=>o.skeleton?.dispose());return false})}
  take(o,v,ob){let b=(o.d===undefined?null:this.w.span(o.d).b)??this.b;if(!forge.ready(b))b=0;let c=this.all.find(c=>c.free&&c.k==o.k&&c.b==b);if(!c){c=new Unit(o.k);c.b=b;this.make(c);this.all.push(c)}c.free=false;c.g.visible=true;c.s={};const self=this;c.drive=(v,tt,dt,p)=>self['ai_'+o.k](c,v,tt,dt,p,ob);return c}
  give(c){c.free=true;c.g.visible=false}
  make(c){const g=c.g=new THREE.Group();const K=c.k;if(K=='crawler')c.a=new A.Crawler(kindOf('crawl',c.b),this.mk);if(K=='wraith'){const q=kindOf('air',c.b);c.fly=isFlyer(c.b);c.a=c.fly?new Flyer(q.geo,this.mk):new A.Wraith(q,this.mk)}if(K=='stalker'){c.a=new Hound(kindOf('hound',c.b).geo,this.mk);c.a.mesh.scale.setScalar(1.12)}
    if(K=='mimic'){c.a=new A.Crawler(kindOf('crawl',c.b),this.mk);c.a.mesh.scale.setScalar(.8);const q=this.baitOf(c.b),m=c.x=new THREE.Mesh(q,this.mk);m.castShadow=true;m.scale.setScalar(q.userData.s);c.y0=q.userData.y;g.add(m)}
    if(K=='watcher'||K=='hslam'){const m=c.x=new THREE.Mesh(this.hand,this.mb);m.castShadow=true;g.add(m);const e=c.eye=new THREE.Mesh(eyeGeo(),eyeMat(K=='watcher'?[2,1.1,.2]:[.3,2,1.7]));e.scale.setScalar(3.2);g.add(e)}
    if(K=='slam'){c.a=new A.Beast(kindOf('beast',c.b),this.mk);c.a.mesh.scale.setScalar(.92)}if(c.a)g.add(c.a.mesh);g.matrixAutoUpdate=false;this.g.add(g)}
  set(c,d,u,h,ry=0,s=1,rx=0,rz=0){c.g.matrix.copy(this.w.frameM(d,u,h,ry,s,rx,rz));c.g.matrixWorldNeedsUpdate=true}
  once(c,k,q){return q&&!c.s[k]?(c.s[k]=1):0}
  // Buz sürüngeni: duvardan/raydan aşağı iner, şeride yerleşir (üzerinden atla)
  ai_crawler(c,v,tt,dt){const k=smooth(1.75,.75,tt),sd=v.uc>0||(v.uc==0&&v.o.sd%2)?1:-1;const wall=v.z.shell?5.4:4.6,u=lerp(sd*wall,v.uc,k),h=lerp(v.z.shell?3.4:-2.2,.05,k),rz=sd*(1-k)*(v.z.shell?1.35:-.9);this.set(c,v.o.d,u,h,Math.PI+sd*(1-k)*.9,.92,0,rz);c.a.update(dt,k>0&&k<1?1.9:.45);if(this.once(c,'s',tt<1.9))this.a.at(c.b==3?'servo':'chitter',this.w.path.point(v.o.d,u,1,[0,0,0]),1,VOICE[c.b])}
  // Hayalet: baş hizasında süzülerek gelir (altından kay)
  ai_wraith(c,v,tt,dt){const d=v.o.d+tt*7.5,k=smooth(1.1,.1,tt);this.set(c,d,v.uc+Math.sin(tt*2.6)*(c.fly?1.5:.75)*smooth(.35,1.1,tt),c.fly?lerp(3.4,-.05,smooth(1.9,.6,tt)):lerp(1.6,-.12,smooth(1.7,.7,tt)),Math.PI,c.fly?1.02:1+.25*(v.o.w-1),0,c.fly?Math.cos(tt*2.6)*.35*smooth(.5,1.2,tt):0);c.a.update(dt,k);if(this.once(c,'s',tt<2.1))this.a.at(c.fly?'screech':'wail',this.w.path.point(d,v.uc,2,[0,0,0]),1,VOICE[c.b]);if(!c.fly&&Math.random()<.3)this.fx.emit({n:1,p:this.w.path.point(d,v.uc,1.2,[0,0,0]),ps:.5,vs:.3,life:.9,size:.6,c:[.5,.75,.9],kind:0,a:.35})}
  // Tazı: rayın yanında seninle koşar, sonra önündeki şeride atlayıp yüzünü sana döner (yana yat)
  ai_stalker(c,v,tt,dt,p){const sd=v.uc>=0?1:-1,out=v.z.shell?3.6:4.8,j=smooth(1.5,.72,tt),run=tt>1.5,dd=run?p.d+p.v*1.5+(tt-1.5)*3:v.o.d,air=Math.sin(j*Math.PI);c.g.visible=tt<3.3;const u=lerp(sd*out,v.uc,j),h=air*1.5+(v.z.shell||j>0?0:-.3);
    c.a.jaw=run?.35:.5+.5*Math.sin(U.uTime.value*9);this.set(c,dd,u,h,run?0:sd*Math.PI*j);c.a.update(dt,run?1:1-smooth(.8,1,j),air*.9);if(this.once(c,'s',tt<2.6))this.a.at('growl',this.w.path.point(dd,u,1,[0,0,0]),1,VOICE[c.b]*1.15);if(run&&Math.random()<.35)this.fx.emit({n:1,p:this.w.path.point(dd-.6,u,.1,[0,0,0]),v:[0,1,0],ps:.3,vs:.7,life:.6,g:-3,size:.3,c:v.z.tmat.c.map(x=>x*.6),kind:0,a:.4})}
  // Mağara gözcüsü: duvarda göz açılır, kolunu alçaktan süpürür (atla)
  ai_watcher(c,v,tt,dt,p){const sd=v.o.sd%2?1:-1,wall=v.z.shell=='nave'?8:v.z.shell?5.6:8;c.g.matrix.copy(this.w.frameM(v.o.d,0,0));c.g.matrixWorldNeedsUpdate=true;const open=smooth(3.4,2.4,tt);c.eye.position.set(sd*wall,3.4,-3);c.eye.material.uniforms.uO.value=open*(Math.sin(U.uTime.value*.9+v.o.sd)>.97?.1:1);c.eye.material.uniforms.uS.value=-sd*.6;const k=smooth(1.25,.55,tt);c.x.visible=k>.01;c.x.rotation.set(0,0,sd*(Math.PI/2));c.x.position.set(sd*(wall+7.8*(1-k)+1.2),.32,0);c.x.scale.set(.45,.98,.45);if(this.once(c,'s',tt<2.6))this.a.at('watcher',this.w.path.point(v.o.d,sd*wall,3,[0,0,0]));if(this.once(c,'l',k>.97)){this.a.at('boom',this.w.path.point(v.o.d,0,0,[0,0,0]));this.ob&&(this.ob.shake=.4)}}
  // Taklitçi: masum bir kristal kümesi... yaklaşınca bacaklanır
  ai_mimic(c,v,tt,dt){const k=smooth(1.15,.7,tt);const sh=tt<2.2&&k<=0?Math.sin(U.uTime.value*38)*.035*(Math.sin(U.uTime.value*3)>0?1:0):0;c.a.mesh.visible=k>0;c.a.mesh.scale.setScalar(.35+.62*k);c.x.position.set(sh,c.y0+.85*k,.35*k);c.x.rotation.x=-.5*k;this.set(c,v.o.d-k*.4,v.uc,0,Math.PI);c.a.update(dt,1.6);if(this.once(c,'s',tt<1.15))this.a.at('screech',this.w.path.point(v.o.d,v.uc,1,[0,0,0]),1,VOICE[c.b])}
  // Kadim canavar: yanda yükselir, başını şeritlere indirir
  ai_slam(c,v,tt,dt,p,ob){const sd=v.uc>0?1:v.uc<0?-1:v.o.sd%2?1:-1;const up=smooth(3.6,2.2,tt),hit=Math.pow(smooth(1.15,.5,tt),2.2),back=smooth(-.05,-.9,tt);const lean=1.02*hit*(1-back*.75);const base=v.uc+sd*11.6;c.a.curl=lerp(.16,.02,hit);c.a.jaw=.35+.65*smooth(1.7,1.0,tt)-hit*.6;c.a.sway=1-hit;c.g.visible=tt<3.7;this.set(c,v.o.d,base,-7.6-(1-up)*13-back*5,0,1,0,sd*lean);c.a.mesh.rotation.y=sd*Math.PI/2*lerp(.25,1,hit);c.a.update(dt);if(this.once(c,'s',tt<2.3))this.a.at('roar',this.w.path.point(v.o.d,base*.6,6,[0,0,0]),1,VOICE[c.b]);if(this.once(c,'l',hit>.97)){ob.impact(v,'boom');ob.shake=1.1}}
  ai_hslam(c,v,tt,dt,p,ob){const hit=Math.pow(smooth(1.1,.5,tt),2);c.g.matrix.copy(this.w.frameM(v.o.d,v.uc,0));c.g.matrixWorldNeedsUpdate=true;c.x.scale.setScalar(.62);c.x.position.set(0,-2.6+.4*hit,-4.4);c.x.rotation.set(lerp(-.25,1.45,hit),0,0);c.eye.position.set(0,7,-9);c.eye.material.uniforms.uO.value=smooth(3,2,tt)*(1-hit);if(this.once(c,'s',tt<2.2))this.a.at('hollow',this.w.path.point(v.o.d,0,5,[0,0,0]));if(this.once(c,'l',hit>.97)){ob.impact(v,'boom');ob.shake=.9}}
  clear(){for(const c of this.all)this.give(c)}
}
// ================= THE HOLLOW =================
// Durumlar: gizli, izle(uzakta siluet), paralel(yanda), kovala(arkada), atıl, yakala
export class Hollow{
  constructor(eng,world,fx,au){Object.assign(this,{e:eng,w:world,fx,a:au});this.m=eng.uber({cr:3,ghost:1});this.m.uniforms.uRim.value=.6;this.m.uniforms.uRimC.value.setRGB(.2,.9,.8);this.g=new THREE.Group();this.g.matrixAutoUpdate=false;eng.scene.add(this.g);this.biome=0;this.wear(0);this.reset()}
  // bölgenin takipçisinin bedenine gir; henüz yontulmadıysa güncellemede yeniden denenir
  wear(b){if(this.on===b)return;const k=KIND['lord'+b]||(this.b?null:KIND.lord0);if(!k)return;const o=this.b;this.b=new A.Biped(k,this.m);this.on=KIND['lord'+b]?b:0;if(o){this.g.remove(o.mesh);o.mesh.skeleton.dispose()}this.g.add(this.b.mesh)}
  reset(){this.threat=.12;this.st='hide';this.t=5;this.sd=1;this.g.visible=false;this.dist=-26;this.calm=0;this.escapes=0;this.show=0;this.u=0}
  // biyoma göre görünüm
  skin(biome){this.biome=biome;this.wear(biome);const C=[[.2,.9,.8],[.35,.9,.35],[1.6,.5,.12],[.3,.8,1.2],[1.1,.7,.25],[.5,.6,1.1],[.8,.4,1.4],[.4,.9,1.2],[.6,1.2,.2],[1.4,.8,.3],[.6,.7,1.5],[1.5,.1,.35]][biome]||[.2,.9,.8];this.m.uniforms.uRimC.value.setRGB(...C);this.scale=[1,1.08,1.08,.95,.97,1,1.1,1.03,1.05,1.12,1.08,1.25][biome]||1;this.m.uniforms.uEmis.value=biome==11?1.6:1}
  mistake(){this.threat=Math.min(1,this.threat+.55);this.calm=0;if(this.threat>=1)return true;this.st='chase';this.t=6.5;this.show=1.5;this.a.play('hollow',0,1,VOICE[this.biome]);return false}
  repel(){this.threat=Math.max(.1,this.threat-.35)}
  update(p,dt,events){if(this.on!==this.biome&&!this.g.visible)this.wear(this.biome);const T=U.uTime.value,sp=this.w.span(p.d),sh=sp.z.shell;this.t-=dt;this.calm+=dt;if(this.calm>5)this.threat=Math.max(.1,this.threat-dt*.045);this.show=Math.max(0,this.show-dt);const wasC=this.st=='chase';
    if(this.t<=0){if(this.st=='chase'){this.st='hide';this.t=4+Math.random()*4;this.escapes++;events?.('escape')}else if(this.st=='hide'){const r=Math.random();if(r<.5&&!sh){this.st='watch';this.t=6;this.wd=p.d+p.v*4.6;this.sd=Math.random()<.5?-1:1;this.wu=this.sd*(9+Math.random()*7)}else if(r<.85&&!sh&&sp.z.terrain&&this.threat>.1){this.st='side';this.t=4.5;this.sd=Math.random()<.5?-1:1;this.off=-6}else{this.st='hide';this.t=5+Math.random()*4;if(Math.random()<.6)this.a.whisper()}}else{this.st='hide';this.t=5+Math.random()*6}}
    let vis=true,d,u,h=0,ry=0,rz=0,rx=0;const b=this.b,S=this.scale||1;
    if(this.st=='watch'){d=this.wd;u=this.wu;const P=this.w.path.at(d,{});h=Math.max(-14,this.w.span(d).z.terrain?this.w.height(u,P.x+u,d,P.y)-P.y:-1)-.1;b.play('loom',.4);b.update(dt);const near=(d-p.d)/Math.max(p.v,8);ry=Math.PI+this.sd*-.2;h-=smooth(1.6,.9,near)*6;if(near<.9)this.t=0;if(this.w.span(d).z.shell)vis=false;if(!this.saw&&near<3){this.saw=1;events?.('seen');this.a.at('stinger',this.w.path.point(d,u,2,[0,0,0]))}}
    else if(this.st=='side'){this.saw=0;const k=smooth(4.5,3.6,this.t)*smooth(0,.8,this.t);d=p.d+lerp(-9,8.5,k)+Math.sin(T*1.1)*1.5;u=this.sd*(7.8+Math.sin(T*.7));const P=this.w.path.at(d,{});h=clamp(this.w.height(u,P.x+u,d,P.y)-P.y,-7,2.5)+Math.abs(Math.sin(T*2.2))*.5;b.play('lope',.2);b.update(dt,T*1.55)}
    else if(this.st=='chase'){// ön koltuktan görünsün diye rayın yanındaki gölgenin içinde, biraz önde koşar ve üstüne kapanır
      this.saw=0;this.dist=damp(this.dist,lerp(-15,-8.5,this.threat)+Math.sin(T*1.3)*1.2+(this.t<1.4?-26*(1.4-this.t):0),2.2,dt);d=p.d-this.dist;if(p.lane!=1)this.cs=p.lane?-1:1;this.u=damp(this.u,(this.cs||1)*(sh?2.6:3.0-this.threat*.6),2.4,dt);u=this.u;h=-.35+Math.sin(T*2.1)*.25;b.play('lope',.2);b.update(dt,T*1.75);if((this.stp=(this.stp||0)-dt)<0){this.stp=.29;this.a.at('stomp',this.w.path.point(d,u,0,[0,0,0]),.5+this.threat*.5)}
      if((this.smk=(this.smk||0)-dt)<0){this.smk=.03;this.fx.emit({n:3,p:this.w.path.point(d,u,-.3,[0,0,0]),ps:[.9,.35,1.3],v:[0,.5,0],vs:.9,life:.95,drag:1,size:1.5,c:[.012,.02,.03],kind:0,a:.85})}}
    else{vis=false;this.dist=-22}
    if(!vis||d<0){this.g.visible=false;return}this.g.visible=true;b.jaw=this.st=='chase'?.4+.4*Math.sin(T*6):b.jaw*.95;this.g.matrix.copy(this.w.frameM(d,u,h,ry,S,rx,rz));this.g.matrixWorldNeedsUpdate=true;this.d=d;this.pu=u;this.h=h}
  get near(){return this.st=='chase'?.45+.55*this.threat:this.st=='side'?.3:0}
}
