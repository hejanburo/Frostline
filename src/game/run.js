// Sürüş: tüm sistemleri birbirine bağlayan oyun döngüsü (yönetmen, oyuncu, dünya, yaratıklar, kamera, ses).
import * as THREE from '../../vendor/three.module.js';
import {World,LW} from '../world/world.js';import {ZONES,BIOMES} from '../world/zones.js';import {Director} from './director.js';import {Player,autopilot,EYE,DUCK} from './player.js';
import {Obstacles,warmObs,markMat,aimMat} from './obstacles.js';import {CreaturePool,Hollow,forge,eyeMat} from './creatures.js';import {killer} from './lore.js';import {Kill} from './kill.js';import {Items,PWC} from './items.js';import {Builder,L,xf,tube,cyl,ico,cube,warp} from '../gen/geo.js';
import {Particles} from '../render/effects.js';import {U} from '../render/engine.js';import {S,save} from '../core/save.js';import {MIS,mval} from './story.js';
import {clamp,lerp,damp,smooth,rng,noise2} from '../core/util.js';
// Trenin ön koltuktan görünen kısmı: çelik burun, emniyet barı ve ekibin feneri
function trainGeo(){const b=new Builder(),P=(c,m)=>({l:L.METAL,cov:-2,ice:m,c}),hull=P([.16,.19,.25],.25),trim=P([1.5,1.55,1.6],1);
  b.add(warp(ico(4),(x,y,z)=>[x*(.42-.07*Math.max(0,-z)),y>0?y*.23:y*.36,z*(z<0?1.12:.5)]),hull,xf(0,.03,-.85));
  b.add(tube([[-.40,.05,-.30],...Array.from({length:33},(_,i)=>{const a=-Math.PI+i/32*Math.PI;return[Math.cos(a)*.412,.035,-.85+Math.sin(a)*1.10]}),[.40,.05,-.30]],.034,9),trim);
  // emniyet barı: süperelips yay, köşesiz
  b.add(tube(Array.from({length:29},(_,i)=>{const a=Math.PI*(1-i/28),c=Math.cos(a),q=Math.pow(Math.sin(a),.45);return[Math.sign(c)*Math.pow(Math.abs(c),.5)*.40,.20+.36*q,-.26-.30*q]}),.024,10),P([.8,.84,.9],.9));
  const y=.34,z=-1.55;b.add(cyl(10,1,.055,.02),trim,xf(0,y-.05,z));b.add(cyl(10,2,.038,.095),{l:L.SNOW,c:[1.8,1.25,.5],e:.55},xf(0,y-.03,z));b.add(cyl(10,1,v=>.058*(1-v*.8),.045),trim,xf(0,y+.065,z));b.add(cyl(8,1,.016,.2),trim,xf(0,y-.24,z));return b.build()}
export class Game{
  constructor(eng,au,ui){this.e=eng;this.a=au;this.ui=ui;this.fx=new Particles(eng.scene,2600);this.fx.k=eng.q.parts;this.mode='menu';this.frame=0;this.cam={roll:0,fov:80,sh:0,up:null};
    this.mTrain=eng.uber({});this.train=new THREE.Mesh(trainGeo(),this.mTrain);this.train.matrixAutoUpdate=false;this.train.frustumCulled=false;this.train.receiveShadow=true;eng.scene.add(this.train);
    // ışık huzmesi: vagondan hedefe kısa ömürlü çizgi
    const g=new THREE.PlaneGeometry(1,1).translate(0,.5,0);this.beam=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{uA:{value:0},a:{value:new THREE.Vector3()},b:{value:new THREE.Vector3()}},vertexShader:`uniform vec3 a,b;varying vec2 v;void main(){v=uv;vec4 p=viewMatrix*vec4(a,1.),q=viewMatrix*vec4(b,1.);vec4 c=mix(p,q,uv.y);vec2 d=normalize(q.xy/-min(q.z,-.1)-p.xy/-min(p.z,-.1)+1e-5);c.xy+=vec2(-d.y,d.x)*(uv.x-.5)*mix(.16,.75,uv.y);gl_Position=projectionMatrix*c;}`,fragmentShader:`varying vec2 v;uniform float uA;void main(){float k=pow(1.-abs(v.x-.5)*2.,2.2);gl_FragColor=vec4(vec3(3.4,2.5,1.2)*k*uA,k*uA);}`,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));this.beam.frustumCulled=false;this.beam.renderOrder=12;this.beam.visible=false;eng.scene.add(this.beam)}
  // Tüm gölgelendirici varyantlarını açılışta derlet: oyun içinde ilk karşılaşma takılması olmasın
  prewarm(){const g=new THREE.Group(),b=new THREE.BoxGeometry(.01,.01,.01),w=this.w,o=this.ob,add=(m,inst)=>{const x=inst?new THREE.InstancedMesh(b,m,1):new THREE.Mesh(b,m);if(inst)x.setMatrixAt(0,new THREE.Matrix4());x.frustumCulled=false;x.castShadow=x.receiveShadow=true;g.add(x)};this.keep=[markMat(),eyeMat(),aimMat(),this.beam.material];
    for(const m of[o.m,...Object.values(o.jet),o.laser,o.eyeb,...this.keep,w.fall,w.mT,w.mD,w.mS,this.e.uber({world:1,double:1}),this.e.uber({world:1,encl:1}),w.mP,this.it.sh.material])add(m);for(const m of[w.mP,w.mPE,w.mPS,w.mPB,w.mP2,this.it.bub.material])add(m,1);const P=this.e.cam.position;g.position.copy(P);
    const fake=[];for(const k of['crawler','wraith','slam','hslam','stalker','mimic'])fake.push(this.cre.take({k}));this.hol.g.visible=true;w.cs.forEach(c=>c.visible=true);this.e.scene.add(g);this.e.dyn=.8;this.e.view();this.e.render(0);this.e.dyn=1;this.e.view();this.e.render(0);this.e.scene.remove(g);fake.forEach(c=>this.cre.give(c));this.hol.g.visible=false}
  // sahne dizisi: hikâye -> bölümler sırayla; sonsuz -> açık biyomlar karışık, 'pass' bağlantı merkezi
  sequence(mode,b0,seed){const r=rng(seed*17+3),out=[];let story=b0,last=-1;return i=>{while(out.length<=i){let b;if(mode=='ride'||mode=='story')b=story++%12;else if(mode=='biome')b=b0;else{const free=S.set.free?12:S.unlocked;if(!out.length)b=b0;else{const L=[...Array(free).keys()].filter(x=>x!=last);b=L.length?r.pick(L):0;if(out.length>6&&r.chance(.35)&&out[out.length-1].id!='pass')out.push({id:'pass',hub:1})}}last=b;const Z=BIOMES[b].zones;for(const id of Z)out.push({id,b,first:id==Z[0],last:id==Z[Z.length-1]})}return out[i]}}
  start(mode,biome=0,seed=Date.now()%1e6){this.bank();this.bk=null;if(this.kill){this.kill=null;this.ui.cine(false)}this.clear();this.mode=mode;this.seed=seed;this.b0=biome;const diff=mode=='menu'||mode=='ride'?0:mode=='story'?biome*420:mode=='biome'?biome*300:Math.min(800,S.unlocked*60);
    this.w=new World(this.e,seed,this.sequence(mode=='menu'?'biome':mode,biome,seed));this.w.onThunder=()=>this.a.play('thunder',0,.6);
    this.dir=new Director(seed,d=>this.w.span(d),{start:mode=='menu'||mode=='ride'?1e9:120,diff,path:this.w.path});this.diff=diff;
    this.p=new Player();this.p.d=mode=='menu'?90:12;this.p.v=mode=='menu'?9:6;this.cre=new CreaturePool(this.e,this.w,this.fx,this.a);this.ob=new Obstacles(this.e,this.w,this.fx,this.a,this.cre);this.cre.ob=this.ob;this.it=new Items(this.e,this.w,this.fx);this.hol=new Hollow(this.e,this.w,this.fx,this.a);
    this.st={score:0,shards:0,combo:0,mult:1,near:0,over:0,under:0,boss:0,escape:0,relic:0,clean:0,cleanBest:0,crystal:0,key:0,artifact:0,time:0,maxB:biome,done:[]};this.newM();this.energy=1;this.over=false;this.pause=false;this.intro=mode=='menu'?0:1.7;this.biome=-1;this.zoneId='';this.ts=1;this.deadT=0;this.fade=1;this.cam.up=null;this.revived=0;this.amb=0;this.shotT=0;
    this.dir.ensure(mode=='menu'||mode=='ride'?0:this.p.d+this.e.q.view+130);this.place(0);this.camera(0,true);this.w.update(this.p.d,0,true);this.enter(true);for(const k in this.e.P.heat?{}:{});this.e.P.danger.value=0;this.e.P.frost.value=0;this.e.P.drops.value=0}
  // Mağazadan alınan başlangıç eşyaları
  useGoods(){const I=S.inv;if(this.mode=='menu'||this.mode=='ride')return;if(I.shield>0){I.shield--;this.p.pw.shield=30;save()}if(I.lamp>0){I.lamp--;this.energy=3;save()}}
  clear(){if(!this.w)return;for(const v of this.ob.live.values()){v.own&&v.m.geometry.dispose()}this.ob.clear();for(const o of[this.ob.g,this.cre.g,this.it.g,this.hol.g]){this.e.scene.remove(o);o.traverse(x=>x.geometry?.dispose())}for(const k of[this.ob,this.cre,this.it,this.hol])for(const v of Object.values(k))if(v?.isBufferGeometry)v.dispose();this.w.dispose();this.w=null}
  input(a){if(this.mode=='menu'||this.pause||this.over)return;if(a=='flare')return this.flare();if(this.kill)return a=='fire'||a=='ok'?this.kill.skip():0;if(this.mode=='ride'||this.intro>.5)return;this.p.input(a)}
  // Özel etkileşim: fener parlaması (enerji kristali harcar) – takipçiyi geri iter, yakın yaratıkları dağıtır
  flare(){if(this.mode=='ride'||this.energy<1||this.p.dead)return this.a.play('uiBack');this.energy--;this.flareT=1;this.a.play('power');this.a.play('shield');this.hol.threat=.1;if(this.hol.st=='chase'){this.hol.t=Math.min(this.hol.t,.8)}for(const r of this.dir.rows)if(r.d>this.p.d&&r.d<this.p.d+42)for(const o of r.obs)if((o.t=='cre')&&!o.hit){o.hit=1;const v=this.ob.live.get(o);if(v){this.ob.smash(o);if(v.c)v.c.g.visible=false;this.ob.drop(v)}o.t='gone';r.obs=r.obs.filter(x=>x!==o);for(let l=o.l;l<o.l+o.w;l++)r.cells[l]=null}
    this.dir.rows=this.dir.rows.filter(r=>r.obs.length);const P=this.w.path.point(this.p.d+1,this.p.u,1.2,[0,0,0]);this.fx.emit({n:70,p:P,ps:.3,vs:[14,8,14],life:.8,drag:2,size:.10,c:[5,3.6,1.6],kind:1})}
  emitCar(o){this.fx.emit({...o,p:this.w.path.point(this.p.d+(o.dd||0),this.p.u+(o.du||0),(o.h||0),[0,0,0])})}
  events(){const p=this.p,a=this.a,s=this.st,c=this.w.cur.z.tmat.c;for(const e of p.ev.splice(0)){
      if(e=='lane'){a.play('lane')}else if(e=='slide')a.play('slide');else if(e=='fire'||e=='break')this.shoot(e=='break');
      else if(e=='under'){s.under++;this.m.under++;this.bonus(10)}
      else if(e=='near'){s.near++;this.m.near++;this.bonus(25);a.play('near');this.ui.pop('near')}
      else if(e=='shield'){a.play('shield');this.cam.sh=.8;this.emitCar({n:34,h:1,dd:2,ps:.6,vs:6,life:.9,g:-9,size:.13,c:[.7,1.3,1.6],kind:2})}
      else if(e=='hit'){a.play('hit');this.cam.sh=1.3;this.hitT=.32;s.clean=0;this.combo=0;s.mult=1;this.emitCar({n:22,h:1.1,dd:2.2,ps:.4,v:[0,2,-4],vs:4,life:.8,g:-11,size:.11,c,kind:2});navigator.vibrate?.(60);for(const r of this.dir.rows)for(const o of r.obs)if(o.hit&&!o.sm){o.sm=1;if(['static','drop','rise','roll','cre'].includes(o.t)&&!o.big)this.ob.smash(o)}
        if(this.hol.mistake()){p.dead='caught';a.cut(4);a.play('hollow',0,1.3);this.die('caught')}else{a.cut(.5);a.at('hollow',this.w.path.point(p.d+4,3,2,[0,0,0]),1);this.ui.pop('chase')}}}}
  // Fener atışı: huzme + hedefte patlama
  shoot(hit){const p=this.p,o=p.shot;this.a.play('near',0,.9);this.a.play('lane',0,.7);this.shotT=1;const w=this.w.path;const a=w.point(p.d+1.62,p.u*.45,.34,[0,0,0]),b=hit?w.point(o.d,0,.9,[0,0,0]):w.point(p.d+42,p.u*.4,1.2,[0,0,0]);const u=this.beam.material.uniforms;u.a.value.set(...a);u.b.value.set(...b);
    if(hit){this.ob.smash(o);this.a.at('shatter',b,1.2);this.st.over++;this.m.over++;this.bonus(15);this.cam.sh=Math.max(this.cam.sh,.3)}}
  bonus(n){this.st.score+=n*this.st.mult*(this.p.has('double')?2:1)}
  die(why){this.deadT=0;this.why=why;this.killer=killer(this.p.hitK,forge.ready(this.biome)?this.biome:0);this.killB=this.biome;this.kill=new Kill(this,this.killer)}
  // Yakındaki engelleri kaldır (yakalanma sahnesi ve dirilme için)
  clearNear(){const p=this.p;for(const r of this.dir.rows)if(r.d<p.d+30&&r.d>p.d-20)for(const o of r.obs){const v=this.ob.live.get(o);if(v)this.ob.drop(v)}this.dir.rows=this.dir.rows.filter(r=>r.d>p.d+30);this.dir.items=this.dir.items.filter(i=>i.d>p.d+26)}
  finish(){this.over=true;const s=this.st;S.runs++;const rec=this.p.d>S.best;this.bank();this.ui.gameOver(this,rec)}
  // Kazanımları kalıcı kayda işle; yalnız son kayıttan beri artan kısmı ekler (dirilme/çıkış çift saymaz)
  bank(){if(this.mode=='menu'||this.mode=='ride'||!this.st)return;const s=this.st,b=this.bk||(this.bk={});for(const k of['shards','relic','key','artifact','crystal']){S[k]+=s[k]-(b[k]||0);b[k]=s[k]}const d=Math.round(this.p.d);S.dist+=d-(b.d||0);b.d=d;S.best=Math.max(S.best,d);S.bestScore=Math.max(S.bestScore,Math.round(s.score));save()}
  revive(){const p=this.p;this.kill?.end();this.kill=null;this.cam.fov=80;this.revived++;p.dead=null;p.st='ride';p.lane=1;p.u=0;p.inv=3;p.stumbleT=0;p.pw.ghost=3;p.dt=0;p.v=8;this.hol.reset();this.over=false;this.deadT=0;this.why='';this.clearNear();this.a.play('unlock')}
  got(o,P){const s=this.st,dbl=this.p.has('double')?2:1;const K=o.k;if(K=='shard'){this.combo=(this.combo||0)+1;s.shards+=dbl;this.m.shard+=dbl;this.bonus(5);s.mult=1+Math.min(4,Math.floor(this.combo/25));this.a.play('shard',(this.combo-1)%6);this.fx.emit({n:5,p:P,vs:2.4,life:.4,size:.045,c:[4,2,.4],kind:1})}
    else if(K.startsWith('pw_')){const k=K.slice(3);this.p.pw[k]=({shield:18,ghost:5,boost:4.5,slow:5.5,magnet:9,double:12}[k])*(1+.18*(S.up[k]||0));this.m.pw++;this.a.play('power');this.ui.pop('pw_'+k);this.fx.emit({n:40,p:P,vs:6,life:.7,drag:1,size:.08,c:PWC[k].map(x=>x*2.4),kind:1})}
    else{this.a.play('relic');if(K=='crystal'){s.crystal++;this.energy=Math.min(3,this.energy+1)}else{s[K]++;this.m.relic++;this.bonus(150)}this.ui.pop(K);this.fx.emit({n:26,p:P,vs:4,life:.8,size:.06,c:[4,2.8,1],kind:1})}}
  // biyom/sahne geçişi
  enter(first){const s=this.w.span(this.p.d);if(s.id!=this.zoneId){this.zoneId=s.id;if(s.b!==undefined&&s.b!==this.biome){const old=this.biome;this.biome=s.b;this.a.setBiome(s.b);this.hol.skin(s.b);this.cre.b=s.b;this.cre.mk.uniforms.uRimC.value.copy(this.hol.m.uniforms.uRimC.value);forge.ensure(s.b);this.keep3(s);this.newM();this.b1=this.p.d;if(this.mode!='menu'){this.st.maxB=Math.max(this.st.maxB,s.b);if(this.mode=='story'){S.chapter=Math.max(S.chapter,s.b);if(!S.set.free||s.b<S.unlocked)S.unlocked=Math.max(S.unlocked,Math.min(12,s.b+1));if(old>=0&&!S.logs.includes(old)){S.logs.push(old);this.ui.log(old)}if(old==11&&s.b==0){S.shards+=1000;setTimeout(()=>this.ui.pop('lap'),4200)}save()}setTimeout(()=>this.ui.chapter(s.b,this.mode),first?900:300);if(!first)this.a.play('bell',0,.5)}}}}
  // bellekte yalnız ilk, şimdiki ve sıradaki bölgenin yaratıkları kalır
  keep3(s){const k=[0,s.b],q=this.w.spans.find(x=>x.i>s.i&&x.b!==undefined&&x.b!==s.b);if(q)k.push(q.b);if(this.lb!==undefined)k.push(this.lb);this.lb=s.b;this.cre.trim(k);forge.trim(k)}
  newM(){this.m={shard:0,clean:0,escape:0,over:0,under:0,near:0,relic:0,boss:0,dist:0,pw:0};this.mp={...this.m};this.mact=null;this.mwait=0}
  // Bölgenin yapılmamış ilk üç görevi ekranda durur; şartı dolan her görev sırasını beklemeden tamamlanır. Art arda bitenler, bildirimi okunsun diye aralıklı sayılır
  missions(dt=0){const b=this.biome,L=MIS[b];if(!L||this.mode=='menu'||this.mode=='ride')return;const m=this.m,o=this.mp,c=S.cnt[b]||(S.cnt[b]={});for(const k in m)if(k!='clean'&&m[k]>o[k]){c[k]=(c[k]||0)+m[k]-o[k];o[k]=m[k]}
    if(!this.mact)this.mact=L.map((_,i)=>i).filter(i=>!S.missions[b+'_'+i]).slice(0,3);if((this.mwait-=dt)>0)return;
    const i=L.findIndex((q,i)=>!S.missions[b+'_'+i]&&mval(q,m,c)>=1);if(i<0)return;S.missions[b+'_'+i]=1;this.mact=null;this.mwait=2.2;const r=60+b*15+Math.max(0,i-2)*15;this.st.shards+=r;this.st.score+=500;this.ui.mission(L[i],r);this.a.play('unlock');save()}
  // Isınma kuyruğu: ilk karşılaşmada geometri üretip takılmamak için gelecek sahnelerin modelleri önceden hazırlanır
  warmZone(id){const W=this.warmed||(this.warmed=new Set()),Q=this.wq||(this.wq=[]);if(W.has(id))return;W.add(id);this.w.warm(ZONES[id],Q);warmObs(ZONES[id],Q)}
  // sıradaki bölge yaklaşınca yaratıklarını arka planda yont
  foresee(){const a=this.w.span(this.p.d);for(let i=a.i+1;i<a.i+3;i++){const q=this.w.spans[i];if(q?.b!==undefined&&q.b!==this.biome){this.a.prepare(q.b);if(!forge.ready(q.b))forge.ensure(q.b);return}}}
  warmStep(ms){const t=performance.now();while(this.wq?.length&&performance.now()-t<ms)this.wq.shift()()}
  // Yükleme perdesi arkasında: seçilen bölümün tamamı
  async warmStart(b,onP){let k=0;const f=forge.ensure(b,x=>k=x);for(const id of BIOMES[b].zones)this.warmZone(id);const n=this.wq.length||1;while(this.wq.length){this.warmStep(24);onP?.((1-this.wq.length/n)*.6+k*.4);await new Promise(r=>setTimeout(r))}await f;onP?.(1)}
  bot(on=true){this.auto=on}
  update(rdt){if(!this.w)return;const p=this.p,e=this.e,P=e.P;this.frame++;if(this.pause)rdt=0;rdt=Math.min(rdt,.05);
    this.hitT=Math.max(0,(this.hitT||0)-rdt);const slow=p.has('slow');const tsT=this.hitT>0?.28:this.kill&&this.kill.t>.8?.5:1;this.ts=damp(this.ts,tsT,this.hitT>0?40:7,rdt);const dt=rdt*this.ts;U.uTime.value+=dt*(slow?.6:1);
    if(this.mode!='menu'){this.intro=Math.max(0,this.intro-rdt);this.dir.ensure(p.d+e.q.view+130);if(this.auto)autopilot(p,this.dir.rows,dt);const z=this.w.span(p.d).z;let n=dt>0?Math.ceil(dt/.0167):0,q=dt/n;for(let i=0;i<n;i++)p.step(q,{rows:this.dir.rows,diff:this.diff,vk:this.vkf||(this.vkf=d=>this.w.path.vk(d)),slow:slow?.6:1});
      this.events();while(this.dir.rows.length&&this.dir.rows[0].d<p.d-30)this.dir.rows.shift();const s=this.st;s.time+=dt;if(!p.dead){const dd=p.v*dt;s.score+=dd*s.mult*(p.has('double')?2:1);s.clean+=dd;s.cleanBest=Math.max(s.cleanBest,s.clean);this.m.dist=p.d-(this.b1||0);this.m.clean=Math.min(s.clean,this.m.dist)}
      const nb=this.dir.rows.some(r=>r.boss&&r.d>p.d-4&&r.d<p.d+70);if(nb&&!this.inBoss){this.ui.pop('boss');this.a.play('roar',0,.5)}if(!nb&&this.inBoss&&!p.dead){this.m.boss++;s.boss++;this.bonus(400);this.ui.pop('bossOk')}this.inBoss=nb;this.enter();this.missions(dt)}
    else{const f=this.w.path.vk(p.d);p.v=damp(p.v,11.5*f,1.6,dt);p.d+=p.v*dt;this.enter()}
    this.w.dyn=[];this.place(dt);this.ob.update(p,this.dir.rows,dt);this.it.update(p,this.dir.items,dt,(o,P)=>this.got(o,P));
    if(this.kill){if(!this.over&&rdt>0)this.kill.step(rdt)}else if(this.mode!='menu'&&this.mode!='ride')this.hol.update(p,dt,k=>{if(k=='escape'){this.m.escape++;this.st.escape++;this.ui.pop('escape');this.bonus(200)}else if(k=='seen'&&!this.seen){this.seen=1;this.ui.pop('seen')}});else this.hol.g.visible=false;
    this.ambient(dt);this.camera(rdt);const dark=smooth(.5,.12,this.w.env?.amS[1]||0);this.w.pv=(this.w.pv||new THREE.Vector3()).set(0,0,-p.v);this.w.fogMul=1;
    this.flareT=Math.max(0,(this.flareT||0)-rdt*.8);const lp=this.w.path.point(p.d+5.5,p.u*.4,2.0,[0,0,0]),lk=.8+1.5*Math.max(this.w.env?.encl||0,dark)+this.flareT*14+this.shotT*3;this.w.torch={x:lp[0],y:lp[1],z:lp[2],r:15+this.flareT*34+this.shotT*10,c:[2.3*lk,1.55*lk,.85*lk]};this.kill?.light(this.w.torch);this.shotT=Math.max(0,this.shotT-rdt*5);this.beam.visible=this.shotT>0;this.beam.material.uniforms.uA.value=this.shotT;
    if((this.frame&63)==0&&this.mode!='menu')this.foresee();if(!this.wq?.length){const a=this.w.span(p.d).i,q=this.w.spans[a+1];if(q)this.warmZone(q.z.id)}else if(this.frame%3==0)this.warmStep(1);
    this.w.update(p.d,dt,false);this.fx.flush();const sp=this.w.path.point(p.d+11,0,0,[0,0,0]);e.aimSun(...sp);
    // ekran efektleri
    const near=this.hol.near,v=p.v,mb=S.set.blur;const bl=(this.mode=='menu'?0:clamp((v-13)/18)*.085+(p.has('boost')?.08:0)+(this.ob.shake>.6?.02:0))*mb;P.blur.value=damp(P.blur.value,bl,5,rdt);P.danger.value=damp(P.danger.value,this.mode=='menu'?0:this.kill?.3:near*.75,3,rdt);P.slow.value=damp(P.slow.value,slow?1:0,5,rdt);
    const E=this.w.env;P.frost.value=damp(P.frost.value,0,1,rdt);P.drops.value=damp(P.drops.value,['falls','geyser'].includes(this.zoneId)?.5:E.storm>.5?.55:0,1,rdt);this.fade=damp(this.fade,0,2.2,rdt);let fd=this.fade;if(p.dead){this.deadT+=rdt;fd=Math.max(fd,this.kill.f);P.frost.value=this.kill.fr;if(this.kill.done&&!this.over)this.finish()}P.fade.value=fd;
    this.a.listen(e.cam);this.a.update(rdt,{snd:this.w.cur?.z.snd,speed:v,rail:this.over||p.dead?0:clamp(v/30),climb:this.w.path.at(p.d,{}).g,threat:Math.max(near,this.inBoss?.8:0,this.hol.threat*.35),play:this.mode!='menu'&&!p.dead?1:0})}
  // Vagon: rayda kalır, yatınca dingil üstünde sallanır
  place(dt){const p=this.p,T=U.uTime.value,sp=clamp(p.v/28);this.jit=(noise2(T*21,4)-.5)*.016*sp;this.train.matrix.copy(this.w.frameM(p.d,p.u*.40,this.jit-.02,0,1,this.kill?-this.kill.dip:0,-p.u*.10-p.lean*.10));this.train.matrixWorldNeedsUpdate=true;
    if(dt<=0||p.dead)return;const f=this.w.path.frame(p.d+3,{}),q=Math.abs(f.bank%6.283);
    // sert virajda ve dipte tekerlek kıvılcımı
    if(p.v>19&&q>.42&&(this.sk=(this.sk||0)-dt)<0){this.sk=.03;const s=f.bank>0?-1:1;this.fx.emit({n:2,p:this.w.path.point(p.d+2.2,s*.95,.12,[0,0,0]),ps:.04,v:[f.r[0]*s*1.5,2.2,f.r[2]*s*1.5],vs:[1.6,1.4,2],life:.4,g:-9,size:.022,c:[7,3.6,1],kind:1})}
    if(p.has('boost'))this.fx.emit({n:3,p:this.w.path.point(p.d+9,0,1.6,[0,0,0]),ps:[3,2,2],vs:.4,life:.4,size:.05,c:[6,3.2,.7],kind:1,st:.3});if(p.has('magnet')&&Math.random()<.5)this.fx.emit({n:1,p:this.w.path.point(p.d+6,0,1,[0,0,0]),ps:[1.6,1,1],vs:.4,life:.4,size:.05,c:[4,.7,.6],kind:1})}
  ambient(dt){const A=this.w.cur?.z.ambient;if(!A||dt<=0||(this.amb-=dt)>0)return;const p=this.p,R=(a,b)=>a+Math.random()*(b-a),sd=Math.random()<.5?-1:1,d=p.d+R(18,60);const at=(u,h)=>this.w.path.point(d,u,h,[0,0,0]);const gy=u=>{const q=this.w.path.at(d,{});return this.w.height(u,q.x+u,d,q.y)-q.y};
    if(A=='vents'){this.amb=.12;const u=sd*R(7,22);this.fx.emit({n:3,p:at(u,gy(u)),ps:.3,v:[-.5,R(2,5),0],vs:.6,life:2.4,drag:.6,size:.9,c:[.9,.92,.95],kind:0,a:.4})}
    else if(A=='sparks'){this.amb=R(.5,1.6);const P=at(sd*4,4.4);this.fx.emit({n:22,p:P,ps:.1,v:[-sd,-1,0],vs:2.5,life:.7,g:-9,size:.035,c:[4,5,8],kind:1});this.a.at('zap',P,.35)}
    else if(A=='eyes'||A=='whisper'){this.amb=R(.5,1.4);const u=sd*R(8,18),P=at(u,Math.max(-1,A=='eyes'?gy(u):0)+R(1,2.6));for(const s of[-.13,.13])this.fx.emit({n:1,p:[P[0]+s,P[1],P[2]],life:1.8,size:.07,c:A=='eyes'?[3,2.4,.5]:[4,.5,.9],kind:1,st:0})}
    else if(A=='windows'){this.amb=R(1,3);const P=at(sd*R(8,11),R(1.5,3));this.fx.emit({n:8,p:P,ps:.5,v:[0,.6,0],vs:.3,life:2.2,size:.05,c:[4,2.4,.8],kind:1})}
    else if(A=='bubbles'){this.amb=.25;const u=sd*R(5,16);const P=at(u,0);P[1]=-15.6;this.fx.emit({n:3,p:P,ps:.5,v:[0,1.2,0],vs:.3,life:1.8,size:.4,c:[.4,.7,.2],kind:0,a:.4})}
    else if(A=='wormTrail'){this.amb=.05;this.wm=(this.wm||0)+.05;const u=14+Math.sin(this.wm*.5)*4,dd=p.d+18+Math.sin(this.wm*.33)*14,q=this.w.path.at(dd,{});const P=this.w.path.point(dd,u,this.w.height(u,q.x+u,dd,q.y)-q.y,[0,0,0]);this.fx.emit({n:4,p:P,ps:[1,.1,1],v:[0,3.4,0],vs:[1.4,1.3,1.4],life:1,g:-7,size:.55,c:[.95,.72,.42],kind:0,a:.6})}
    else if(A=='deepShadow'){this.amb=R(5,10);this.a.at('groan',at(sd*20,-10),1)}}
  // Ön koltuk kamerası: göz rayın çerçevesinde yaşar; viraj yatışı, takla, yatma ve eğilme doğrudan hissedilir
  camera(dt,snap){const p=this.p,c=this.cam,cam=this.e.cam,w=this.w,asp=cam.aspect,land=smooth(.9,1.5,asp),T=U.uTime.value,menu=this.mode=='menu',P0=w.path;if(this.kill){if(this.ob)this.ob.shake=0;return this.kill.cam(cam,S.set)}
    const thr=this.hol?.near||0,sp=clamp((p.v-10)/20);const h=EYE-DUCK*p.duck+(this.jit||0);const P=P0.point(p.d,p.u*.86,h,[0,0,0]);
    const la=8+p.v*.16,A=P0.point(p.d+la,p.u*.5,lerp(1.0,.75,land)-.10*p.duck,[0,0,0]),B=P0.point(p.d+la*2.1,p.u*.2,.9,[0,0,0]);const F=P0.frame(p.d+1,this._cf||(this._cf={})),dl=la*1.4;// yol hedefi + yerel doğrultu karışımı: burun kadrajda sabit kalır
    const t=[0,1,2].map(i=>lerp(lerp(A[i],B[i],.38),P[i]+F.f[i]*dl-F.u[i]*dl*.13,.42));
    const f=P0.frame(p.d+1.5,{});c.sh=Math.max(0,c.sh-(dt||0)*2.6);c.sh=Math.max(c.sh,this.ob?.shake||0);if(this.ob)this.ob.shake=0;const ss=(c.sh*c.sh*.13+thr*.010+sp*sp*.012)*S.set.shake,N=k=>(noise2(T*17,k)-.5)*2*ss;cam.position.set(P[0]+N(1),P[1]+N(2),P[2]+N(3)*.5);
    const rl=c.roll=damp(c.roll,-p.lean*.10-p.u*.085,9,dt||0),cs=Math.cos(rl),sn=Math.sin(rl);const u=[0,1,2].map(i=>f.u[i]*cs+f.r[i]*-sn);cam.up.set(...u);cam.lookAt(t[0]+N(4)*3,t[1]+N(5)*3,t[2]);
    const it=this.intro>0?smooth(0,1.7,this.intro):0;const fv=lerp(lerp(80,72,smooth(.56,1,asp)),64,land)+sp*9+(p.has('boost')?8:0)-it*10;c.fov=snap?fv:damp(c.fov,fv,4,dt);cam.fov=c.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()}
}
