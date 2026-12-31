// Parkur yönetmeni: tohumlu engel/ödül üretimi. Her satırda erişilebilir şerit kümesi izlenir;
// küme boşalıyorsa satır yeniden üretilir -> imkânsız kombinasyon oluşamaz. Three.js'ten bağımsız.
import {rng,hash3,clamp,lerp} from '../core/util.js';
// q: B=o sütunu kapatır (yana yat), J=ray üstünde (fenerle kır), S=alçak geçit (eğil)
export const KINDS={
 iceBlock:{q:'B',t:'static',w:[1,2]},steelBar:{q:'S',t:'static',w:[1,3]},iceSpikes:{q:'J',t:'static',w:[1,3]},snowGate:{q:'S',t:'static',w:[2,3]},lowIce:{q:'S',t:'static',w:[1,3]},
 swingIce:{q:'B',t:'swing',w:[1,1]},dropIcicle:{q:'B',t:'drop',w:[1,2]},collapse:{q:'B',t:'drop',w:[2,2]},rockFall:{q:'B',t:'drop',w:[1,2]},waterJet:{q:'B',t:'rise',w:[1,2]},bergRise:{q:'B',t:'rise',w:[1,1]},
 geyser:{q:'B',t:'rise',w:[1,2],big:1},rollRock:{q:'B',t:'roll',w:[1,2]},logLow:{q:'J',t:'static',w:[2,3]},rollLog:{q:'J',t:'roll',w:[3,3]},rootGate:{q:'S',t:'static',w:[1,3]},treeBlock:{q:'B',t:'static',w:[1,2]},thornRise:{q:'J',t:'rise',w:[1,3]},
 lavaJet:{q:'B',t:'rise',w:[1,2]},basaltRise:{q:'B',t:'rise',w:[1,2]},lavaBomb:{q:'B',t:'drop',w:[1,1]},laserGate:{q:'S',t:'static',w:[2,3]},slideDoor:{q:'B',t:'door',w:[2,2]},elecRise:{q:'J',t:'rise',w:[1,3]},deskBlock:{q:'B',t:'static',w:[1,2]},pipeLow:{q:'S',t:'static',w:[2,3]},
 beamLow:{q:'S',t:'static',w:[2,3]},cartBlock:{q:'B',t:'static',w:[1,2]},gearCross:{q:'B',t:'static',w:[1,1]},fenceLow:{q:'J',t:'static',w:[1,3]},ghostRise:{q:'B',t:'rise',w:[1,1]},bellSwing:{q:'B',t:'swing',w:[1,1]},
 statueFall:{q:'B',t:'drop',w:[1,2]},chainSwing:{q:'B',t:'swing',w:[1,1]},spikeRise:{q:'J',t:'rise',w:[1,3]},pewLow:{q:'J',t:'static',w:[1,3]},mastLow:{q:'S',t:'static',w:[2,3]},anchorSwing:{q:'B',t:'swing',w:[1,1]},crateBlock:{q:'B',t:'static',w:[1,2]},tentacle:{q:'B',t:'rise',w:[1,2]},gasVent:{q:'S',t:'rise',w:[2,3]},
 pillarLow:{q:'S',t:'static',w:[2,3]},wormRise:{q:'B',t:'rise',w:[1,2]},stoneBlock:{q:'B',t:'static',w:[1,2]},sandBlade:{q:'B',t:'swing',w:[1,1]},lightning:{q:'B',t:'rise',w:[1,2]},windBlade:{q:'B',t:'swing',w:[1,1]},voidWall:{q:'B',t:'static',w:[1,2]},handGrab:{q:'B',t:'rise',w:[1,2]},eyeBeam:{q:'S',t:'static',w:[2,3]},
 // yaratıklar
 wraith:{q:'S',t:'cre',w:[1,2],c:1},crawler:{q:'J',t:'cre',w:[1,1],c:1},stalker:{q:'B',t:'cre',w:[1,1],c:1},watcher:{q:'J',t:'cre',w:[3,3],c:1},mimic:{q:'B',t:'cre',w:[1,1],c:1},
 slam:{q:'B',t:'slam',w:[1,2],c:1},hslam:{q:'B',t:'slam',w:[1,1],c:1}};
export const speedAt=(d,m=1)=>(17+10*(1-Math.exp(-Math.max(0,d)/3000)))*m;
// Kalkış: her sürüş hızın yarısından azıyla başlar, ilk 1000 metrede (yaklaşık bir dakika) düzgün artarak tam hıza ulaşır
export const launch=d=>Math.sqrt(.18+.82*clamp(d/1000));
// Kor Şöleni: her 1500 metrede bir, 250 metre boyunca engel yok, yalnız toplanacak kırıklar var
export const RUSH={every:1500,len:250};
export class Director{
  // o: {start, diff, path} path verilirse hız profili, takla ve kör tepeler hesaba katılır
  constructor(seed,spanAt,o={}){this.r=rng(seed*131+7);this.spanAt=spanAt;this.o=o;this.d=o.start??110;this.reach=[1];this.rows=[];this.items=[];this.last=[];this.pwD=230;this.relicD=380;this.brD=0;this.rushD=RUSH.every;this.nid=1;this.lane=1;this.stats={rows:0,retry:0}}
  vel(d){return launch(d)*speedAt(d+(this.o.diff||0),this.o.path?this.o.path.vk(d):1)}
  diff(d){return clamp((d+(this.o.diff||0))/3800,0,1)}
  ensure(to){while(this.d<to)this.row()}
  row(){const r=this.r,s=this.spanAt(this.d),z=s.z,P=this.o.path,clear=(d,v)=>P.sees(d,v*1.35)&&P.sees(d,v*1.2)&&P.sees(d,v);let d=this.d,v=this.vel(d);if(d>this.rushD-v*.6)return this.rush(v);
    // engeli görüş hattına ve takla dışına kaydır
    if(P)for(let i=0;i<14&&(P.rolling(d-v*1.1,d+6)||!clear(d,v));i++){d+=6;v=this.vel(d)}
    if(P&&d<s.d1&&(P.rolling(d-v*1.1,d+6)||!clear(d,v))){this.d=d+6;return}
    const df=this.diff(d),k=(d-s.d0)/(s.d1-s.d0),pad=16;
    if(s.d1-d<pad+v*.5){const a=this.d;this.d=s.d1+pad+v*.35;this.reach=[0,1,2];this.shards(a,Math.min(this.d,a+30),this.lane,this.lane);return}
    const boss=this.isBoss(s,k);let row=null;for(let t=0;t<14&&!row;t++){row=this.make(d,v,df,z,s,k,boss);if(!row)this.stats.retry++}
    let gap=v*lerp(2.0,1.25,df)*r.range(1,1.4);if(k<.18)gap*=1.18;
    if(row){row.id=this.nid++;row.v=v;this.rows.push(row);this.stats.rows++;for(const o of row.obs)o.row=row.id;this.path(d,v,gap,this.lane,row.safe,row);this.lane=row.safe}
    this.d=d+gap}
  rush(v){const r=this.r,a=this.rushD,b=a+RUSH.len;let l=this.lane,x=a;while(x<b){const o=[0,1,2].filter(q=>q!=l&&Math.abs(q-l)<2),t=r.pick(o),n=r.int(5,9);for(let i=0;i<n&&x<b;i++,x+=2.6)this.item('shard',x,lerp(l,t,Math.min(1,i/3)),0);l=t}
    this.lane=l;this.reach=[0,1,2];this.rushD+=RUSH.every;this.d=Math.max(this.d,b+v*1.3)}
  isBoss(s,k){return (s.z.id=='pass'||(s.z.biome&&k>.76))&&k<.97&&!this.o.noBoss}
  make(d,v,df,z,s,k,boss){const r=this.r,cells=[null,null,null],obs=[];let first;
    if(boss&&r.chance(.62))first=z.id=='hollow'&&r.chance(.4)?'hslam':'slam';else if(z.cre.length&&r.chance(.26+.12*df))first=r.pick(z.cre);else{first=r.pick(z.obs);if(this.last.includes(first))first=r.pick(z.obs)}
    const K=KINDS[first],q=K.q;let w=r.int(K.w[0],K.w[1]);if(q=='B')w=df>.25||r.chance(.3)?w:K.w[0];else w=K.w[1];const l0=r.int(0,3-w);
    for(let l=l0;l<l0+w;l++)cells[l]={k:first,q};obs.push({k:first,d,l:q=='B'?l0:(3-w)/2,w,q,len:1.2,t:K.t,sd:r()*1e6|0});
    // ikinci engel: zorlukla artar
    if(w<3&&q=='B'&&r.chance(.15+.5*df)){const cand=z.obs.filter(x=>{const q=KINDS[x];return q.q=='B'&&q.w[0]==1&&q.t!='swing'&&q.t!='roll'}),free=[0,1,2].filter(l=>!cells[l]);if(cand.length&&free.length>1){const x=r.pick(cand),l=r.pick(free);cells[l]={k:x,q:'B'};obs.push({k:x,d,l,w:1,q:'B',len:1.2,t:KINDS[x].t,sd:r()*1e6|0})}}
    // erişilebilirlik: önceki kümeden ≤1 konum
    const pass=[0,1,2].filter(l=>!cells[l]||cells[l].q!='B');const nr=pass.filter(b=>this.reach.some(a=>Math.abs(a-b)<=1));if(!nr.length)return null;
    this.reach=nr;this.last=[first,this.last[0]];const safe=nr.slice().sort((x,y)=>Math.abs(x-this.lane)-Math.abs(y-this.lane)||x-y)[0];
    return{d,obs,cells,safe,boss:!!boss}}
  // Işık yolu: kırıklar güvenli konumu öğretir
  path(d,v,gap,from,to,row){const r=this.r;if(r.chance(.75)){const a=d-Math.min(gap*.62,v*1.1);if(a>40)for(let i=0;i<5;i++)this.item('shard',a+i*2.6,lerp(from,to,Math.min(1,i/3)),0);if(!row.cells[to])for(let i=0;i<3;i++)this.item('shard',row.d-2+i*2.6,to,0)}
    // Fren: yalnız tren iyice hızlanınca, hep güvenli konumda çıkar
    if(d>this.brD&&launch(d)*speedAt(d+(this.o.diff||0))>20.5){this.brD=d+r.range(620,900);this.item('pw_brake',d+gap*.5,to,.2)}
    else if(d>this.pwD){this.pwD=d+r.range(260,420);this.item('pw_'+r.pick(['magnet','shield','ghost','boost','slow','double']),d+gap*.5,r.chance(.5)?to:r.int(0,2),.2)}
    if(d>this.relicD){this.relicD=d+r.range(420,760);this.item(r.pick(['relic','key','artifact','crystal']),d+gap*.6,clamp(to+r.sign(),0,2),.25)}}
  shards(a,b,l0,l1){for(let x=a;x<b;x+=2.6)this.item('shard',x,lerp(l0,l1,(x-a)/(b-a)),0)}
  item(k,d,l,h){this.items.push({id:this.nid++,k,d,u:(l-1)*1.15,h:.72+h})}
}
