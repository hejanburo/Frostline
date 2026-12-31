// Tanıtım sürüşü: ilk oyunda sırayla altı ders. Her derste oyun durur, oyuncu hareketi yapınca kaldığı yerden sürer.
import {KINDS} from './director.js';import {S,save} from '../core/save.js';import {damp} from '../core/util.js';
const GAP={lean:14,fire:17,slide:10,grab:13,flare:0,mis:0},DEF={B:'iceBlock',J:'iceSpikes',S:'steelBar'},Q={lean:'B',fire:'J',slide:'S'};
export class Tour{
  // Dersleri parkura yerleştir: engel düz, görünür ve bölge sınırından uzak bir yere konur
  constructor(g){this.g=g;this.i=0;this.wait=0;this.k=1;this.L=[];const D=g.dir,P=g.w.path;let d=80;
    for(const k of Object.keys(GAP)){for(let n=0;n<30;n++){const s=D.spanAt(d);if(d-s.d0>14&&s.d1-d>14&&!P.rolling(d-26,d+8)&&P.sees(d,18)&&P.sees(d,9))break;d+=4}
      const q=Q[k];let o;if(q){const z=D.spanAt(d).z,n=z.obs.find(x=>KINDS[x].q==q&&KINDS[x].t=='static'&&(q!='B'||KINDS[x].w[0]==1))||DEF[q],K=KINDS[n],w=q=='B'?1:K.w[1],id=D.nid++,cells=[null,null,null];o={k:n,d,l:(3-w)/2,w,q,len:1.2,t:'static',sd:7,row:id};for(let l=Math.floor(o.l);l<Math.min(3,Math.ceil(o.l+w));l++)cells[l]={k:n,q};D.rows.push({id,d,obs:[o],cells,safe:q=='B'?2:1,v:D.vel(d)})}
      if(k=='grab'){D.shards(d,d+22,1,2);D.item('pw_shield',d+27,2,.2);d+=10}
      this.L.push({k,o,d:d-GAP[k]-(k=='grab'?10:0)});d+=k=='flare'?40:46}
    D.d=d+20;D.reach=[0,1,2]}
  // hareketi denetle; doğru hareket dersi bitirir
  ok(a){const g=this.g,p=g.p,k=this.L[this.i].k;if(!this.wait)return this.i>0&&a!='flare';
    if(k=='lean'?a!='left'&&a!='right':k=='grab'||k=='mis'?a=='flare':a!=k)return false;
    this.wait=0;this.i++;g.a.duck(1);g.a.play('ui');g.ui.lesson();if(k=='fire')p.cool=0;
    if(k=='slide'){p.input('slide');p.slideT=(this.L[this.i-1].o.d+2-p.d)/Math.max(p.v,5)+.2;return false}
    if(this.i==this.L.length)this.end();return k!='grab'&&k!='mis'}
  end(){const g=this.g;S.tour=true;save();g.tour=null;g.a.duck(1);g.ui.lesson();g.energy=Math.max(1,g.energy);g.ui.pop('ready')}
  // atla: ders engelleri kalkar, sürüş normal devam eder
  skip(){this.g.clearNear();this.end()}
  // kareyi yavaşlat/durdur
  time(dt){this.k=damp(this.k,this.wait?0:1,12,dt);if(this.wait&&this.k<.03)this.k=0;return dt*this.k}
  step(){const g=this.g,p=g.p,h=g.hol,l=this.L[this.i];p.inv=Math.max(p.inv,.6);if(this.wait)return;
    if(l.k=='flare'){if(p.d>l.d-14&&h.st!='chase'){h.st='chase';h.threat=.5;h.calm=0;h.show=1.5;g.a.play('hollow')}if(h.st=='chase')h.t=6}else if(this.i<4)h.t=Math.max(h.t,1.5);
    if(p.d<l.d)return;if(l.k=='fire'&&l.o.hit){this.i++;return}
    this.wait=1;g.a.duck(.35);g.ui.lesson(l.k,this.i,this.L.length)}
}
