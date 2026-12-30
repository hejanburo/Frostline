// Karakter ve yaratık modelleri + prosedürel animasyon. Tamamı özgün, kodla yontulur.
import * as THREE from '../../vendor/three.module.js';
import {sculpt} from './sculpt.js';import {Rig} from './rig.js';import {L} from './geo.js';
import {noise3,fbm3,clamp,lerp,smooth,damp,TAU} from '../core/util.js';
const V=THREE.Vector3;
const cap=(a,b,r0,r1,m,bs,o={})=>({t:'cap',a,b,r0,r1,m,bs,k:.03,...o}),ell=(a,r,m,bs,o={})=>({t:'ell',a,r,m,bs,k:.03,...o}),bx=(a,r,m,bs,o={})=>({t:'box',a,r,m,bs,k:.01,...o});
function merge(a,b){const g=new THREE.BufferGeometry();for(const k in a.attributes){const x=a.attributes[k],y=b.attributes[k],d=new x.array.constructor(x.array.length+y.array.length);d.set(x.array);d.set(y.array,x.array.length);g.setAttribute(k,new THREE.BufferAttribute(d,x.itemSize,x.normalized))}const n=a.attributes.position.count,i=new Uint32Array(a.index.count+b.index.count);i.set(a.index.array);for(let k=0;k<b.index.count;k++)i[a.index.count+k]=b.index.array[k]+n;g.setIndex(new THREE.BufferAttribute(i,1));g.computeBoundingSphere();return g}
// ---- KAHRAMAN: Runa ----
const HD={hips:{at:[0,.96,0],to:[0,1.08,0],w:1.6},spine:{p:'hips',at:[0,1.08,0],to:[0,1.26,0],w:1.6},chest:{p:'spine',at:[0,1.26,0],to:[0,1.46,0],w:1.8},neck:{p:'chest',at:[0,1.48,0],to:[0,1.58,0]},head:{p:'neck',at:[0,1.58,0],to:[0,1.76,0],w:1.6},
  hair1:{p:'head',at:[0,1.7,.1],to:[0,1.6,.16]},hair2:{p:'hair1',at:[0,1.6,.16],to:[0,1.47,.2]},sc1:{p:'chest',at:[.07,1.47,.11],to:[.09,1.45,.32]},sc2:{p:'sc1',at:[.09,1.45,.32],to:[.1,1.43,.53]},sc3:{p:'sc2',at:[.1,1.43,.53],to:[.1,1.41,.74]}};
for(const[s,k]of[[-1,'L'],[1,'R']])Object.assign(HD,{['ua'+k]:{p:'chest',at:[s*.17,1.41,0],to:[s*.37,1.22,0]},['fa'+k]:{p:'ua'+k,at:[s*.37,1.22,0],to:[s*.54,1.05,0]},['ha'+k]:{p:'fa'+k,at:[s*.54,1.05,0],to:[s*.64,.94,0]},
  ['th'+k]:{p:'hips',at:[s*.095,.93,0],to:[s*.11,.51,-.012]},['sh'+k]:{p:'th'+k,at:[s*.11,.51,-.012],to:[s*.115,.09,.015]},['ft'+k]:{p:'sh'+k,at:[s*.115,.09,.015],to:[s*.12,.04,-.09]},['to'+k]:{p:'ft'+k,at:[s*.12,.04,-.09],to:[s*.12,.04,-.17]},
  ['tf'+k]:{p:'hips',at:[s*.09,.96,-.05],to:[s*.11,.74,-.09]},['tb'+k]:{p:'hips',at:[s*.09,.96,.05],to:[s*.11,.74,.09]}});
export function heroGeo(res=.0125){
  const pk={l:L.CLOTH,c:[1.55,.60,.20]},pk2={l:L.CLOTH,c:[.95,.33,.12]},tr={l:L.CLOTH,c:[.30,.34,.42]},bt={l:L.CLOTH,c:[.22,.18,.16]},gl={l:L.CLOTH,c:[.2,.22,.26]},fur={l:L.SNOW,c:[1.25,1.1,.92]},sk={l:L.SNOW,c:[1.15,.70,.52]},hr={l:L.BARK,c:[.62,.34,.2]},st={l:L.CLOTH,c:[.18,.2,.24]},red={l:L.CLOTH,c:[.25,1.05,1.2]},met={l:L.METAL,c:[1.4,1.5,1.7]};
  const T=['hips','spine','chest'],P=[
   ell([0,1.29,.005],[.195,.2,.135],pk,['spine','chest'],{k:.05}),ell([0,1.09,.0],[.165,.17,.125],pk,T,{k:.06}),cap([-.14,1.41,.005],[.14,1.41,.005],.08,.08,pk,['chest'],{k:.05}),
   ell([0,1.485,.0],[.098,.05,.095],fur,['chest','neck'],{k:.02}),ell([0,1.455,.095],[.15,.075,.075],pk,['chest'],{k:.03}),ell([0,1.50,.12],[.125,.035,.055],fur,['chest'],{k:.012}),
   ell([0,1.04,0],[.172,.022,.133],bt,['hips','spine'],{k:.006,pri:.01}),bx([0,1.04,-.134],[.03,.026,.016],met,['hips','spine'],{pri:.02}),
   cap([0,1.47,0],[0,1.58,-.005],.05,.048,sk,['neck','head'],{k:.02}),ell([0,1.668,.0],[.076,.105,.09],sk,['head'],{k:.02}),ell([0,1.602,-.034],[.052,.046,.05],sk,['head'],{k:.035}),
   ell([0,1.645,-.05],[.058,.04,.035],sk,['head'],{k:.03}),cap([0,1.668,-.088],[0,1.64,-.102],.008,.013,sk,['head'],{k:.014}),
   ell([-.03,1.667,-.086],[.019,.012,.014],sk,['head'],{cut:1,k:.012}),ell([.03,1.667,-.086],[.019,.012,.014],sk,['head'],{cut:1,k:.012}),
   ell([-.03,1.666,-.077],[.0135,.0115,.0115],{l:L.SNOW,c:(x,y,z)=>{const d=Math.hypot(x+.03,y-1.666);return d<.0065?[.1,.45,.55]:[1.25,1.25,1.3]}},['head'],{k:0,pri:.004}),ell([.03,1.666,-.077],[.0135,.0115,.0115],{l:L.SNOW,c:(x,y,z)=>{const d=Math.hypot(x-.03,y-1.666);return d<.0065?[.1,.45,.55]:[1.25,1.25,1.3]}},['head'],{k:0,pri:.004}),
   cap([-.045,1.685,-.082],[-.016,1.689,-.092],.005,.006,hr,['head'],{k:.004,pri:.003}),cap([.045,1.685,-.082],[.016,1.689,-.092],.005,.006,hr,['head'],{k:.004,pri:.003}),
   cap([-.016,1.611,-.0815],[.016,1.611,-.0815],.0055,.0055,{l:L.SNOW,c:[1.0,.5,.42]},['head'],{k:.006,pri:.001}),
   ell([-.077,1.655,.005],[.012,.027,.018],sk,['head'],{k:.01}),ell([.077,1.655,.005],[.012,.027,.018],sk,['head'],{k:.01}),
   ell([0,1.7,.024],[.086,.092,.09],hr,['head'],{k:.012}),cap([-.06,1.72,-.045],[-.078,1.64,-.03],.022,.012,hr,['head'],{k:.015}),cap([.06,1.72,-.045],[.078,1.64,-.03],.022,.012,hr,['head'],{k:.015}),
   ell([0,1.742,-.0],[.0885,.014,.1],st,['head'],{k:.004,pri:.008}),cap([-.036,1.745,-.088],[.036,1.745,-.088],.021,.021,{l:L.ICE,c:[.5,1.2,1.4],e:.05},['head'],{k:.004,pri:.01}),
   ell([0,1.705,.105],[.03,.03,.03],bt,['head','hair1'],{k:.01}),cap([0,1.7,.11],[0,1.6,.165],.036,.034,hr,['head','hair1','hair2'],{k:.015}),cap([0,1.6,.165],[0,1.46,.2],.034,.01,hr,['hair1','hair2'],{k:.02}),
   bx([0,1.235,.175],[.122,.15,.055],st,['spine','chest'],{rd:.035,k:.012,pri:.004}),bx([0,1.14,.23],[.09,.05,.02],bt,['spine','chest'],{rd:.018,k:.008}),cap([0,1.2,.245],[0,1.33,.245],.026,.026,{l:L.ICE,c:[.3,1.5,1.35],e:.30,ice:.6},['chest'],{k:.003,pri:.012}),
   cap([-.17,1.075,.17],[.17,1.075,.17],.035,.035,{l:L.CLOTH,c:[.55,.5,.4]},['spine'],{k:.006}),
   cap([.05,1.47,.10],[.09,1.452,.32],.042,.04,red,['chest','sc1','sc2'],{k:.015,sq:[1,2.6,1],r0:.045,r1:.042}),cap([.09,1.452,.32],[.1,1.43,.53],.04,.04,red,['sc1','sc2','sc3'],{sq:[1,2.6,1],k:.01}),cap([.1,1.43,.53],[.1,1.41,.74],.04,.05,red,['sc2','sc3'],{sq:[1,2.6,1],k:.01}),
   ell([0,1.475,.0],[.108,.032,.104],red,['chest','neck'],{k:.006,pri:.012})];
  for(const[s,k]of[[-1,'L'],[1,'R']]){const A=['chest','ua'+k,'fa'+k],F=['ua'+k,'fa'+k,'ha'+k];P.push(
   cap([s*.165,1.405,0],[s*.37,1.22,0],.07,.056,pk,A,{k:.04}),cap([s*.37,1.22,0],[s*.525,1.065,0],.057,.047,pk,F,{k:.02}),cap([s*.5,1.09,0],[s*.528,1.062,0],.052,.054,fur,['fa'+k,'ha'+k],{k:.008,pri:.004}),
   cap([s*.55,1.04,0],[s*.595,.99,0],.036,.039,gl,['fa'+k,'ha'+k],{k:.015}),cap([s*.595,.99,-.014],[s*.645,.925,-.022],.026,.018,gl,['ha'+k],{k:.018}),cap([s*.595,.99,.014],[s*.645,.925,.012],.026,.018,gl,['ha'+k],{k:.018}),cap([s*.575,1.01,-.03],[s*.59,.965,-.055],.016,.013,gl,['ha'+k],{k:.012}),
   cap([s*.095,.92,0],[s*.11,.51,-.012],.09,.063,tr,['hips','th'+k,'sh'+k],{k:.012}),cap([s*.11,.51,-.012],[s*.115,.16,.015],.063,.048,tr,['th'+k,'sh'+k],{k:.02}),ell([s*.11,.515,-.05],[.045,.06,.03],bt,['th'+k,'sh'+k],{k:.008,pri:.003}),
   cap([s*.115,.31,.008],[s*.115,.1,.018],.064,.056,bt,['sh'+k,'ft'+k],{k:.012}),ell([s*.115,.325,.007],[.071,.026,.071],fur,['sh'+k],{k:.008,pri:.004}),
   cap([s*.115,.052,.045],[s*.12,.046,-.1],.054,.05,bt,['ft'+k,'to'+k],{k:.03}),cap([s*.12,.042,-.1],[s*.12,.036,-.15],.048,.04,bt,['ft'+k,'to'+k],{k:.02}),cap([s*.117,.014,.055],[s*.12,.012,-.155],.05,.045,{l:L.RUST,c:[.2,.2,.22]},['ft'+k,'to'+k],{k:.004,pri:.004,sq:[1,2.2,1]}),
   cap([s*.07,1.0,0],[s*.09,.9,0],.105,.11,pk,['hips','tf'+k,'tb'+k],{k:.04}),bx([s*.088,.86,-.062],[.098,.135,.066],pk,['hips','tf'+k],{rd:.045,k:.05}),bx([s*.088,.86,.058],[.098,.135,.066],pk,['hips','tb'+k],{rd:.045,k:.05}),bx([s*.09,.738,-.064],[.104,.02,.072],pk2,['tf'+k],{rd:.016,k:.01,pri:.004}),bx([s*.09,.738,.06],[.104,.02,.072],pk2,['tb'+k],{rd:.016,k:.01,pri:.004}),
   cap([s*.085,1.46,.08],[s*.105,1.45,-.07],.016,.016,st,['chest'],{k:.004,pri:.012}),cap([s*.105,1.45,-.07],[s*.1,1.17,-.128],.016,.016,st,['chest','spine'],{k:.004,pri:.012}),bx([s*.125,.97,-.115],[.04,.05,.022],pk2,['hips','tf'+k],{rd:.015,k:.01}))}
  P.push(bx([0,-.05,0],[.4,.05,.4],bt,[],{cut:1,k:.004}));
  const R=new Rig(HD);const isH=p=>p.bs.length&&p.bs.every(b=>['head','neck','hair1','hair2'].includes(b));const o={fold:(x,y,z,p)=>p.m===pk||p.m===pk2?(noise3(x*13,y*26,z*13,3)-.5)*.013+(noise3(x*30,y*55,z*30,5)-.5)*.004:p.m===tr?(noise3(x*20,y*34,z*20,7)-.5)*.009:p.m===fur?(noise3(x*90,y*90,z*90,9)-.5)*.016:p.m===hr?(noise3(x*70,y*12,z*70,2)-.5)*.007:0};return{geo:merge(sculpt(P.filter(p=>!isH(p)),res,R.seg,R.names,o),sculpt(P.filter(isH),res*.5,R.seg,R.names,o)),def:HD}}
// ---- THE HOLLOW ---- (4.6 m; hero ile aynı kemik adları -> ortak animasyon)
const OD={hips:{at:[0,2.3,0],to:[0,2.6,0],w:1.5},spine:{p:'hips',at:[0,2.6,0],to:[0,3.1,-.05],w:1.4},chest:{p:'spine',at:[0,3.1,-.05],to:[0,3.7,-.05],w:1.8},neck:{p:'chest',at:[0,3.72,-.08],to:[0,4.05,-.2]},head:{p:'neck',at:[0,4.05,-.2],to:[0,4.5,-.3],w:1.6},jaw:{p:'head',at:[0,4.1,-.2],to:[0,3.9,-.42],w:.7}};
for(const[s,k]of[[-1,'L'],[1,'R']])Object.assign(OD,{['ua'+k]:{p:'chest',at:[s*.42,3.6,-.05],to:[s*1.1,2.75,-.02]},['fa'+k]:{p:'ua'+k,at:[s*1.1,2.75,-.02],to:[s*1.75,1.9,0]},['ha'+k]:{p:'fa'+k,at:[s*1.75,1.9,0],to:[s*2.15,1.35,0]},['th'+k]:{p:'hips',at:[s*.24,2.25,0],to:[s*.32,1.2,-.05]},['sh'+k]:{p:'th'+k,at:[s*.32,1.2,-.05],to:[s*.34,.14,.05]},['ft'+k]:{p:'sh'+k,at:[s*.34,.14,.05],to:[s*.36,.06,-.3]},['to'+k]:{p:'ft'+k,at:[s*.36,.06,-.3],to:[s*.36,.05,-.5]}});
export function hollowGeo(res=.034){
  const crack=(base,g)=>(x,y,z)=>{const n=Math.abs(noise3(x*2.3,y*1.7,z*2.3,11)-.5),n2=Math.abs(noise3(x*6,y*5,z*6,4)-.5),k=smooth(.032,.0,n)*smooth(.3,.6,noise3(x*.9,y*.9,z*.9,8)+.12)+smooth(.02,0,n2)*.25;return[base[0]+g[0]*k,base[1]+g[1]*k,base[2]+g[2]*k,clamp(k)*.85]};
  const m={l:L.SKIN,c:crack([.20,.235,.27],[.1,1.4,1.25]),ice:.12},pl={l:L.ICE,c:[.42,.72,.85],ice:.7},dk={l:L.SKIN,c:[.02,.022,.03]},ey={l:L.SNOW,c:[.5,1.9,1.7],e:1},bn={l:L.STONE,c:[.9,1,1.05]};
  const T=['hips','spine','chest'],P=[ell([0,2.35,0],[.3,.24,.2],m,['hips'],{k:.12}),cap([0,2.4,0],[0,3.05,.03],.13,.15,m,T,{k:.12}),ell([0,3.38,-.03],[.4,.46,.27],m,['chest','spine'],{k:.16}),cap([-.38,3.62,-.03],[.38,3.62,-.03],.15,.15,m,['chest'],{k:.12}),
   ell([0,3.0,-.22],[.22,.24,.14],dk,T,{cut:1,k:.08}),ell([0,3.3,-.3],[.1,.2,.09],ey,['chest'],{k:.02,pri:.02}),
   cap([0,3.66,-.06],[0,4.08,-.2],.12,.1,m,['chest','neck','head'],{k:.1}),ell([0,4.32,-.22],[.19,.32,.22],bn,['head'],{k:.06}),ell([0,4.0,-.36],[.13,.13,.12],bn,['head','jaw'],{k:.05}),
   ell([0,4.22,-.42],[.1,.16,.12],dk,['head'],{cut:1,k:.03}),ell([-.085,4.36,-.4],[.062,.075,.09],dk,['head'],{cut:1,k:.02}),ell([.085,4.36,-.4],[.062,.075,.09],dk,['head'],{cut:1,k:.02}),ell([-.085,4.35,-.36],[.026,.026,.026],ey,['head'],{k:0,pri:.05}),ell([.085,4.35,-.36],[.026,.026,.026],ey,['head'],{k:0,pri:.05}),ell([0,4.2,-.34],[.09,.15,.05],dk,['head'],{k:0,pri:.03})];
  for(let i=0;i<6;i++){const y=2.86+i*.13,w=.2+.2*Math.sin((i+1)/6*2.2);for(const s of[-1,1])P.push(cap([s*w,y+.04,.02],[s*w*.35,y-.05,-.27],.038,.026,bn,['chest','spine'],{k:.03}))}
  for(let i=0;i<7;i++){const y=2.5+i*.2;P.push(cap([0,y,.12],[0,y+.12,.34+.12*Math.sin(i*.9)],.06,.01,pl,i<3?['hips','spine']:['chest','spine'],{k:.03}))}
  for(let i=0;i<5;i++)for(const s of[-1,1]){const a=i*.34;P.push(cap([s*.1,4.55-i*.03,-.16+i*.06],[s*(.24+a*.42),4.98+.42*Math.sin(i*1.7+1)-i*.06,-.05+i*.13],.045,.006,pl,['head'],{k:.03}))}
  for(const[s,k]of[[-1,'L'],[1,'R']]){const A=['chest','ua'+k,'fa'+k],h=['fa'+k,'ha'+k];P.push(cap([s*.42,3.6,-.05],[s*1.1,2.75,-.02],.13,.085,m,A,{k:.1}),cap([s*1.1,2.75,-.02],[s*1.75,1.9,0],.095,.06,m,['ua'+k,'fa'+k,'ha'+k],{k:.05}),cap([s*.5,3.72,.02],[s*.72,4.05,.16],.1,.01,pl,A,{k:.04}),cap([s*1.08,2.8,.05],[s*1.2,2.95,.38],.07,.008,pl,A,{k:.04}),ell([s*1.8,1.83,0],[.1,.12,.09],m,h,{k:.05}));
   for(let i=0;i<4;i++){const z=(i-1.5)*.085,q=.5+.12*Math.sin(i*1.5+.6);P.push(cap([s*1.83,1.79,z*.7],[s*(1.83+q*.55),1.79-q*.78,z*1.7],.036,.028,m,['ha'+k],{k:.02}),cap([s*(1.83+q*.55),1.79-q*.78,z*1.7],[s*(1.83+q*.75),1.79-q*1.2,z*2-.05],.028,.004,bn,['ha'+k],{k:.01}))}
   P.push(cap([s*.24,2.25,0],[s*.32,1.2,-.05],.17,.09,m,['hips','th'+k,'sh'+k],{k:.08}),cap([s*.32,1.2,-.05],[s*.34,.16,.05],.1,.055,m,['th'+k,'sh'+k,'ft'+k],{k:.05}),cap([s*.32,1.22,-.1],[s*.34,1.42,-.34],.07,.008,pl,['th'+k,'sh'+k],{k:.03}),cap([s*.34,.1,.08],[s*.36,.06,-.34],.075,.055,m,['ft'+k,'to'+k],{k:.05}));for(const q of[-1,0,1])P.push(cap([s*.36+q*.05,.05,-.32],[s*.36+q*.12,.03,-.58],.04,.006,bn,['to'+k,'ft'+k],{k:.02}))}
  const R=new Rig(OD);return{geo:sculpt(P,res,R.seg,R.names,{fold:(x,y,z,p)=>p.m===m?(fbm3(x*5,y*7,z*5,3,2)-.45)*.05:p.m===pl?(noise3(x*9,y*9,z*9,2)-.5)*.03:0}),def:OD}}
// ---- BUZ SÜRÜNGENİ (6 bacak) ----
const CD={body:{at:[0,.75,.3],to:[0,.75,-.5],w:2},abd:{p:'body',at:[0,.8,.35],to:[0,1,1.1],w:2},head:{p:'body',at:[0,.72,-.5],to:[0,.62,-.95],w:1.2}};
for(const[s,k]of[[-1,'L'],[1,'R']])for(let i=0;i<3;i++){const z=-.35+i*.35,f=(i-1)*.55;CD['u'+k+i]={p:'body',at:[s*.25,.72,z],to:[s*.85,1.25,z+f*.6]};CD['l'+k+i]={p:'u'+k+i,at:[s*.85,1.25,z+f*.6],to:[s*1.35,0,z+f]}}
export function crawlerGeo(res=.034){const m={l:L.ICE,c:(x,y,z)=>{const k=smooth(.04,0,Math.abs(noise3(x*4,y*4,z*4,3)-.5));return[.32+.1*k,.52+k*.9,.62+k*.9,k*.4]},ice:.5},d={l:L.SKIN,c:[.12,.15,.19]},e={l:L.SNOW,c:[1.8,.35,.15],e:.9},b={l:L.STONE,c:[1,1.05,1.1]};
  const P=[ell([0,.75,-.05],[.33,.24,.5],d,['body'],{k:.1}),ell([0,.98,.75],[.38,.36,.55],m,['abd','body'],{k:.12}),ell([0,.7,-.72],[.23,.18,.28],d,['head','body'],{k:.08})];
  for(let i=0;i<8;i++)P.push(cap([(i%3-1)*.16,1.2,.35+i*.12],[(i%3-1)*.3,1.5+.25*Math.sin(i*2),.5+i*.13],.08,.006,m,['abd'],{k:.04}));for(let i=0;i<6;i++)P.push(ell([(i%2?1:-1)*(.06+.04*(i>>1)),.78-.045*(i>>1),-.93+.04*(i>>1)],[.028,.028,.028],e,['head'],{k:0,pri:.03}));
  for(const s of[-1,1]){P.push(cap([s*.1,.6,-.9],[s*.05,.42,-1.18],.05,.006,b,['head'],{k:.02}));const k=s<0?'L':'R';for(let i=0;i<3;i++){const u=CD['u'+k+i],l=CD['l'+k+i];P.push(cap(u.at,u.to,.085,.06,d,['body','u'+k+i,'l'+k+i],{k:.05}),cap(l.at,l.to,.062,.008,m,['u'+k+i,'l'+k+i],{k:.03}),cap(l.at,[l.at[0]+s*.04,l.at[1]+.28,l.at[2]+.05],.05,.006,m,['u'+k+i],{k:.03}))}}
  const R=new Rig(CD);return{geo:sculpt(P,res,R.seg,R.names,{fold:(x,y,z)=>(noise3(x*8,y*8,z*8,6)-.5)*.035}),def:CD}}
// ---- DONMUŞ HAYALET ----
const WD={hips:{at:[0,1.6,0],to:[0,2,0],w:1.4},chest:{p:'hips',at:[0,2,0],to:[0,2.5,0],w:1.6},head:{p:'chest',at:[0,2.55,-.05],to:[0,2.95,-.1],w:1.3},t1:{p:'hips',at:[0,1.6,0],to:[0,1.05,.15],w:1.4},t2:{p:'t1',at:[0,1.05,.15],to:[0,.5,.45],w:1.4},t3:{p:'t2',at:[0,.5,.45],to:[0,.1,.95],w:1.3},uaL:{p:'chest',at:[-.24,2.4,0],to:[-.62,1.95,-.2]},faL:{p:'uaL',at:[-.62,1.95,-.2],to:[-.75,1.6,-.7]},uaR:{p:'chest',at:[.24,2.4,0],to:[.62,1.95,-.2]},faR:{p:'uaR',at:[.62,1.95,-.2],to:[.75,1.6,-.7]}};
export function wraithGeo(res=.03){const c={l:L.CLOTH,c:(x,y,z)=>{const k=clamp(1.2-y*.55);return[.62-.34*k,.78-.36*k,.92-.36*k,.03*k]},ice:.12},b={l:L.STONE,c:[1.1,1.2,1.3]},d={l:L.SKIN,c:[.02,.03,.04]},e={l:L.SNOW,c:[.6,1.8,2],e:1};
  const P=[ell([0,2.3,0],[.26,.34,.17],c,['chest','hips'],{k:.1}),cap([0,2.05,0],[0,1.1,.13],.2,.3,c,['hips','chest','t1','t2'],{k:.1}),cap([0,1.1,.13],[0,.5,.45],.29,.2,c,['t1','t2','t3'],{k:.1}),cap([0,.5,.45],[0,.1,1.0],.2,.02,c,['t2','t3'],{k:.06}),ell([0,2.78,.02],[.2,.26,.22],c,['head','chest'],{k:.08}),ell([0,2.74,-.14],[.13,.19,.13],d,['head'],{cut:1,k:.03}),ell([0,2.75,-.07],[.11,.16,.09],d,['head'],{k:.01,pri:.04}),ell([-.045,2.79,-.15],[.03,.036,.04],d,['head'],{cut:1,k:.01}),ell([.045,2.79,-.15],[.03,.036,.04],d,['head'],{cut:1,k:.01}),ell([-.045,2.79,-.125],[.016,.016,.016],e,['head'],{k:0,pri:.03}),ell([.045,2.79,-.125],[.016,.016,.016],e,['head'],{k:0,pri:.03}),ell([0,2.66,-.15],[.035,.05,.03],d,['head'],{cut:1,k:.01})];
  for(let i=0;i<7;i++){const a=i/7*TAU;P.push(cap([Math.cos(a)*.22,1.0,.15+Math.sin(a)*.2],[Math.cos(a)*.36,.35+.25*Math.sin(i*2.4),.5+Math.sin(a)*.25],.07,.008,c,['t1','t2','t3'],{k:.05}))}
  for(const[s,k]of[[-1,'L'],[1,'R']]){P.push(cap([s*.24,2.4,0],[s*.62,1.95,-.2],.1,.075,c,['chest','ua'+k,'fa'+k],{k:.06}),cap([s*.62,1.95,-.2],[s*.75,1.6,-.7],.1,.045,c,['ua'+k,'fa'+k],{k:.04}),cap([s*.62,1.9,-.25],[s*.68,1.35,-.35],.08,.01,c,['fa'+k],{k:.05}));for(let i=0;i<4;i++)P.push(cap([s*.75,1.6,-.7],[s*(.66+i*.07),1.45-.03*i,-1.02],.024,.005,b,['fa'+k],{k:.01}))}
  const R=new Rig(WD);return{geo:sculpt(P,res,R.seg,R.names,{fold:(x,y,z,p)=>p.m===c?(noise3(x*7,y*2,z*7,3)-.5)*.07:0}),def:WD}}
// ---- KADİM CANAVAR (solucan/yılan) ---- boyun zinciri + çene
const BD={};{const n=9;for(let i=0;i<n;i++)BD['b'+i]={p:i?'b'+(i-1):undefined,at:[0,i*1.7,0],to:[0,i*1.7+1.7,0],w:1.5};BD.head={p:'b8',at:[0,15.3,0],to:[0,16.6,-1.6],w:1.6};BD.jaw={p:'b8',at:[0,15.2,-.3],to:[0,14.7,-2.6],w:1}}
export function beastGeo(res=.13){const m={l:L.SKIN,c:(x,y,z)=>{const k=smooth(.04,0,Math.abs(noise3(x*.8,y*.6,z*.8,5)-.5));return[.26,.28+k*.9,.32+k*.85,k*.55]}},pl={l:L.CLIFF,c:[.6,.66,.75]},d={l:L.SKIN,c:[.5,.08,.08],e:.05},b={l:L.STONE,c:[1.3,1.25,1.1]},e={l:L.SNOW,c:[1.9,.9,.2],e:1};
  const P=[];for(let i=0;i<9;i++){const B=['b'+i];if(i)B.push('b'+(i-1));if(i<8)B.push('b'+(i+1));P.push(cap([0,i*1.7,0],[0,i*1.7+1.7,0],1.5-.06*i,1.44-.06*i,m,B,{k:.4}));for(let j=0;j<3;j++){const a=1.57+(j-1)*.75;P.push(cap([Math.cos(a)*1.1,i*1.7+.7,Math.sin(a)*1.1],[Math.cos(a)*2.3,i*1.7-.1,Math.sin(a)*2.4],.42,.03,pl,B,{k:.2}))}}
  P.push(ell([0,15.9,-1],[1.35,1.15,1.9],m,['head','b8'],{k:.6}),cap([0,16.3,-1],[0,15.9,-3.1],.85,.5,m,['head'],{k:.4}),cap([0,15,-.6],[0,14.6,-2.8],.75,.45,m,['jaw','b8'],{k:.25}),ell([0,15.35,-2.3],[.75,.33,1.5],d,['head'],{cut:1,k:.15}));
  for(const s of[-1,1]){P.push(ell([s*.95,16.4,-1.9],[.2,.17,.24],e,['head'],{k:.02,pri:.1}),cap([s*.8,16.7,-.6],[s*1.7,18.4,.9],.42,.03,b,['head'],{k:.2}),cap([s*1.2,16.1,-.2],[s*2.6,16.6,1.2],.34,.03,b,['head'],{k:.2}));for(let i=0;i<6;i++){P.push(cap([s*.52,15.65,-1.6-i*.27],[s*.5,15.05-.12*(i%2),-1.7-i*.28],.12,.015,b,['head'],{k:.04}),cap([s*.45,14.95,-1.3-i*.26],[s*.45,15.4+.1*(i%2),-1.4-i*.26],.1,.012,b,['jaw'],{k:.04}))}}
  const R=new Rig(BD);return{geo:sculpt(P,res,R.seg,R.names,{fold:(x,y,z,p)=>p.m===m?(fbm3(x*1.6,y*3,z*1.6,3,2)-.45)*.3:0}),def:BD}}

// ================= Animasyon =================
// Poz: tüm alanlar sayısal -> doğrudan harmanlanabilir (kesintisiz geçiş)
const P0=()=>({hy:0,hz:0,tx:0,ty:0,tz:0,sx:0,sy:0,cx:0,cy:0,nx:0,ny:0,fl:[0,0,0,0],fr:[0,0,0,0],al:[0,0,0],ar:[0,0,0]});
// f?=[z,y,pitch,x] ayak (dinlenme konumuna göre, bacak boyu birimi), a?=[omuz salınım, dirsek, açılma]
const mix=(o,a,b,t)=>{for(const k in o){if(typeof o[k]=='number')o[k]=lerp(a[k],b[k],t);else for(let i=0;i<o[k].length;i++)o[k][i]=lerp(a[k][i],b[k][i],t)}return o};
export const POSES={
  idle(p,t){const b=Math.sin(t*1.6);p.hy=-.012+b*.004;p.cx=.02+b*.015;p.sx=.02;p.ny=Math.sin(t*.45)*.35;p.nx=.03*Math.sin(t*.7);p.fl=[-.05,0,0,.02];p.fr=[.07,0,0,.02];p.al=[.08+b*.02,.28,.14];p.ar=[-.05-b*.02,.32,.14];p.tz=.02},
  run(p,ph,s){const c=(u,o)=>{u=((u%1)+1)%1;let z,y,q;if(u<.36){const k=u/.36;z=lerp(-.42,.48,k);y=k>.7?(k-.7)*.16:0;q=lerp(.22,-.55,smooth(.1,1,k))}else{const k=(u-.36)/.64;const e=k*k*(3-2*k);z=lerp(.48,-.42,e)+Math.sin(k*Math.PI)*.06;y=Math.sin(Math.pow(k,.75)*Math.PI)*.50+.02*(1-k);q=lerp(-1.25,.22,smooth(.15,.95,k))}o[0]=z*s;o[1]=y*lerp(.75,1.05,s-.4);o[2]=q;o[3]=-.045};
    c(ph,p.fl);c(ph+.5,p.fr);const w=ph*TAU;p.hy=-.075+.035*Math.cos(2*w-1.9);p.tx=-.10;p.ty=Math.sin(w)*.2;p.tz=Math.sin(w+.5)*.05;p.sx=-.12;p.sy=-Math.sin(w)*.2;p.cx=-.07;p.cy=-Math.sin(w)*.24;p.nx=.2;p.ny=Math.sin(w)*.2;
    const a=Math.sin(w-.25)*.95*s;p.al=[a,1.45+.25*Math.sin(w),.2];p.ar=[-a,1.45-.25*Math.sin(w),.2]},
  jump(p,k){const u=Math.sin(clamp(k)*Math.PI);p.hy=.02;p.tx=-.16+.1*k;p.sx=-.15*u;p.cx=-.12;p.nx=.2;p.fl=[-.42-.1*u,.42+.12*u,.2,-.03];p.fr=[.36,.34+.22*u,-.9,-.03];p.al=[.9,1.0,.75];p.ar=[-1.25,.8,.6];p.sy=.15},
  fall(p,t){p.tx=-.25;p.sx=-.25;p.cx=-.1;p.nx=.35;p.fl=[-.15+.25*Math.sin(t*11),.35,-.4,0];p.fr=[.05-.25*Math.sin(t*11),.3,-.4,0];p.al=[-2.3+.5*Math.sin(t*13),.5,.8];p.ar=[-2.3-.5*Math.cos(t*12),.5,.8]},
  slide(p,t){p.hy=-.80;p.hz=.12;p.tx=.98;p.sx=-.12;p.cx=-.28;p.nx=-.42;p.ty=.12;p.fl=[-.86,.0,.62,0];p.fr=[-.42,.02,.25,.03];p.al=[.95,.45,.75];p.ar=[.35,1.0,.6];p.cy=-.12},
  stumble(p,t){const w=Math.sin(t*15);p.hy=-.15;p.tx=-.5;p.sx=-.35;p.cx=-.25;p.nx=.5;p.ty=w*.25;p.fl=[-.4+w*.4,.18+.15*w,-.2,0];p.fr=[-.1-w*.4,.18-.15*w,-.4,0];p.al=[-1.5+w*.5,.6,.55];p.ar=[-1.3-w*.6,.5,.65]},
  sled(p,t){p.hy=-.42;p.hz=.18;p.tx=-.38;p.sx=-.28;p.cx=-.1;p.nx=.6;p.fl=[-.3,.02,.05,.05];p.fr=[.12,.02,-.25,.05];p.al=[-1.15,.55,.12];p.ar=[-1.15,.55,.12]},
  caught(p,t){p.hy=-.1;p.tx=.25;p.sx=.35;p.cx=.4;p.nx=-.5;p.fl=[-.15,.25+.1*Math.sin(t*14),-.5,0];p.fr=[.1,.2-.1*Math.sin(t*14),-.5,0];p.al=[-.6+Math.sin(t*17)*.4,1,1.2];p.ar=[-.6-Math.sin(t*16)*.4,1,1.2]},
  lope(p,ph){// The Hollow: dört ayak üstünde tırmalayan koşu
    const w=ph*TAU,c=(u,o,z0)=>{u=((u%1)+1)%1;const st=u<.42;const k=st?u/.42:(u-.42)/.58;o[0]=st?lerp(-.6,.42,k):lerp(.42,-.6,k*k*(3-2*k));o[1]=st?0:Math.sin(k*Math.PI)*.34;o[2]=st?0:-.6;o[3]=.1};c(ph,p.fl);c(ph+.46,p.fr);p.hy=-.24+.05*Math.sin(w*2);p.tx=-.62+.12*Math.sin(w*2+1);p.sx=-.35-.12*Math.sin(w*2);p.cx=-.2;p.nx=1.0;p.cy=Math.sin(w)*.3;p.ny=-Math.sin(w)*.25;p.al=[-1.0+Math.sin(w+2.4)*.85,.55+.4*Math.cos(w),.25];p.ar=[-1.0-Math.sin(w+2.4)*.85,.55-.4*Math.cos(w),.25]},
  loom(p,t){const b=Math.sin(t*.9);p.hy=-.04+b*.012;p.tx=-.08;p.sx=-.18+b*.03;p.cx=-.22;p.nx=.35;p.ny=Math.sin(t*.5)*.3+(Math.sin(t*2.7)>.96?.4:0);p.tz=.05*b;p.al=[-.1+b*.06,.3,.03];p.ar=[.05-b*.06,.4,.05];p.fl=[-.08,0,0,0];p.fr=[.12,0,0,0]},
  strike(p,k){const r=smooth(0,.55,k),h=smooth(.55,.72,k);p.hy=-.12-.2*h;p.tx=-.15-.5*h;p.sx=.2*r-.6*h;p.cx=.2*r-.4*h;p.nx=.4;p.al=[-.6-.6*h,.5,.4];p.ar=[lerp(-.4,-2.8,r)+1.9*h,.4+.3*r-.5*h,.3];p.cy=-.3*r+.5*h;p.fl=[-.35,0,0,0];p.fr=[.35,0,-.3,0]}
};
const tmp=new V,tm2=new V,ex=new V(1,0,0);
export class Biped{
  constructor(kind,mat){const G=kind.def;this.r=new Rig(G);this.mesh=this.r.mesh(kind.geo,mat);this.cur=P0();this.a=P0();this.b=P0();this.w=1;this.name='';this.t=0;const r=this.r;
    this.H=G.hips.at[1];this.leg=r.len.thL+r.len.shL;this.ank=G.ftL.at[1];this.hipOff=G.hips.at[1]-G.thL.at[1];this.footX=Math.abs(G.ftL.at[0]);
    this.sp={};for(const c of['hair1','hair2','sc1','sc2','sc3'])if(G[c])this.sp[c]={x:0,vx:0,y:0,vy:0};this.look=0;this.wind=0;this.jaw=0}
  play(name,blend=.16){if(name===this.name)return;Object.assign(this.a,structuredClone(this.cur));this.name=name;this.w=0;this.bt=blend;this.t=0}
  update(dt,arg,arg2){this.t+=dt;this.w=Math.min(1,this.w+dt/(this.bt||.001));const b=this.b;Object.assign(b,P0());POSES[this.name](b,arg===undefined?this.t:arg,arg2);const e=this.w*this.w*(3-2*this.w);mix(this.cur,this.a,b,e);this.solve(dt)}
  solve(dt){const r=this.r,p=this.cur,Lg=this.leg;r.P.hips.set(0,this.H+p.hy*Lg*1.0,p.hz*Lg);r.W.hips.setFromEuler(new THREE.Euler(p.tx,p.ty,p.tz,'YXZ'));
    r.rot('spine',p.sx,p.sy,0);r.rot('chest',p.cx,p.cy+this.look*.45,0);r.rot('neck',p.nx*.45,p.ny*.4+this.look*.5,0);r.rot('head',p.nx*.55,p.ny*.6+this.look*.9,0);if(r.def.jaw)r.rot('jaw',-this.jaw*.7,0,0);
    for(const[k,s,f,a]of[['L',-1,p.fl,p.al],['R',1,p.fr,p.ar]]){
      const fx=s*(this.footX+f[3]*Lg),pit=f[2];// ayak bileği: topuk/burun yere batmayacak şekilde pitch'e göre yükselir
      const lift=Math.max(0,Math.sin(Math.max(0,-pit))*r.len['ft'+k]*1.35)+Math.max(0,Math.sin(Math.max(0,pit))*r.len['ft'+k]*.45);
      const T=new V(fx,this.ank+lift+f[1]*Lg,r.def['ft'+k].at[2]+f[0]*Lg);const pole=tmp.set(s*.12,.15,-1).applyQuaternion(r.W.hips);if(pole.z>-.2)pole.z=-.6;r.ik('th'+k,'sh'+k,T,pole);
      r.place('ft'+k);const d=r.def['ft'+k];const base=r.dir['ft'+k];r.aim('ft'+k,new V(base.x,base.y*Math.cos(pit)-base.z*Math.sin(pit),base.z*Math.cos(pit)+base.y*Math.sin(pit)));
      const tp=pit<0?pit*.35:pit;const tb=r.dir['to'+k];r.aim('to'+k,new V(tb.x,tb.y*Math.cos(tp)-tb.z*Math.sin(tp),tb.z*Math.cos(tp)+tb.y*Math.sin(tp)));
      // kollar: aşağı sarkan kolun omuzdan salınımı, dirsek bükümü
      const sw=a[0],ou=a[2]+.16,el=a[1];const ud=new V(s*Math.sin(ou),-Math.cos(ou)*Math.cos(sw),Math.cos(ou)*Math.sin(sw)).applyQuaternion(r.W.chest);const hx=new V(1,0,0).applyQuaternion(r.W.chest);r.aim('ua'+k,ud,ex,hx);
      const fd=new V(s*Math.sin(ou)*.4-s*.12,-Math.cos(sw-el),Math.sin(sw-el)).applyQuaternion(r.W.chest);r.aim('fa'+k,fd,ex,hx);r.aim('ha'+k,fd.clone().add(new V(-s*.1,0,0)),ex,hx);
      if(r.def['tf'+k]){// palto etekleri uyluğu takip eder, asla içinden geçmez
        const th=tm2.set(0,-1,0);const kn=r.P['sh'+k].clone().sub(r.P['th'+k]).normalize();const ang=Math.atan2(-kn.z,-kn.y);const q=this['tl'+k]||(this['tl'+k]={f:0,b:0});q.f=Math.max(damp(q.f,.05+this.wind*-.02,9,dt),ang*.94);q.b=Math.min(damp(q.b,-.12-this.wind*.38,7,dt),ang*.94);r.rot('tf'+k,q.f,0,0,false);r.W['tf'+k].premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0,p.ty*.5,0)));r.rot('tb'+k,q.b,0,0,false)}}
    // saç/atkı: yay-sönüm zinciri
    if(r.def.hair1){const t=(this.st=(this.st||0)+dt),w=this.wind;let i=0;for(const c in this.sp){const s=this.sp[c],sc=c[0]=='s';const tgt=sc?lerp(.95,.02,clamp(w*1.4)):lerp(0,.75,w);const fl=Math.sin(t*(sc?9:7)*(.6+w)+i*1.5)*(.07+.13*w);s.vx+=((tgt+fl-s.x)*(sc?60:75)-s.vx*8)*dt;s.x+=s.vx*dt;s.vy+=((Math.sin(t*5.3+i)*.16*w-(this.side||0)*.5-s.y)*45-s.vy*7)*dt;s.y+=s.vy*dt;i++;
        if(sc){r.place(c);const x=Math.min(s.x,c=='sc1'?.16:1.3);r.W[c].setFromEuler(new THREE.Euler(x*(c=='sc1'?1:1.15),s.y,0,'YXZ'));if(c=='sc1')r.W[c].premultiply(new THREE.Quaternion().slerp(r.W.chest,.35))}else r.rot(c,s.x*(c=='hair1'?.7:.5),s.y*.6,0)}}
    r.apply()}
}
// Altı bacaklı yürüyüş
export class Crawler{constructor(kind,mat){this.r=new Rig(kind.def);this.mesh=this.r.mesh(kind.geo,mat);this.t=Math.random()*9}
  update(dt,sp=1){const t=this.t+=dt*sp,r=this.r;r.P.body.set(0,.75+Math.sin(t*14)*.04,.3);r.W.body.setFromEuler(new THREE.Euler(Math.sin(t*7)*.05,Math.sin(t*7)*.08,Math.sin(t*9)*.05));r.rot('abd',Math.sin(t*6)*.12,0,0);r.rot('head',Math.sin(t*8)*.15,Math.sin(t*3)*.25,0);
    for(const[s,k]of[[-1,'L'],[1,'R']])for(let i=0;i<3;i++){const ph=t*2.4+(i+(s>0?1:0))%2*.5,u=((ph%1)+1)%1,l=r.def['l'+k+i].to;const z=u<.5?lerp(-.32,.32,u*2):lerp(.32,-.32,u*2-1),y=u<.5?0:Math.sin((u-.5)*TAU)*.4;r.ik('u'+k+i,'l'+k+i,new V(l[0],l[1]+y+.02,l[2]+z),new V(s*.5,1,0),new V(0,0,1))}r.apply()}}
export class Wraith{constructor(kind,mat){this.r=new Rig(kind.def);this.mesh=this.r.mesh(kind.geo,mat);this.t=Math.random()*9}
  update(dt,reach=0){const t=this.t+=dt,r=this.r;r.P.hips.set(0,1.6+Math.sin(t*2)*.14,0);r.W.hips.setFromEuler(new THREE.Euler(-.35-reach*.35,0,Math.sin(t*1.7)*.1));r.rot('chest',Math.sin(t*2.2)*.08,Math.sin(t*1.3)*.14,0);r.rot('head',.3+reach*.3,Math.sin(t*1.1)*.3,Math.sin(t*3)*.1);for(let i=1;i<4;i++)r.rot('t'+i,.15+Math.sin(t*3-i)*.2,Math.sin(t*2.3-i)*.22,0);for(const[s,k]of[[-1,'L'],[1,'R']]){r.rot('ua'+k,Math.sin(t*2+s)*.2+reach*.9,s*.1,0);r.rot('fa'+k,Math.sin(t*2.6+s)*.25+reach*.25,0,0)}r.apply()}}
export class Beast{constructor(kind,mat){this.r=new Rig(kind.def);this.mesh=this.r.mesh(kind.geo,mat);this.t=0;this.curl=.12;this.jaw=0;this.sway=1}
  update(dt){const t=this.t+=dt,r=this.r;r.P.b0.set(0,0,0);r.W.b0.identity();for(let i=1;i<9;i++)r.rot('b'+i,-this.curl*(.35+i*.12)+Math.sin(t*1.4-i*.5)*.05*this.sway,Math.sin(t*.8-i*.3)*.05,Math.sin(t*1.1-i*.55)*.08*this.sway);r.rot('head',.55*this.curl*4,Math.sin(t*.9)*.15,0);r.rot('jaw',-.1-this.jaw*.75,0,0);r.apply()}}
