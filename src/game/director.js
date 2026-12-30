// Parkur yönetmeni: tohumlu engel/ödül üretimi. Her satırda erişilebilir şerit kümesi izlenir;
// küme boşalıyorsa satır yeniden üretilir -> imkânsız kombinasyon oluşamaz. Three.js'ten bağımsız.
import {rng,hash3,clamp,lerp} from '../core/util.js';
// req: B=geçilmez (şerit değiştir), J=atla, S=eğil, G=boşluk(atla)
export const KINDS={
 iceBlock:{q:'B',t:'static',w:[1,2]},steelBar:{q:'S',t:'static',w:[1,3]},iceSpikes:{q:'J',t:'static',w:[1,3]},snowGate:{q:'S',t:'static',w:[2,3]},lowIce:{q:'S',t:'static',w:[1,3]},
 swingIce:{q:'B',t:'swing',w:[1,1]},dropIcicle:{q:'B',t:'drop',w:[1,2]},collapse:{q:'B',t:'drop',w:[2,2]},rockFall:{q:'B',t:'drop',w:[1,2]},waterJet:{q:'B',t:'rise',w:[1,2]},bergRise:{q:'B',t:'rise',w:[1,1]},
 geyser:{q:'B',t:'rise',w:[1,2],big:1},rollRock:{q:'B',t:'roll',w:[1,2]},logLow:{q:'J',t:'static',w:[2,3]},rollLog:{q:'J',t:'roll',w:[3,3]},rootGate:{q:'S',t:'static',w:[1,3]},treeBlock:{q:'B',t:'static',w:[1,2]},thornRise:{q:'J',t:'rise',w:[1,3]},
 lavaJet:{q:'B',t:'rise',w:[1,2]},basaltRise:{q:'B',t:'rise',w:[1,2]},lavaBomb:{q:'B',t:'drop',w:[1,1]},laserGate:{q:'S',t:'static',w:[2,3],alt:'J'},slideDoor:{q:'B',t:'door',w:[2,2]},elecRise:{q:'J',t:'rise',w:[1,3]},deskBlock:{q:'B',t:'static',w:[1,2]},pipeLow:{q:'S',t:'static',w:[2,3]},
 beamLow:{q:'S',t:'static',w:[2,3]},cartBlock:{q:'B',t:'static',w:[1,2]},gearCross:{q:'B',t:'static',w:[1,1]},fenceLow:{q:'J',t:'static',w:[1,3]},ghostRise:{q:'B',t:'rise',w:[1,1]},bellSwing:{q:'B',t:'swing',w:[1,1]},
 statueFall:{q:'B',t:'drop',w:[1,2]},chainSwing:{q:'B',t:'swing',w:[1,1]},spikeRise:{q:'J',t:'rise',w:[1,3]},pewLow:{q:'J',t:'static',w:[1,3]},mastLow:{q:'S',t:'static',w:[2,3]},anchorSwing:{q:'B',t:'swing',w:[1,1]},crateBlock:{q:'B',t:'static',w:[1,2]},tentacle:{q:'B',t:'rise',w:[1,2]},gasVent:{q:'S',t:'rise',w:[2,3]},
 pillarLow:{q:'S',t:'static',w:[2,3]},wormRise:{q:'B',t:'rise',w:[1,2]},stoneBlock:{q:'B',t:'static',w:[1,2]},sandBlade:{q:'B',t:'swing',w:[1,1]},lightning:{q:'B',t:'rise',w:[1,2]},windBlade:{q:'B',t:'swing',w:[1,1]},voidWall:{q:'B',t:'static',w:[1,2]},handGrab:{q:'B',t:'rise',w:[1,2]},eyeBeam:{q:'S',t:'static',w:[2,3]},
 platDrop:{q:'G',t:'gap',w:[1,2],fall:1},gap1:{q:'G',t:'gap',w:[1,2]},gapW:{q:'G',t:'gap',w:[3,3]},fork:{q:'B',t:'fork',w:[1,1]},
 // yaratıklar
 wraith:{q:'S',t:'cre',w:[1,2],c:1},crawler:{q:'J',t:'cre',w:[1,1],c:1},stalker:{q:'B',t:'cre',w:[1,1],c:1},watcher:{q:'J',t:'cre',w:[3,3],c:1},mimic:{q:'B',t:'cre',w:[1,1],c:1},
 slam:{q:'B',t:'slam',w:[1,2],c:1},hslam:{q:'B',t:'slam',w:[1,1],c:1}};
export const speedAt=(d,m=1)=>(13+12.5*(1-Math.exp(-Math.max(0,d)/2400)))*m;
export const AIR=.68;// zıplama süresi (sn) – hızdan bağımsız sabit
export class Director{
  constructor(seed,spanAt,o={}){this.r=rng(seed*131+7);this.spanAt=spanAt;this.o=o;this.d=o.start??75;this.reach=[1];this.rows=[];this.items=[];this.gaps=[];this.lastQ='';this.last=[];this.itemD=70;this.pwD=230;this.relicD=380;this.nid=1;this.lane=1;this.stats={rows:0,retry:0}}
  vel(d){return speedAt(d+(this.o.diff||0),this.spanAt(d).z.vehicle?1.22:1)}
  diff(d){return clamp((d+(this.o.diff||0))/3800,0,1)}
  ensure(to){while(this.d<to)this.row()}
  row(){const r=this.r,d=this.d,s=this.spanAt(d),z=s.z,v=this.vel(d),df=this.diff(d),k=(d-s.d0)/(s.d1-s.d0);
    // sahne geçişi: portal çevresinde boş koşu
    const pad=16;if(s.d1-d<pad+v*.5){this.d=s.d1+pad+v*.35;this.reach=[0,1,2];this.shards(d,Math.min(this.d,d+30),this.lane,this.lane);return}
    const boss=this.isBoss(s,k);let row=null;for(let t=0;t<14&&!row;t++){row=this.make(d,v,df,z,s,k,boss);if(!row)this.stats.retry++}
    let gap=v*lerp(1.28,.86,df)*r.range(1,1.32);if(k<.18&&!z.vehicle)gap*=1.18;
    if(row){row.id=this.nid++;row.v=v;this.rows.push(row);this.stats.rows++;for(const o of row.obs){o.row=row.id;if(o.g)this.gaps.push(o.g)}const from=this.lane,to=row.safe;this.path(d,v,gap,from,to,row);this.lane=to;gap+=row.extra||0}
    this.d=d+gap}
  isBoss(s,k){return (s.z.id=='pass'||(s.z.biome&&k>.76))&&k<.97&&!this.o.noBoss}
  make(d,v,df,z,s,k,boss){const r=this.r,cells=[null,null,null],obs=[];let kinds=z.obs;let first;
    if(boss&&r.chance(.62))first=z.id=='hollow'&&r.chance(.4)?'hslam':'slam';else if(z.cre.length&&r.chance(.20+.12*df))first=r.pick(z.cre);else if(r.chance(.045)&&d>300&&!z.vehicle)first='fork';else{first=r.pick(kinds);if(this.last.includes(first))first=r.pick(kinds)}
    const K=KINDS[first];let w=r.int(K.w[0],K.w[1]);if(K.q=='B')w=df>.25||r.chance(.3)?w:K.w[0];const l0=first=='fork'?1:r.int(0,3-w);let q=K.q;if(K.alt&&r.chance(.5))q=K.alt;let len=1.2;
    if(q=='G'){len=Math.min(v*AIR*.52,K.fall?6:5.2+df*2.4);len=Math.max(4,Math.round(len/2)*2)}if(first=='fork')len=22;
    for(let l=l0;l<l0+w;l++)cells[l]={k:first,q};const D=(q=='G'||first=='fork')?Math.round(d/2)*2:d;const main={k:first,d:D,l:l0,w,q,len,t:K.t,sd:r()*1e6|0};
    if(q=='G')main.g={d0:D-len/2,d1:D+len/2,m:((1<<w)-1)<<l0};if(first=='fork'){main.g={d0:D-len/2,d1:D+len/2,m:2}}obs.push(main);
    // ikinci engel: zorlukla artar
    if(first!='fork'&&w<3&&r.chance(.25+.6*df)){const cand=kinds.filter(x=>{const q=KINDS[x];return q.w[0]==1&&q.t!='gap'&&q.t!='swing'&&q.t!='roll'});if(cand.length){const x=r.pick(cand),free=[0,1,2].filter(l=>!cells[l]);const l=r.pick(free);if(free.length>1||KINDS[x].q!='B'){cells[l]={k:x,q:KINDS[x].q};obs.push({k:x,d:d,l,w:1,q:KINDS[x].q,len:1.2,t:KINDS[x].t,sd:r()*1e6|0})}}}
    // erişilebilirlik: önceki kümeden ≤1 şerit (geniş aralıkta ≤2)
    const pass=[0,1,2].filter(l=>!cells[l]||cells[l].q!='B');const nr=pass.filter(b=>this.reach.some(a=>Math.abs(a-b)<=1));if(!nr.length)return null;
    if(q=='G'&&w==3&&this.lastQ=='G3')return null;this.lastQ=q=='G'&&w==3?'G3':q;this.reach=nr;this.last=[first,this.last[0]];
    const clear=nr.filter(l=>!cells[l]);const near=(a)=>a.slice().sort((x,y)=>Math.abs(x-this.lane)-Math.abs(y-this.lane)||x-y)[0];let safe=near(r.chance(.55)&&clear.length?clear:nr);if(Math.abs(safe-this.lane)>1)safe=near(nr);
    return{d:D,obs,cells,safe,extra:first=='fork'?len*.8:q=='G'?len*.5:0,boss:!!boss}}
  // Işık yolu: kırıklar güvenli rotayı öğretir
  path(d,v,gap,from,to,row){const r=this.r,c=row.cells[to];if(r.chance(.68)){const a=d-gap*.62;if(a>40)for(let i=0;i<4;i++){const t=i/3;this.item('shard',a+i*2.3,lerp(from,to,Math.min(1,t*1.3)),0)}if(c&&(c.q=='J'||c.q=='G')){const L=v*AIR;for(let i=0;i<5;i++){const t=i/4;this.item('shard',row.d-L*.42+L*.84*t,to,1.75*4*t*(1-t)+.25)}}else if(!c)for(let i=0;i<3;i++)this.item('shard',row.d-2+i*2.3,to,0)}
    if(row.obs[0].k=='fork'){for(let i=0;i<7;i++)this.item(i==6?'crystal':'shard',row.d-9+i*3,0,0);}
    if(d>this.pwD){this.pwD=d+r.range(260,420);this.item('pw_'+r.pick(['magnet','shield','ghost','boost','slow','double']),d+gap*.5,r.chance(.5)?to:r.int(0,2),.25)}
    if(d>this.relicD){this.relicD=d+r.range(420,760);this.item(r.pick(['relic','key','artifact','crystal']),d+gap*.55,clamp(to+r.sign(),0,2),.3)}}
  shards(a,b,l0,l1){for(let x=a;x<b;x+=2.6)this.item('shard',x,lerp(l0,l1,(x-a)/(b-a)),0)}
  item(k,d,l,h){this.items.push({id:this.nid++,k,d,u:(l-1)*1.8,h:.75+h})}
}
