// Oyuncu simülasyonu ve çarpışma (Three.js'ten bağımsız; bot testleri aynı kodu kullanır).
import {clamp,damp} from '../core/util.js';import {AIR,speedAt} from './director.js';
export const LW=1.8;
export class Player{
  constructor(){this.d=0;this.lane=1;this.u=0;this.h=0;this.vh=0;this.st='run';this.slideT=0;this.buf=null;this.bufT=0;this.air=0;this.v=0;this.sp=1;this.stumbleT=0;this.inv=0;this.dead=null;this.pw={};this.hits=0;this.dist=0;this.ph=0;this.surfaceH=0;this.ev=[];this.lean=0}
  has(p){return (this.pw[p]||0)>0}
  input(a){if(this.dead)return;if(a=='left'||a=='right'){const t=clamp(this.lane+(a=='left'?-1:1),0,2);if(t!=this.lane){this.prev=this.lane;this.lane=t;this.ev.push('lane')}else this.ev.push('edge');return}
    this.buf=a;this.bufT=.18;this.tryBuf()}
  tryBuf(){if(!this.buf)return;const g=this.h<=.001&&this.st!='fall';if(this.buf=='jump'&&g){const G=this.G=8*1.62/(AIR*AIR);this.vh=G*AIR/2;this.h=.002;this.st='jump';this.air=0;this.slideT=0;this.buf=null;this.ev.push('jump')}
    else if(this.buf=='slide'){if(g){this.st='slide';this.slideT=.62;this.buf=null;this.ev.push('slide')}else if(this.st=='jump'){this.vh=Math.min(this.vh,-15);this.dive=1}}}
  // world: {rows, gaps, vmul}
  step(dt,W){if(this.dead){this.dt=(this.dt||0)+dt;if(this.dead=='fall'){this.vh-=24*dt;this.h+=this.vh*dt;this.d+=this.v*dt*.55}else{this.v=damp(this.v,0,7,dt);this.d+=this.v*dt;this.h=damp(this.h,0,9,dt)}return}
    for(const k in this.pw)this.pw[k]=Math.max(0,this.pw[k]-dt);this.inv=Math.max(0,this.inv-dt);this.stumbleT=Math.max(0,this.stumbleT-dt);this.bufT-=dt;if(this.bufT<0)this.buf=null;
    const tv=speedAt(this.d+(W.diff||0),W.vmul||1)*(this.has('boost')?1.45:1)*(this.stumbleT>0?.72:1)*(W.slow||1);this.v=this.v<tv?Math.min(tv,this.v+(this.v<8?26:9)*dt):damp(this.v,tv,5,dt);
    const d0=this.d;this.d+=this.v*dt;this.dist=this.d;this.ph+=dt*clamp(1.05+this.v*.052,1.2,2.35);
    const tu=(this.lane-1)*LW,o=this.u;this.u=this.u+clamp(tu-this.u,-dt*LW/.17,dt*LW/.17)*1;this.lean=damp(this.lean,(this.u-o)/dt*.045,14,dt);
    if(this.st=='jump'){this.air+=dt;this.vh-=(this.G+(this.dive?30:0))*dt;this.h+=this.vh*dt;if(this.h<=0){this.h=0;this.vh=0;const dv=this.dive;this.dive=0;this.st='run';this.ev.push('land');if(dv||this.buf=='slide'){this.buf='slide';this.bufT=.1}}}
    if(this.st=='slide'){this.slideT-=dt;if(this.slideT<=0)this.st='run'}this.tryBuf();this.collide(d0,W)}
  over(l){return Math.abs(this.u-(l-1)*LW)<LW*.5+.12}
  collide(d0,W){const g=this.has('ghost')||this.has('boost');
    if(this.h<=0&&!g)for(const q of W.gaps){if(this.d>q.d0+.35&&this.d<q.d1-.35){const l=Math.round(this.u/LW+1);if(q.m>>l&1&&Math.abs(this.u-(l-1)*LW)<LW*.42){if(this.has('shield')){this.pw.shield=0;this.ev.push('shield');this.vh=(this.G||28)*AIR/2;this.G=this.G||28;this.h=.01;this.st='jump';this.inv=1.2;return}this.dead='fall';this.st='fall';this.vh=-1;this.ev.push('fall');return}}}
    for(const row of W.rows){if(row.d<d0-26||row.d>this.d+26)continue;for(const o of row.obs){if(o.hit||o.t=='gap')continue;const a=o.d-o.len/2,b=o.d+o.len/2;if(this.d<a||d0>b)continue;let on=false;for(let l=o.l;l<o.l+o.w;l++)if(Math.abs(this.u-(l-1)*LW)<LW*.5+.02)on=true;
        if(!on){if(!o.near&&Math.abs(this.d-o.d)<1.2){o.near=1;const e=Math.min(Math.abs(this.u-(o.l-1)*LW),Math.abs(this.u-(o.l+o.w-2)*LW));if(e<LW*1.25&&o.t!='static')this.ev.push('near')}continue}
        if(o.q=='J'&&this.h>.62)  {if(!o.ok){o.ok=1;this.ev.push('over')}continue}if(o.q=='S'&&this.st=='slide'&&this.h<.3){if(!o.ok){o.ok=1;this.ev.push('under')}continue}if(o.t=='fork'&&this.h<=0&&!g)continue;
        if(g||this.inv>0){continue}o.hit=1;this.hitObs(o)}}}
  hitObs(o){this.hitK=o.k;if(this.has('shield')){this.pw.shield=0;this.inv=1.1;this.ev.push('shield');return}this.hits++;this.stumbleT=.75;this.inv=1.25;this.ev.push('hit')}
}
// Basit ileri bakışlı bot: engel tablolarını oyuncunun gördüğü şekilde okur.
export function autopilot(p,rows,dt){const v=Math.max(p.v,10);const up=rows.filter(r=>r.d+(r.obs[0].len/2)>p.d-.5&&r.d-p.d<v*1.9).slice(0,2);const r=up[0];if(!r)return;const dist=r.d-(r.obs[0].t=='gap'||r.obs[0].t=='fork'?r.obs[0].len/2:.6)-p.d;const cell=l=>r.cells[l];const nx=up[1];
  if(dist<v*1.25&&dist>-.5){const opts=[0,1,2].filter(l=>!cell(l)||cell(l).q!='B');let best=null,bs=99;for(const l of opts){const steps=Math.abs(l-p.lane);if(steps*.2*v>dist+.5&&steps)continue;let sc=steps*1.2+(cell(l)?.8:0)+(l==r.safe?-.9:0);if(steps==2&&cell(1)&&cell(1).q=='B'&&dist<v*.35)sc+=9;if(nx){const ok=[0,1,2].filter(m=>!nx.cells[m]||nx.cells[m].q!='B');if(!ok.some(m=>Math.abs(m-l)<=1))sc+=5}if(sc<bs){bs=sc;best=l}}
    if(best!=null&&best!=p.lane&&p.h<1.2){p.input(best<p.lane?'left':'right');return}
    const c=cell(p.lane);if(c&&p.st!='jump'){if((c.q=='J')&&dist<v*.22)p.input('jump');else if(c.q=='G'&&dist<v*.12)p.input('jump');else if(c.q=='S'&&dist<v*.2&&p.st!='slide')p.input('slide')}else if(c&&c.q=='S'&&p.st=='jump'&&dist<v*.3)p.input('slide')}}
