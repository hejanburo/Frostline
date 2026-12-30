// Yakalanma sahnesi. Fren ve kıvılcım -> fener söner, karanlıkta kısa parlamalar -> atılış -> yüz yüze -> darbe -> vagondan savrulma.
// Altı saldırı ailesi: takipçi (önden ve yandan), tazı, sürüngen, hayalet, uçan, dev. Beden, ses ve parçacıklar bölgeye göre değişir. Süreler gerçek saniyedir; sahne ağır çekimden etkilenmez.
import * as THREE from '../../vendor/three.module.js';import {clamp,lerp,smooth,damp,noise2} from '../core/util.js';import {VOICE,GORE,HITS} from './lore.js';
const FL=[.98,1.38,1.78],DD=[15,9.5,5.6];// parlama anları ve o andaki uzaklık
const TW=.55;// vuruşta gövde dönüşü: kalkan kol dar ekranda kadraja girer
const PB=[0,.6,.25,.35,.2,.15,.2,.35,.15,.62,.2,.3];// uzun burunlu/iri takipçiler yüz yüze sahnede biraz geride durur
let turn=0;
export class Kill{
  constructor(g,k){this.g=g;this.k=k;this.B=g.killB||0;this.lift=0;this.t=0;this.f=0;this.fr=0;this.dip=0;this.done=false;this.o={};this.sd=g.p.u>.2?-1:g.p.u<-.2?1:Math.random()<.5?-1:1;this.side=k=='hollow'&&turn++%2==1;this.L=[8,g.p.u*.4,1];this.shell=!!g.w.span(g.p.d).z.shell;this.fov=g.cam.fov;this.sh=1;
    if(k!='hollow')this.c=g.cre.take({k:{beast:'slam',hound:'stalker',flyer:'wraith'}[k]||k});else{g.hol.b.jaw=.2;g.hol.b.look=0}this.vis(false);g.ui.cine(true)}
  vis(v){const m=this.c?this.c.g:this.g.hol.g;m.visible=v}
  at(k,t){return this.t>=t&&!this.o[k]?(this.o[k]=1):0}
  put(d,u,h,ry=Math.PI,s=1,rx=0,rz=0){const m=this.g.w.frameM(this.g.p.d+d,u,h,ry,s,rx,rz),o=this.c?this.c.g:this.g.hol.g;o.matrix.copy(m);o.matrixWorldNeedsUpdate=true}
  end(){if(this.c)this.g.cre.give(this.c);this.g.hol.g.visible=false;this.g.ui.cine(false)}
  skip(){if(this.t>1.4)this.t=99}
  step(dt){this.t+=dt;const t=this.t,g=this.g,p=g.p,a=g.a,K=this.k;
    if(t>=5.3){this.f=1;this.done=true;return}
    // --- sesler ve olaylar ---
    if(this.at('br',.02)){a.play('scrape',0,1.2);a.play('clang',0,.7)}
    if(this.at('dark',.72)){a.play('drip',0,.8);g.clearNear()}
    [.85,1.25,1.65,1.98].forEach((x,i)=>this.at('h'+i,x)&&a.play('heart',0,1.2));if(this.at('b',1.1))a.play('breath',1,2);
    FL.forEach((x,i)=>{if(this.at('z'+i,x-.04)){a.play('zap',0,.35);if(!this.side||!i)a.play({crawler:'chitter',beast:'rumble',wraith:'whisper',hound:'growl',flyer:'whoosh'}[K]||'stomp',0,.5+i*.25,VOICE[this.B])}});
    if(this.side&&this.at('w',1.95))a.play('whisper',0,1.6);
    if(this.at('go',this.side?2.5:2.05))a.play('stinger',0,.8);
    if(this.at('land',this.side?2.62:2.42)){if(K!='wraith')a.play('boom',0,.8);this.sh=1.4;navigator.vibrate?.(80)}
    if(this.at('roar',this.side?2.66:2.5)){const V=VOICE[this.B];a.play({crawler:'screech',wraith:'wail',beast:'roar',hollow:'hollow',hound:'roar',flyer:'screech'}[K],0,1.4,K=='hound'?V*1.35:K=='flyer'?V*1.2:V);if(K=='hollow')a.play('roar',0,.8,V)}
    if(this.at('hit',3.8)){this.sh=1.7;navigator.vibrate?.([90,40,160]);if(K=='wraith')a.play('shatter',0,1.1);else{a.play('death',0,1);a.play('hit',0,.8);if(K!='beast')g.ui.slash()}if(K!='wraith')a.play(HITS[this.B],0,.7);this.burst(K=='beast'?5:1.5)}
    // --- karanlık ---
    const fl=Math.max(...FL.map(x=>smooth(.11,.03,Math.abs(t-x)))),dark=smooth(.4,.72,t)*(1-smooth(this.side?2.45:2.02,this.side?2.62:2.14,t));
    this.f=Math.max(dark*lerp(.94,.1,fl),this.side?smooth(1.9,2.0,t)*(1-smooth(2.45,2.6,t))*.72:0);this.f=Math.max(this.f,K=='beast'?smooth(3.8,3.88,t):smooth(4.1,4.85,t));
    this.lit=t<.5?1:dark>.5?fl:.75+.35*noise2(t*13,3);
    this.dip=.10*smooth(0,.2,t)*(1-smooth(.5,1,t))+(K=='wraith'||K=='beast'||this.side?0:.09*smooth(2.38,2.46,t)*(1-.5*smooth(2.5,3,t)));
    if(t<.75&&(this.sp=(this.sp||0)-dt)<0){this.sp=.025;for(const s of[-1,1])g.fx.emit({n:3,p:g.w.path.point(p.d+1.6,s*.95,.12,[0,0,0]),ps:.05,v:[s*1.4,2.6,-3],vs:[1.6,1.5,2],life:.5,g:-9,size:.03,c:[8,3.8,1],kind:1})}
    this['do_'+K](t,dt,fl);
    // --- kamera (ray çerçevesinde) ---
    this.sh=Math.max(0,this.sh-dt*1.9);const T=this.T,r=t<2?14:11;for(let i=0;i<3;i++)this.L[i]=damp(this.L[i],T[i],r,dt)}
  stage(t){return t<1.18?0:t<1.58?1:2}
  // darbede bölgenin kendi maddesi saçılır: lav, spor, saman, tüy, kum, kıvılcım
  burst(d){const c=GORE[this.B],hot=Math.max(...c)>1.6;this.g.fx.emit({n:46,p:this.g.w.path.point(this.g.p.d+d,this.g.p.u*.86,1.3,[0,0,0]),ps:.3,v:[0,1.5,1],vs:[4,3,4],life:1.1,g:-6,drag:.6,size:hot?.05:.09,c,kind:hot?1:2})}
  mist(d,u,h,n=2,c=GORE[this.B].map(x=>Math.min(1.2,x*.8+.12))){if(Math.random()<.6)this.g.fx.emit({n,p:this.g.w.path.point(this.g.p.d+d,u,h,[0,0,0]),ps:.12,vs:[.7,.4,1.6],life:.7,drag:1.5,size:.5,c,kind:0,a:.3})}
  do_hollow(t,dt,fl){const H=this.g.hol,b=H.b,S=H.scale||1,u0=this.g.p.u*.86,top=2.0-4.2*S;let i=this.stage(t);this.T=[8,u0*.5,1.15];
    if(t<.8){this.vis(false);return}
    const k=smooth(2.05,2.42,t),roar=smooth(this.side?2.6:2.45,this.side?2.72:2.62,t)*(1-smooth(3.5,3.7,t)),hit=smooth(3.48,3.74,t),lunge=smooth(3.74,3.84,t)*(1-smooth(3.9,4.2,t)),q0=1+(S-1)*1.15,n=noise2(t*22,7)-.5;b.jaw=Math.max(.15,roar)*(.85+.3*noise2(t*18,2));
    if(this.side){const D=PB[this.B]+(2.75-.5*smooth(2.7,3.5,t)-.75*lunge)*q0,u=u0+this.sd*D*.9,d=D*.44;if(t<1.9){this.vis(i==0);b.play('loom',.01);b.update(dt);this.put(DD[0],0,-.1,Math.PI,S);return}
      this.vis(true);if(t<3.5){b.play('loom',.05);b.update(dt)}else{b.play(t<3.88?'strike':'loom',t<3.88?.1:.35);b.update(dt,t<3.88?.1+.47*hit:undefined)}
      const ry=Math.atan2(u-u0,-d)+TW*hit*(1-smooth(3.9,4.2,t));this.put(d,u,top+n*.1*roar+.15*hit,ry,S,-.05-.11*roar);const q=smooth(1.98,2.5,t);this.T=[lerp(8,d*.6,q),lerp(u0*.5,u0+(u-u0)*.6,q),lerp(1.15,1.7,q)];if(roar>.3)this.mist(d*.45,u0+(u-u0)*.45,1.5);return}
    this.vis(true);if(t<2.05){b.play('loom',.01);b.update(dt);this.put(DD[i],Math.sin(i*2.3)*.5*(2-i),-.1,Math.PI,S);return}
    if(k<1){b.play('jump',.1);b.update(dt,.25+k*.5);this.put(lerp(5.6,2.75*q0,k*k),u0*k,lerp(-.1,top,k)+Math.sin(k*Math.PI)*1.3,Math.PI,S,-.2*k)}
    else{if(t<3.5){b.play('loom',.12);b.update(dt)}else{b.play(t<3.88?'strike':'loom',t<3.88?.1:.35);b.update(dt,t<3.88?.1+.47*hit:undefined)}
      this.put(PB[this.B]+(lerp(2.75,2.2,smooth(2.5,3.5,t))-.75*lunge)*q0,u0,top+n*.12*roar+.15*hit*(1-smooth(3.9,4.2,t)),Math.PI+n*.12*roar+TW*hit*(1-smooth(3.9,4.2,t)),S,-.06-.1*roar)}
    this.T=[1.5,u0-.35*hit*(1-smooth(3.9,4.1,t)),lerp(1.2,1.78,k)];if(roar>.3)this.mist(1.1,u0,1.7,3)}
  // Tazı: rayda sana doğru koşar, vagonun burnuna atlar, yüzüne hırlar, dişleyip silkeler
  do_hound(t,dt){const u0=this.g.p.u*.86,i=this.stage(t),k=smooth(2.05,2.42,t),roar=smooth(2.5,2.65,t)*(1-smooth(3.45,3.6,t)),hit=smooth(3.66,3.82,t),sh=smooth(3.8,3.88,t)*(1-smooth(4.5,4.8,t)),n=noise2(t*24,5)-.5,a=this.c.a;this.T=[7,u0*.5,.9];if(t<.8){this.vis(false);return}
    this.vis(true);a.nod=.38*k;a.jaw=t<2.05?.3:hit>.9?.08:.3+.7*Math.max(roar,smooth(3.5,3.68,t));if(t<2.05){a.update(dt,1);this.put(DD[i]+.8-(t-FL[i])*7,Math.sin(i*2.1)*.5*(2-i),0,Math.PI,1.1);return}
    a.update(dt,k<1?1-k:0,k<1?Math.sin(k*Math.PI)*.9+.25*k:.25+.35*hit);
    this.put(lerp(lerp(6.5,3.35,k*k),3.0,smooth(2.6,3.5,t))-.5*hit,u0*k+n*.05*roar+Math.sin(t*34)*.13*sh,lerp(0,-.72,k)+Math.sin(k*Math.PI)*1.1+.08*n*roar,Math.PI+Math.sin(t*34)*.22*sh+n*.08*roar,1.1,-.05*roar,Math.sin(t*34+1)*.16*sh);
    this.T=[1.6,u0+Math.sin(t*34)*.10*sh,lerp(.9,1.32,k)];if(roar>.3)this.mist(1.1,u0,1.25,2)}
  // Uçan: karanlıkta üstünde döner, pençeleri önde dalar, seni kapıp havaya kaldırır
  do_flyer(t,dt){const u0=this.g.p.u*.86,i=this.stage(t),k=smooth(2.05,2.5,t),roar=smooth(2.55,2.7,t)*(1-smooth(3.4,3.6,t)),go=smooth(3.8,4.9,t),n=noise2(t*20,5)-.5,a=this.c.a;this.T=[7,u0*.5,1.9];if(t<.8){this.vis(false);return}
    this.vis(true);const S=1.25,max=this.shell?(this.B==6?5:2.4):11;this.lift=max*go*go*(3-2*go);
    if(t<2.05){a.update(dt,.1);this.put(DD[i]*.85,Math.sin(i*2.6+1)*1.1*(2-i),1.3-.4*i,Math.PI,S,0,Math.sin(t*5)*.25);return}
    a.update(dt,Math.max(k*.35+.25*roar,smooth(3.5,3.8,t)));const near=lerp(lerp(7,2.35,k),1.75,smooth(3.55,3.82,t));
    this.put(near+.35*go,u0+n*.06*roar+Math.sin(t*2.4)*.05,lerp(lerp(3.4,-1.35,k),-.35,smooth(3.6,3.9,t))+this.lift+.1*Math.sin(t*9),Math.PI+n*.1*roar,S,-.12*roar);
    const q=smooth(3.95,4.5,t);this.T=[lerp(1.8,3.2,q),u0,lerp(lerp(1.9,1.42,k),this.lift*.55,q)];if(roar>.3)this.mist(1.2,u0,1.4,2);if(t>2.1&&Math.random()<.4)this.g.fx.emit({n:1,p:this.g.w.path.point(this.g.p.d+1.6,u0,1.6+this.lift,[0,0,0]),ps:[1.2,.6,.5],vs:1.2,life:1.4,g:-1.5,drag:1.5,size:.10,c:GORE[this.B].map(x=>Math.min(x,1.5)),kind:2})}
  do_crawler(t,dt){const u0=this.g.p.u*.86,i=this.stage(t),k=smooth(2.05,2.42,t),roar=smooth(2.45,2.6,t),hit=smooth(3.55,3.82,t),n=noise2(t*24,5)-.5,n2=noise2(t*19,9)-.5;this.T=[7,u0*.5,.8];if(t<.8){this.vis(false);return}
    this.vis(true);this.c.a.sting=t<2.05?0:.35*k-1.15*hit;this.c.a.update(dt,t<2.05?1.4:2.6);
    if(t<2.05)this.put(DD[i]-(t-FL[i])*3,Math.sin(i*2.1)*.6*(2-i),.05,Math.PI,1.2);
    else this.put(lerp(lerp(5.4,2.55,k*k),1.75,hit)-.35*smooth(2.6,3.5,t),u0*k+n*.1*roar,lerp(.05,.42,k)+Math.sin(k*Math.PI)*1.5+hit*.25,Math.PI+n2*.3*roar,1.2,-.28*k+n*.2*roar,n2*.25*roar);
    if(t>=2.05)this.T=[1.5,u0,lerp(.8,1.25,k)]}
  do_wraith(t,dt){const u0=this.g.p.u*.86,i=this.stage(t),k=smooth(2.05,2.9,t),go=smooth(3.55,3.9,t);this.T=[7,u0*.5,1.4];if(t<.8){this.vis(false);return}
    this.vis(t<3.95);this.c.a.update(dt,k);const d=t<2.05?DD[i]:lerp(lerp(5.6,2.4,k),-.8,go*go);this.put(d,lerp(Math.sin(t*2)*.4,u0,k),lerp(-.4,-.78,k),Math.PI,1,0,Math.sin(t*3)*.06);
    if(t>=2.05)this.T=[2.2,u0,lerp(1.4,1.42,k)];this.fr=smooth(2.5,3.9,t)*1.1;if(t>2.1&&t<4)this.mist(Math.max(.8,d),u0,1.3,2)}
  do_beast(t,dt){const c=this.c.a,i=this.stage(t),up=t<2.05?[.15,.45,.75][i]:lerp(.75,1,smooth(2.05,2.5,t)),roar=smooth(2.5,2.7,t),hit=Math.pow(smooth(3.35,3.9,t),1.6);this.T=[9,0,lerp(1.5,3.6,up)];if(t<.8){this.vis(false);return}
    this.vis(true);c.jaw=.2+.8*roar;c.curl=lerp(.1,.05,hit);c.sway=t<2?1:.25*(1-hit);c.mesh.rotation.y=0;c.update(dt);// dümdüz karşıda durur: ray kıvrılsa da baş kameraya iner
    const m=this.g.w.frameM(this.g.p.d+1,0,0),o=this.c.g;o.matrix.copy(m).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-lerp(.05+.17*roar,.86,hit),Math.PI,0,'YXZ')).setPosition(0,-5.6-(1-up)*15,-lerp(17,13.6,hit)));o.matrixWorldNeedsUpdate=true;
    if(t>2.05)this.T=[lerp(9,5,hit),0,lerp(4.6,1.7,hit)];if(roar>.3&&hit<.5)this.mist(7,0,4,3);
    if(t>1&&Math.random()<.5)this.g.fx.emit({n:3,p:this.g.w.path.point(this.g.p.d+17,(Math.random()-.5)*6,-1,[0,0,0]),v:[0,4,0],vs:[3,2,3],life:1.1,g:-9,size:.25,c:[.6,.7,.8],kind:0,a:.6})}
  light(torch){const P=this.g.w.path.point(this.g.p.d+.7,this.side&&this.t>1.9?this.sd*.4:0,1.05,[0,0,0]),k=(this.lit||0)*(this.k=='beast'?7:this.k=='hound'||this.k=='flyer'?1.5:this.k=='hollow'?2.5:3.2);torch.x=P[0];torch.y=P[1];torch.z=P[2];torch.r=this.k=='beast'?30:20;torch.c=[2.3*k,1.6*k,1.0*k]}
  cam(cam,set){const g=this.g,p=g.p,w=g.w,t=this.t,W=w.path,S=set.shake,N=k=>(noise2(t*19,k)-.5)*2*(this.sh*this.sh*.05+.006+(t>2.45&&t<3.8?.022:0))*S;
    // savrulma: darbeden sonra vagondan aşağı düşer, yukarıda kalan yaratığa bakar
    const throwT=this.k=='wraith'||this.k=='beast'||this.k=='flyer'?0:clamp((t-3.82)/1.05),out=this.side?-this.sd:this.sd;let d=p.d-throwT*1.4,u=p.u*.86+out*throwT*(this.shell?1.5:3.6),h=1.33-.45*this.dip*3+2.6*throwT-8.5*throwT*throwT+this.lift;
    if(throwT>0){let gr=-.2;if(!this.shell){const q=W.at(d,{});gr=w.span(d).z.terrain?w.height(u,q.x+u,d,q.y)-q.y:-30}const lo=Math.max(gr+.45,-9);if(h<lo){h=lo;if(this.at('thud',0)){g.a.play('land',0,1.4);this.sh=1.5}}}
    if(this.k=='wraith')h-=.35*smooth(3.9,4.6,t);
    const P=W.point(d,u,h+Math.sin(t*2.6)*.012,[0,0,0]),L=this.L,f=W.frame(p.d+1,{}),A=this.k=='beast'?[0,1,2].map(i=>[f.x,f.y,-p.d-1][i]+f.f[i]*L[0]+f.r[i]*L[1]+f.u[i]*(L[2]-this.dip*6)):W.point(p.d+L[0],L[1],L[2]-this.dip*6,[0,0,0]);
    const rl=out*throwT*.95+N(6)*2+(this.side?this.sd*.06*smooth(2,2.6,t):0),cs=Math.cos(rl),sn=Math.sin(rl);cam.position.set(P[0]+N(1),P[1]+N(2),P[2]+N(3));cam.up.set(...[0,1,2].map(i=>f.u[i]*cs-f.r[i]*sn));cam.lookAt(A[0]+N(4),A[1]+N(5),A[2]);
    const fv=t<.7?84:t<2.05?66:this.k=='beast'?72:t<3.75?lerp(66,56,smooth(2.4,3.6,t)):78;this.fov=lerp(this.fov,fv,.12);cam.fov=this.fov+(cam.aspect>1?-4:0);cam.updateProjectionMatrix();cam.updateMatrixWorld()}
}
