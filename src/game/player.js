// Vagondaki yolcunun simülasyonu ve çarpışma (Three.js'ten bağımsız; bot testleri aynı kodu kullanır).
// Tren hep rayda gider. Oyuncu sola/sağa yatar (3 konum), eğilir ve fener ışığıyla ray üstündeki engeli kırar.
import {clamp,damp} from '../core/util.js';import {speedAt,launch} from './director.js';
export const LW=1.5;   // tehlike sütunlarının genişliği
export const SWAY=1.15;// yatınca başın merkezden uzaklığı
export const EYE=1.35,DUCK=.68,RANGE=1.7;// göz yüksekliği, eğilme payı, ışık menzili (sn)
export class Player{
  constructor(){this.d=0;this.lane=1;this.u=0;this.h=0;this.st='ride';this.slideT=0;this.duck=0;this.v=0;this.stumbleT=0;this.inv=0;this.dead=null;this.pw={};this.hits=0;this.cool=0;this.ev=[];this.lean=0;this.shot=null;this.easeT=0}
  has(p){return (this.pw[p]||0)>0}
  input(a){if(this.dead)return;if(a=='left'||a=='right'){const t=clamp(this.lane+(a=='left'?-1:1),0,2);if(t!=this.lane){this.lane=t;this.ev.push('lane')}return}
    if(a=='slide'){this.st='slide';this.slideT=.72;this.ev.push('slide')}else if(a=='fire'&&this.cool<=0){this.cool=.34;this.want=1}}
  // Fren: hızı %38 keser, son 2,5 saniyede yumuşakça geri verir. Dirilince de hız yavaş yavaş döner
  get hold(){return(1-.38*clamp((this.pw.brake||0)/2.5))*(1-.5*this.easeT/6)}
  // W: {rows, diff, slow, vk(d)}
  step(dt,W){if(this.dead){this.dt=(this.dt||0)+dt;this.v=damp(this.v,0,3.2,dt);this.d+=this.v*dt;return}
    for(const k in this.pw)this.pw[k]=Math.max(0,this.pw[k]-dt);this.inv=Math.max(0,this.inv-dt);this.stumbleT=Math.max(0,this.stumbleT-dt);this.cool=Math.max(0,this.cool-dt);
    this.easeT=Math.max(0,this.easeT-dt);const tv=launch(this.d)*this.hold*speedAt(this.d+(W.diff||0),W.vk?W.vk(this.d):1)*(this.has('boost')?1.35:1)*(this.stumbleT>0?.8:1)*(W.slow||1);this.v=damp(this.v,tv,this.v<tv?3:this.has('brake')?1.8:3.6,dt);
    const d0=this.d;this.d+=this.v*dt;
    const tu=(this.lane-1)*SWAY,o=this.u;this.u+=clamp(tu-this.u,-dt*SWAY/.16,dt*SWAY/.16);this.lean=damp(this.lean,(this.u-o)/dt*.06,14,dt);
    if(this.st=='slide'){this.slideT-=dt;if(this.slideT<=0)this.st='ride'}this.duck=damp(this.duck,this.st=='slide'?1:0,this.st=='slide'?22:11,dt);
    if(this.want){this.want=0;this.fire(W)}this.collide(d0,W)}
  // Işık: menzildeki en yakın kırılabilir (J) engeli yok eder
  fire(W){let t=null;for(const r of W.rows){if(r.d<this.d+1||r.d>this.d+this.v*RANGE+6)continue;for(const o of r.obs)if(o.q=='J'&&!o.hit){t={r,o};break}if(t)break}
    this.shot=t&&t.o;if(t){t.o.hit=t.o.brk=1;for(let l=t.o.l;l<t.o.l+t.o.w;l++)t.r.cells[l]=null}this.ev.push(t?'break':'fire')}
  collide(d0,W){const g=this.has('ghost')||this.has('boost');
    for(const row of W.rows){if(row.d<d0-6||row.d>this.d+6)continue;for(const o of row.obs){if(o.hit)continue;const a=o.d-o.len/2,b=o.d+o.len/2;if(this.d<a||d0>b)continue;
        const l0=(o.l-1.5)*LW,l1=l0+o.w*LW;// tehlikenin yanal aralığı
        const on=o.q!='B'?true:this.u>l0-.22&&this.u<l1+.22;// alçak giriş ve ray üstü engel tüm vagonu ilgilendirir
        if(!on){if(!o.near&&Math.abs(this.d-o.d)<1.2){o.near=1;if(o.t!='static')this.ev.push('near')}continue}
        if(o.q=='S'&&this.duck>.55){if(!o.ok){o.ok=1;this.ev.push('under')}continue}
        if(g||this.inv>0)continue;o.hit=1;this.hitObs(o)}}}
  hitObs(o){this.hitK=o.k;if(this.has('shield')){this.pw.shield=0;this.inv=1.1;this.ev.push('shield');return}this.hits++;this.stumbleT=.6;this.inv=1.25;this.ev.push('hit')}
}
// Basit ileri bakışlı bot: engel tablolarını oyuncunun gördüğü şekilde okur.
export function autopilot(p,rows,dt){const v=Math.max(p.v,8),r=rows.find(r=>r.d>p.d-.8);if(!r)return;const dist=r.d-p.d;if(dist>v*1.35)return;
  if(p.cool<=0&&dist<v*.95&&r.obs.some(o=>o.q=='J'&&!o.hit)){p.input('fire');return}
  const bad=l=>r.cells[l]?.q=='B';if(bad(p.lane)||(p.lane!=r.safe&&!bad(r.safe)&&dist>v*.5)){const o=[0,1,2].filter(l=>!bad(l)).sort((a,b)=>Math.abs(a-p.lane)-Math.abs(b-p.lane));const t=bad(p.lane)?o[0]:r.safe;if(t!==undefined&&t!=p.lane&&Math.abs(p.u-(p.lane-1)*SWAY)<.05)p.input(t<p.lane?'left':'right')}
  if(r.obs.some(o=>o.q=='S'&&!o.hit)&&dist<v*.24&&p.st!='slide')p.input('slide')}
