// 12 biyom = 17 sahne. Her sahne: ortam (env), arazi, zemin tarzı, saçılım, engeller, yaratıklar, ses. Yeni biyom eklemek için bu tabloya satır eklemek yeterli.
import {hex,noise2,fbm2,ridge2,smooth,clamp,lerp} from '../core/util.js';
import {L} from '../gen/geo.js';
const c=(h,k=1)=>hex(h).map(v=>v*k);export const SEA=-16;
const base={top:c(0x0b1638),mid:c(0x1c3560),hor:c(0x3a5a80),sun:[.4,.35,-.8],sunC:[1,1,1],glow:[0,0,0],amS:c(0x6f8fc0,.5),amG:c(0x334050,.4),fog:c(0x33507a,.6),fd:.0030,fy:-10,fk:.02,encl:0,envI:1,
  aur:0,star:0,cloud:0,cA:[1,1,1],cB:[.3,.3,.4],aA:c(0x2dffb0,1),aB:c(0x9a4dff,1),warp:0,exp:1,sat:1.06,con:1.05,bloom:.4,vig:1,tint:[1,1,1],heat:0,wet:0,wind:1,ring:1,ringY:0,ringC:[.62,.72,.92],ringS:.8,water:0,
  wA:c(0x0a4a63),wB:c(0x2f9fb0),wK:0,wx:0,wxC:[1,1,1],wxV:[0,-1.6,0],wxS:.05,wxG:0,storm:0,crk:[0,0,0]};
// lift: hex renkler lineer uzayda çok koyu kaldığı için gece/iç mekan ortamlarını okunur seviyeye çeker
const E=o=>{const e={...base,...o},k=o.lift||1;delete e.lift;if(k!=1){for(const q of['top','mid','hor','amS','amG','fog','cA','cB'])e[q]=e[q].map(v=>v*(q=='amS'||q=='amG'?k*(o.lam||1):k));}delete e.lam;return e};
const n=(x,z,f,o=4,s=0)=>fbm2(x*f,z*f,o,s)-.47;
const steelP={curve:.42,seg:58,stiff:.085,y:2,dy:8};
const clampT=(h,u,y,g=1)=>{const a=Math.abs(u);return a<4.2?Math.min(h,y-g):a<9?Math.min(h,lerp(y-g,Math.max(h,y-g),smooth(4.2,9,a))):h};
export const ZONES={
 // ===== BİYOM 1: AURORA ICE KINGDOM (referans videonun altı sahnesi) =====
 peaks:{biome:0,len:320,path:{...steelP,y:6,dy:7,amp:26,slope:1},surf:'metal',
  env:E({top:c(0x070a2e),mid:c(0x101a4a),hor:c(0x1d3a63),sun:[-.35,.42,-.75],sunC:c(0x7fd8ff,1.15),glow:c(0x0a3a3a,.3),amS:c(0x6fd0d8,.8),amG:c(0x5a62a8,.62),fog:c(0x2c4f80,.75),fd:.0026,aur:1.25,star:1,cloud:.0,exp:1.2,bloom:.5,wx:.55,wxC:[.85,.95,1],wxV:[1.6,-1.7,0],wxS:.045,water:0,ring:1.25,ringC:[.5,.72,1.0]}),
  terrain:(u,x,d,y,k)=>{const a=Math.abs(u),e=smooth(.72,1,k);return y-7+ridge2(x*.011,d*.011,5,3)*66*smooth(9,85,a)+n(x,d,.09,3)*9*smooth(3,14,a)-smooth(12,0,a)*3+e*(26*smooth(7,15,a)+n(x,d,.2,3)*8)},
  tmat:{l:L.ICE,t:L.SNOW,cov:.78,c:[.8,1.0,1.12],ice:.4},scatter:[{p:'iceCliff',n:2.4,r:[22,70],y:'g',s:[8,19],off:-4,v:3},{p:'rock',n:5,r:[7,30],y:'g',s:[.8,2.8]},{p:'crystal',n:1.2,r:[6,12],y:'g',s:[.8,1.6],lamp:[c(0x3fe0ff,2.5),11]},{p:'pine',n:3,r:[16,50],y:'g',s:[.7,1.2],v:2}],
  obs:['iceBlock','steelBar','iceSpikes','snowGate','swingIce'],cre:['wraith','stalker'],snd:{wind:.55,tone:0,room:0,drip:0,crack:.4}},
 cave:{biome:0,len:320,path:{curve:.55,seg:42,stiff:.1,y:2,dy:7,amp:15,slope:0.72},surf:'ice',shell:'ice',R:9.6,sx:1.3,
  env:E({top:c(0x05202e),mid:c(0x0a3a50),hor:c(0x0e5a78),sun:[.1,.8,-.5],sunC:c(0x7fd8ee,.75),amS:c(0x4fb4cc,.52),amG:c(0x1f6a86,.50),fog:c(0x0c4058,.9),fd:.0135,fk:0,encl:1,exp:1.32,bloom:.55,envI:.6,wet:.25,wx:.22,wxC:[.7,.9,1],wxV:[0,-3.4,0],wxS:.02,ring:0,sat:1.0,wind:.3}),
  tmat:{l:L.ICE,t:L.SNOW,cov:.0,c:[.58,.92,1.0],ice:.8},scatter:[{p:'icicles',n:7,r:[1,6],y:'c',s:[.7,1.7],v:3},{p:'icePillar',n:1.5,r:[4.6,6],y:'f',s:[1.1,1.7],sy:8},{p:'iceChunk',n:7,r:[3.6,5.8],y:'f',s:[.25,.8]},{p:'crystal',n:2.2,r:[4.2,5.6],y:'f',s:[.6,1.2],lamp:[c(0x35d6ff,3.4),12]}],
  obs:['dropIcicle','iceBlock','iceSpikes','lowIce','collapse'],cre:['crawler','watcher'],snd:{wind:.12,tone:1,room:1,drip:1,crack:.8}},
 falls:{biome:0,len:240,path:{curve:.5,seg:60,stiff:.075,y:16,dy:5,amp:20,slope:1},surf:'metal',feature:'waterfall',
  env:E({top:c(0x1c4c96),mid:c(0x6f8fc4),hor:c(0xffa24a,1.15),sun:[-.42,.13,-.9],sunC:c(0xffb066,3.6),glow:c(0xff7a28,1.0),amS:c(0x9fb4e6,.62),amG:c(0x8a6a5c,.42),fog:c(0xb09aa4,.6),fd:.0024,cloud:.62,cA:c(0xffb070,1.5),cB:c(0x6a5f92,.8),exp:.95,bloom:.42,wet:.8,water:1,wA:c(0x0b3a52),wB:c(0x4fa8b8),wx:.4,wxC:[1,1,1],wxV:[-2,-1,0],wxS:.03,ring:1.1,ringC:[.72,.66,.72]}),
  terrain:(u,x,d,y,k)=>{const dl=k*240,ci=Math.floor(dl/40),w=(ci%2==1||ci==2)?Math.exp(-(((dl-ci*40-20)/12)**4))*8:0;const r=smooth(8,15.5,u-w+n(x,d,.12,3)*7),l=smooth(-6,-22,u);return y-5+r*(44+n(x,d,.05,4)*26)+n(x,d,.28,3)*3.2*(r+.25)-l*(34+n(x,d,.06,3)*14)+smooth(-70,-120,u)*30*ridge2(x*.01,d*.01,4,7)},
  tmat:{l:L.CLIFF,t:L.SNOW,cov:.44,c:[.78,.74,.76]},scatter:[{p:'rock',n:5,r:[6,20],y:'g',s:[.7,2.6]},{p:'cliff',n:1,r:[40,80],y:'g',s:[9,18],off:-3,v:3},{p:'iceberg',n:1.6,r:[45,110],y:'w',s:[4,10],side:-1,v:3}],
  obs:['rockFall','steelBar','waterJet','iceBlock','iceSpikes'],cre:['wraith','stalker'],snd:{wind:.35,fall:1,room:0,crack:.2}},
 sea:{biome:0,len:400,path:{curve:.75,seg:50,stiff:.09,y:2,dy:11,amp:24,slope:1},surf:'metal',
  env:E({top:c(0x1b3f86),mid:c(0x7a86c0),hor:c(0xff9550,1.2),sun:[.28,.10,-.95],sunC:c(0xffa65c,3.7),glow:c(0xff6a20,1.15),amS:c(0x9cb0ea,.62),amG:c(0x6f7a9c,.45),fog:c(0x9a94b4,.58),fd:.0021,cloud:.72,cA:c(0xff9e66,1.7),cB:c(0x5d5590,.8),exp:.95,bloom:.42,water:1,wA:c(0x0c5478,1.3),wB:c(0x62b4d4,1.2),ring:1.0,ringC:[.7,.74,.95],wx:.2,wxV:[1,-1,0],wxS:.03}),
  terrain:(u,x,d,y,k)=>-30+smooth(80,125,Math.abs(u))*(18+30*ridge2(x*.012,d*.012,4,5)),
  tmat:{l:L.ICE,t:L.SNOW,cov:.8,c:[.8,1,1.1],ice:.4},scatter:[{p:'iceberg',n:4.5,r:[11,34],y:'w',s:[2.6,7],v:4,bob:1},{p:'iceberg',n:3,r:[34,115],y:'w',s:[7,20],v:4,bob:1},{p:'iceChunk',n:16,r:[5,50],y:'w',s:[.5,1.8],bob:1,v:2}],
  obs:['iceBlock','snowGate','swingIce','bergRise','iceSpikes'],cre:[],snd:{wind:.6,sea:.8,room:0,crack:1}},
 geyser:{biome:0,len:240,path:{curve:.42,seg:56,stiff:.085,y:-9,dy:4,amp:17,slope:1},surf:'metal',
  env:E({top:c(0x1e4a94),mid:c(0x7f9ccc),hor:c(0xffb478,1.05),sun:[-.55,.22,-.8],sunC:c(0xffc78c,3.5),glow:c(0xff8a3c,.7),amS:c(0xa5bce8,.6),amG:c(0x8a7450,.42),fog:c(0xa8a4ac,.55),fd:.0021,cloud:.55,cA:c(0xffc09a,1.4),cB:c(0x7478a4,.9),exp:.95,wet:.35,water:1,wA:c(0x05454e),wB:c(0x2fd0c4,1.2),wx:.15,wxV:[1,.4,0],wxS:.03,ring:1.2,ringC:[.72,.72,.85]}),
  terrain:(u,x,d,y,k)=>{const r=n(x,d,.035,4,9);const riv=Math.exp(-(((u+17+n(d,0,.02,2)*26)/7.5)**2));return Math.max(SEA-3,y-2.2+r*7*smooth(4,20,Math.abs(u))+smooth(22,95,Math.abs(u))*(6+38*ridge2(x*.013,d*.013,4,2))-riv*13+n(x,d,.3,2)*.9)},
  tmat:{l:L.FOREST,t:L.SAND,cov:.22,c:[1.75,1.25,.55]},scatter:[{p:'mossRock',n:9,r:[6,34],y:'g',s:[.5,2.6],v:3},{p:'reeds',n:12,r:[4.5,16],y:'g',s:[.4,.7],sway:1},{p:'cliff',n:1.2,r:[45,90],y:'g',s:[8,15],off:-2,v:2}],ambient:'vents',
  obs:['geyser','rollRock','steelBar','geyser'],cre:['mimic','crawler'],snd:{wind:.4,river:.5,bubble:.7,room:0}},
 pass:{biome:0,len:240,path:{curve:.38,seg:50,stiff:.085,y:4,dy:8,amp:26,slope:1},surf:'metal',feature:'bossAfter',
  env:E({top:c(0x080a28),mid:c(0x141a42),hor:c(0x1d3558),sun:[.3,.5,-.6],sunC:c(0x86b8e8,.8),amS:c(0x6fb8c8,.75),amG:c(0x5a5c88,.6),fog:c(0x223c60,.75),fd:.0045,aur:1.0,star:.9,exp:1.2,bloom:.5,wx:.5,wxV:[-2,-2,0],wxS:.04,ring:1.0,ringC:[.4,.5,.72]}),
  terrain:(u,x,d,y,k)=>{const a=Math.abs(u),o=1-smooth(.7,1,k)*.8;return y-3+smooth(6.5,16,a+n(x,d,.1,3)*6)*(34+n(x,d,.04,3)*28)*o+n(x,d,.25,3)*5*smooth(5,10,a)},
  tmat:{l:L.CLIFF,t:L.SNOW,cov:.40,c:[.7,.72,.82]},scatter:[{p:'rock',n:6,r:[5.5,12],y:'g',s:[.7,2.2]},{p:'cliff',n:1.6,r:[14,30],y:'g',s:[7,13],off:-3,v:3},{p:'crystal',n:.8,r:[5.5,8],y:'g',s:[.8,1.4],lamp:[c(0x46ffc8,3),12]}],
  obs:['rockFall','steelBar','iceSpikes','rollRock'],cre:['stalker','wraith'],snd:{wind:.7,tone:1,room:.35,crack:.3}},
 // ===== BİYOM 2 =====
 forest:{biome:1,len:800,path:{curve:.40,seg:46,stiff:.09,y:-2,dy:4,amp:15,slope:0.95},rail:[.8,.72,.62],surf:'dirt',
  env:E({lift:4.2,lam:1.15,top:c(0x060b12),mid:c(0x0d1a20),hor:c(0x1c332f),sun:[-.3,.55,-.7],sunC:c(0x9fd0d8,1.7),glow:c(0x24443c,.25),amS:c(0x4b7a78,.38),amG:c(0x1c2418,.4),fog:c(0x1a322e,.62),fd:.0105,fy:-3,fk:.05,star:.25,exp:1.3,bloom:.5,wet:.35,wx:.35,wxC:[.7,1.0,.65],wxV:[.4,.15,0],wxS:.028,wxG:1,ring:.35,ringC:[.12,.18,.16],ringS:0,ringY:4,sat:.95,wind:1.2}),
  terrain:(u,x,d,y,k)=>{const a=Math.abs(u);return y-.35+n(x,d,.06,4)*7*smooth(4,16,a)+n(x,d,.35,2)*.8*smooth(3,7,a)+smooth(30,110,a)*14},
  tmat:{l:L.FOREST,t:L.MUD,cov:.2,c:[.62,.72,.55]},scatter:[{p:'darkTree',n:9,r:[6.5,22],y:'g',s:[.8,1.35],v:4},{p:'darkTree',n:9,r:[22,70],y:'g',s:[.9,1.6],v:4},{p:'fern',n:22,r:[3.6,13],y:'g',s:[.7,1.5],sway:1,v:2},{p:'mossRock',n:6,r:[4.5,22],y:'g',s:[.5,2]},{p:'glowPlant',n:3,r:[3.8,9],y:'g',s:[.5,1],lamp:[c(0x37ffa0,3.2),8]},{p:'roots',n:4,r:[4,10],y:'g',s:[.8,1.5]}],ambient:'eyes',
  obs:['logLow','rollLog','rootGate','treeBlock','thornRise'],cre:['crawler','wraith','stalker','mimic'],snd:{wind:.35,creak:1,insects:.4,room:.2}},
 // ===== BİYOM 3 =====
 volcano:{biome:2,len:800,path:{curve:.45,seg:50,stiff:.085,y:-9,dy:4,amp:22,slope:1},rail:[1.0,.72,.6],surf:'stone',
  env:E({crk:c(0xff4a10,.8),sat:.9,top:c(0x2a1418),mid:c(0x552420),hor:c(0xa04a28,.9),sun:[.25,.28,-.9],sunC:c(0xffa070,1.5),glow:c(0xff5a20,.30),amS:c(0xb88078,.62),amG:c(0xff6a30,.42),fog:c(0x7a4034,.75),fd:.0050,cloud:.8,cA:c(0xa85a40,1.2),cB:c(0x2a1a1c),exp:1.12,bloom:.55,heat:.8,water:1,wK:1,wA:c(0xff3a06,1.0),wB:c(0x1a0b08),wx:.8,wxC:[2.6,.8,.2],wxV:[.8,2.2,0],wxS:.03,wxG:1,ring:1.0,ringC:[.36,.24,.22],ringS:0}),
  terrain:(u,x,d,y,k)=>{const a=Math.abs(u);const h=n(x,d,.045,4,4);return y-6+h*22*smooth(4,18,a)+smooth(35,115,a)*30*ridge2(x*.014,d*.014,4,8)-3*Math.exp(-(((a-11)/5)**2))},
  tmat:{l:L.BASALT,t:L.BASALT,cov:-1,c:[.95,.88,.86]},scatter:[{p:'basalt',n:5,r:[6,26],y:'g',s:[1,2.6],v:3},{p:'lavaRock',n:6,r:[5.5,28],y:'g',s:[.8,3],v:3,lamp:[c(0xff5a18,7),12]},{p:'volcano',n:.35,r:[120,150],y:'w',s:[50,85],v:1},{p:'deadTree',n:2,r:[8,30],y:'g',s:[.7,1.1]}],
  obs:['lavaJet','rollRock','basaltRise','lavaBomb','pillarLow','spikeRise'],cre:['crawler','wraith','stalker'],snd:{wind:.25,lava:1,room:.1}},
 // ===== BİYOM 4 =====
 lab:{biome:3,len:720,path:{curve:.22,seg:60,stiff:.07,y:-4,dy:3,amp:1.4,slope:0.6},surf:'tile',shell:'lab',R:5.4,sx:1.35,
  env:E({lift:4,lam:1.0,top:c(0x0a1214),mid:c(0x101c20),hor:c(0x16282c),sun:[.1,.9,-.3],sunC:c(0xb8e8e8,.45),amS:c(0x7fb0b4,.30),amG:c(0x33403f,.32),fog:c(0x0b1a1c,.7),fd:.0125,fk:0,encl:1,exp:1.3,bloom:.6,envI:.5,wet:.5,wx:.3,wxC:[.8,.9,.9],wxV:[.1,-.12,0],wxS:.018,ring:0,sat:.88}),
  tmat:{l:L.CONC,t:L.CONC,cov:0,c:[1.0,1.08,1.08]},scatter:[{p:'ceilLamp',n:3.2,r:[0,1.6],y:'c',s:[1,1.1],lamp:[c(0xc6f4ff,7),15],flick:1,even:1,rot0:1},{p:'rack',n:3,r:[4.3,4.7],y:'f',s:[1,1.15],wall:1},{p:'tank',n:2.6,r:[4.1,4.5],y:'f',s:[.95,1.1],lamp:[c(0x25e8c8,5),9]},{p:'desk',n:2.5,r:[4.1,4.6],y:'f',s:[.9,1.1],wall:1},{p:'pipes',n:4,r:[3.2,4.2],y:'c',off:-.3,s:[1,1.4],rot0:1},{p:'crate',n:2,r:[3.8,4.5],y:'f',s:[.6,.9]}],ambient:'sparks',
  obs:['laserGate','slideDoor','elecRise','deskBlock','pipeLow'],cre:['crawler','wraith','stalker','mimic'],snd:{wind:0,hum:1,room:.7,spark:1}},
 // ===== BİYOM 5 =====
 mine:{biome:4,len:800,path:{curve:.62,seg:42,stiff:.1,y:-6,dy:10,amp:14,slope:0.72},rail:[1.15,.9,.7],surf:'wood',shell:'rock',R:9.2,sx:1.25,
  env:E({lift:5,lam:2.3,top:c(0x0a0c14),mid:c(0x10141e),hor:c(0x1a2230),sun:[.1,.9,-.2],sunC:c(0xffc890,.3),amS:c(0x5a7090,.26),amG:c(0x33281c,.28),fog:c(0x0a1018,.7),fd:.0130,fk:0,encl:1,exp:1.38,bloom:.6,envI:.45,wet:.3,wx:.35,wxC:[1,.85,.6],wxV:[.2,-.3,0],wxS:.02,ring:0}),
  tmat:{l:L.CLIFF,t:L.MUD,cov:.55,c:[.55,.58,.66]},scatter:[{p:'mineFrame',n:3,r:[0,0],y:'f',s:[1.75,1.8],even:1,rot0:1},{p:'lantern',n:3,r:[3.4,4.2],y:'c',s:[1,1.2],lamp:[c(0xffa040,9),14],flick:1,off:-.6},{p:'crystal',n:2.4,r:[4.4,5.8],y:'f',s:[.7,1.4],lamp:[c(0x3f9cff,6),11]},{p:'rockDark',n:7,r:[4,6],y:'f',s:[.4,1.2]},{p:'cart',n:1,r:[4.6,5.2],y:'f',s:[.9,1]},{p:'crate',n:1.4,r:[4.2,5.2],y:'f',s:[.7,1]}],
  obs:['rockFall','beamLow','cartBlock','gearCross','fenceLow'],cre:['crawler','wraith','stalker'],snd:{wind:.1,tone:1,room:.9,drip:.7,creak:.4}},
 // ===== BİYOM 6 =====
 village:{biome:5,len:800,path:{curve:.35,seg:52,stiff:.08,y:0,dy:4,amp:19,slope:1},surf:'snow',
  env:E({lift:2.4,lam:.75,top:c(0x0c1220),mid:c(0x1a2436),hor:c(0x3a4658),sun:[.45,.38,-.7],sunC:c(0xa8bce0,1.3),glow:c(0x44506a,.3),amS:c(0x7486a8,.42),amG:c(0x3a3c48,.4),fog:c(0x343f50,.62),fd:.0110,fy:2,fk:.05,cloud:.6,cA:c(0x4a5870),cB:c(0x161c28),star:.2,exp:1.18,bloom:.55,wx:.9,wxC:[.95,.97,1],wxV:[1,-1.4,0],wxS:.05,ring:.6,ringC:[.4,.45,.55],sat:.86}),
  terrain:(u,x,d,y,k)=>y-.3+n(x,d,.05,3)*3*smooth(5,20,Math.abs(u))+smooth(28,110,Math.abs(u))*22*fbm2(x*.02,d*.02,3,6),
  tmat:{l:L.CLIFF,t:L.SNOW,cov:.95,c:[.7,.75,.85]},scatter:[{p:'house',n:3.4,r:[9.5,13],y:'g',s:[1,1.35],v:4,face:1,even:1,lampIf:1},{p:'house',n:2,r:[24,42],y:'g',s:[1,1.4],v:4,face:1},{p:'lamp',n:2.4,r:[4.2,4.6],y:'g',s:[1,1.1],lamp:[c(0xffa24a,9),14],h:3.4,flick:1,face:1},{p:'fence',n:4,r:[5,6],y:'g',s:[.9,1.1],rail:1},{p:'grave',n:3,r:[5.5,9],y:'g',s:[.8,1.2]},{p:'deadTree',n:3,r:[7,26],y:'g',s:[.9,1.4],v:3},{p:'bellTower',n:.3,r:[20,28],y:'g',s:[1,1.3],v:1},{p:'crate',n:2,r:[4.5,7],y:'g',s:[.8,1.1]}],ambient:'windows',
  obs:['cartBlock','fenceLow','beamLow','ghostRise','bellSwing'],cre:['crawler','wraith','stalker','mimic'],snd:{wind:.6,bell:1,creak:.7,room:.1}},
 // ===== BİYOM 7 =====
 cathedral:{biome:6,len:720,path:{curve:.16,seg:70,stiff:.06,y:2,dy:3,amp:8.5,slope:0.75},rail:[1.5,1.3,1.0],surf:'stone',shell:'nave',R:9,
  env:E({lift:4,lam:1.0,top:c(0x0c0a18),mid:c(0x16132a),hor:c(0x221d3a),sun:[.72,.62,-.3],sunC:c(0xb9a6ff,2.6),amS:c(0x6e6aa8,.30),amG:c(0x3a2c28,.32),fog:c(0x141226,.7),fd:.0105,fk:0,encl:1,exp:1.3,bloom:.62,envI:.5,wx:.45,wxC:[1,.9,.75],wxV:[.1,-.1,0],wxS:.022,ring:0,wet:.15,sat:.78}),
  tmat:{l:L.WALL,t:L.WALL,cov:0,c:[.62,.6,.72]},scatter:[{p:'gothCol',n:4,r:[6.4,6.4],y:'f',s:[1,1],even:1,both:1,rot0:1},{p:'gothArch',n:2,r:[0,0],y:'f',s:[1.02,1.02],even:1,rot0:1},{p:'stained',n:2.6,r:[8.7,8.7],y:'f',off:3,s:[1.25,1.25],even:1,both:1,wall:1,lamp:[c(0x9a7bff,5),13],h:4},{p:'candles',n:5,r:[4.2,5.4],y:'f',s:[.9,1.4],lamp:[c(0xffa048,5),9],flick:1},{p:'pew',n:4,r:[4.8,5.4],y:'f',s:[.9,1],wall:1},{p:'statue',n:1.6,r:[7.4,8],y:'f',s:[1,1.2],face:1,v:2}],
  obs:['statueFall','chainSwing','spikeRise','pewLow','slideDoor'],cre:['crawler','wraith','stalker','mimic'],snd:{wind:.1,choir:1,bell:.3,room:1}},
 // ===== BİYOM 8 =====
 ship:{biome:7,len:800,path:{curve:.42,seg:50,stiff:.085,y:-10,dy:4,amp:22,slope:1},surf:'wood',
  env:E({lift:1.25,top:c(0x0d2030),mid:c(0x274a5c),hor:c(0x6c93a0),sun:[-.5,.3,-.75],sunC:c(0xcfe6ea,1.5),glow:c(0x5a7a80,.3),amS:c(0x86a8b8,.5),amG:c(0x3f5a6a,.42),fog:c(0x52707e,.6),fd:.0072,cloud:.85,cA:c(0x9ab4be),cB:c(0x384a56),exp:1.05,water:1,wK:3,wA:c(0x0a4456),wB:c(0x8fd0dc),wx:1,wxC:[1,1,1],wxV:[5,-2.2,0],wxS:.05,ring:.6,ringC:[.62,.74,.85],sat:.92}),
  terrain:(u,x,d,y,k)=>-24+smooth(60,120,Math.abs(u))*(12+20*ridge2(x*.014,d*.014,4,5)),
  tmat:{l:L.ICE,t:L.SNOW,cov:.8,c:[.7,.95,1.05],ice:.4},scatter:[{p:'ship',n:1.3,r:[13,24],y:'w',off:-.6,s:[.9,1.3],v:3,tilt:.25},{p:'ship',n:.7,r:[40,90],y:'w',off:-1,s:[1,1.6],v:3,tilt:.3},{p:'iceberg',n:4,r:[9,60],y:'w',s:[1.5,6],v:3},{p:'iceChunk',n:12,r:[4.5,30],y:'w',s:[.5,1.8],v:2},{p:'crate',n:3,r:[6,16],y:'w',s:[.8,1.2]}],ambient:'deepShadow',
  obs:['mastLow','anchorSwing','crateBlock','tentacle'],cre:['crawler','wraith','stalker'],snd:{wind:.85,creak:1,sea:.3,crack:.6,room:0}},
 // ===== BİYOM 9 =====
 swamp:{biome:8,len:800,path:{curve:.42,seg:44,stiff:.09,y:-12.4,dy:.8,amp:13,slope:0.95},rail:[.8,.85,.66],surf:'wood',
  env:E({lift:3.8,lam:1.2,top:c(0x0a120c),mid:c(0x18261a),hor:c(0x3a4a28),sun:[.3,.4,-.8],sunC:c(0xd0d888,1.6),glow:c(0x3f4a18,.35),amS:c(0x6d8a58,.38),amG:c(0x23301a,.4),fog:c(0x2b3a22,.65),fd:.0125,fy:-13,fk:.06,cloud:.5,cA:c(0x4a5836),cB:c(0x141c12),exp:1.2,bloom:.55,wet:.6,water:1,wK:2,wA:c(0x0c1408),wB:c(0x35461a),wx:.7,wxC:[.7,1.8,.5],wxV:[.2,.35,0],wxS:.03,wxG:1,ring:.35,ringC:[.14,.2,.12],ringS:0,ringY:2,sat:.95}),
  terrain:(u,x,d,y,k)=>SEA-.9+n(x,d,.05,4,3)*4.2*smooth(4,12,Math.abs(u))+smooth(45,115,Math.abs(u))*9,
  tmat:{l:L.MUD,t:L.FOREST,cov:.45,c:[.55,.6,.42]},scatter:[{p:'mangrove',n:7,r:[6.5,24],y:'w',s:[.8,1.4],v:4},{p:'mangrove',n:7,r:[24,70],y:'w',s:[1,1.7],v:4},{p:'reeds',n:14,r:[3.8,18],y:'w',s:[.8,1.4],sway:1},{p:'glowPlant',n:7,r:[3.8,14],y:'w',off:.1,s:[.6,1.4],lamp:[c(0x64ff5a,4),9]},{p:'roots',n:5,r:[4,14],y:'w',s:[.9,1.8]},{p:'grave',n:1.4,r:[5,12],y:'w',s:[.8,1.1]}],ambient:'bubbles',
  obs:['tentacle','rootGate','logLow','gasVent'],cre:['crawler','wraith','stalker','mimic'],snd:{wind:.15,insects:1,bubble:1,room:.1}},
 // ===== BİYOM 10 =====
 desert:{biome:9,len:800,path:{curve:.40,seg:56,stiff:.08,y:0,dy:5,amp:23,slope:1},rail:[1.5,1.2,.8],surf:'sand',
  env:E({top:c(0x3a6aa8),mid:c(0xb09a7a),hor:c(0xffc880,1.1),sun:[-.35,.35,-.85],sunC:c(0xffd090,4.0),glow:c(0xffa848,.7),amS:c(0xc0b090,.55),amG:c(0xb07a44,.5),fog:c(0xd09a60,.72),fd:.0052,cloud:.3,cA:c(0xffd8a8,1.2),cB:c(0xa07a60),exp:.88,bloom:.35,heat:1,wx:1,wxC:[1,.75,.45],wxV:[7,.2,0],wxS:.028,ring:.55,ringC:[1.1,.78,.5],ringS:0}),
  terrain:(u,x,d,y,k)=>{const a=Math.abs(u);const w=Math.sin(x*.05+d*.028+n(x,d,.02,2)*8);return y-.7+(w*.5+.5)*6*smooth(5,30,a)+n(x,d,.03,3)*8*smooth(5,25,a)+smooth(50,120,a)*14*fbm2(x*.012,d*.012,3,2)},
  tmat:{l:L.SAND,t:L.SAND,cov:0,c:[1.45,1.08,.72]},scatter:[{p:'ruinCol',n:4,r:[5.5,20],y:'g',off:-.6,s:[.9,1.5],v:4},{p:'obelisk',n:.8,r:[12,30],y:'g',s:[.9,1.5],v:2},{p:'colossus',n:.5,r:[18,42],y:'g',s:[1.4,3],face:1,v:2},{p:'bones',n:.8,r:[9,28],y:'g',s:[.9,1.8],v:2},{p:'deadTree',n:1.5,r:[7,28],y:'g',s:[.6,1]},{p:'rockDark',n:3,r:[6,28],y:'g',s:[.5,2]}],ambient:'wormTrail',
  obs:['pillarLow','spikeRise','wormRise','stoneBlock','sandBlade'],cre:['crawler','wraith','stalker','mimic'],snd:{wind:.9,sand:1,room:0}},
 // ===== BİYOM 11 =====
 skyfall:{biome:10,len:800,path:{curve:.60,seg:50,stiff:.09,y:18,dy:10,amp:26,slope:1},surf:'stone',
  env:E({lift:1.5,top:c(0x0e1a34),mid:c(0x2b3e66),hor:c(0x7f8fb8),sun:[.4,.32,-.8],sunC:c(0xc4d0ff,1.7),glow:c(0x7a86c0,.4),amS:c(0x7f94c8,.5),amG:c(0x55648c,.45),fog:c(0x5a6a94,.6),fd:.0036,fy:-20,fk:.035,cloud:1,cA:c(0x8c9cc8,1.1),cB:c(0x1d2540),exp:1.05,bloom:.45,wx:1,wxC:[.8,.88,1],wxV:[3,-16,0],wxS:.02,ring:0,storm:1,wet:.7,wind:2}),
  terrain:null,cloudSea:1,tmat:{l:L.CLIFF,t:L.FOREST,cov:.6,c:[.6,.6,.7]},scatter:[{p:'island',n:2.4,r:[16,46],y:'t',off:-6,oy:16,s:[4,11],v:4},{p:'island',n:1.6,r:[50,130],y:'t',off:-4,oy:40,s:[10,26],v:4},{p:'tower',n:.7,r:[18,50],y:'t',off:-12,oy:8,s:[1,1.7],v:2},{p:'chain',n:2,r:[3.6,3.9],y:'t',off:0,s:[1,1]}],
  obs:['lightning','windBlade','stoneBlock','elecRise','beamLow'],cre:['crawler','wraith','stalker'],snd:{wind:1,rain:.8,thunder:1,room:0}},
 // ===== BİYOM 12 =====
 hollow:{biome:11,len:960,path:{curve:.65,seg:40,stiff:.1,y:0,dy:10,amp:28,slope:1.05},rail:[.5,1.0,.95],surf:'void',
  env:E({lift:4,lam:1.0,crk:c(0x18ffd0,1.1),top:c(0x020306),mid:c(0x07080f),hor:c(0x0c2a2c),sun:[0,.4,-.9],sunC:c(0x4fffe0,.65),glow:c(0x0a5a50,.35),amS:c(0x2a5a60,.40),amG:c(0x2a1238,.45),fog:c(0x071416,.8),fd:.0085,aur:.9,aA:c(0x10c0a0,.7),aB:c(0xff1a50,1.4),star:.5,warp:.35,exp:1.3,bloom:.7,wx:.8,wxC:[.4,2,1.8],wxV:[0,1.4,0],wxS:.03,wxG:1,ring:.8,ringC:[.1,.12,.15],ringS:0,sat:.9}),
  terrain:null,tmat:{l:L.SKIN,t:L.SKIN,cov:0,c:[.2,.22,.25]},scatter:[{p:'monolith',n:7,r:[6,28],y:'t',off:-7,oy:6,s:[.9,2.6],v:4,warpy:1},{p:'hand',n:1.4,r:[8,18],y:'t',off:-6,s:[1,2],face:1,v:2,lampIf:0},{p:'hand',n:.7,r:[34,70],y:'t',off:-24,s:[5,9],face:1,v:2},{p:'island',n:1.2,r:[30,80],y:'t',off:0,oy:40,s:[5,14],flip:1,v:3},{p:'crystal',n:2,r:[5,10],y:'t',off:-2,oy:3,s:[1,2],lamp:[c(0x20ffd0,6),13]}],ambient:'whisper',
  obs:['voidWall','spikeRise','handGrab','eyeBeam'],cre:['crawler','wraith','stalker','mimic','watcher'],snd:{wind:.2,tone:1,choir:.6,whisper:1,room:.8}}
};
for(const k in ZONES)ZONES[k].id=k;
export const BIOMES=[
 {id:0,zones:['peaks','cave','falls','sea','geyser','pass'],tr:'Aurora Buz Krallığı',en:'Aurora Ice Kingdom',col:'#45f0c0',beast:[.9,1.1,1.25]},{id:1,zones:['forest'],tr:'Karanlık Orman',en:'Dark Forest',col:'#6fae86'},{id:2,zones:['volcano'],tr:'Volkanik Cehennem',en:'Volcanic Hell',col:'#ff6a2a'},{id:3,zones:['lab'],tr:'Terk Edilmiş Araştırma Tesisi',en:'Abandoned Research Facility',col:'#6fe0dc'},
 {id:4,zones:['mine'],tr:'Yeraltı Buz Madeni',en:'Underground Ice Mine',col:'#ffb35a'},{id:5,zones:['village'],tr:'Lanetli Köy',en:'Haunted Village',col:'#a9b8d6'},{id:6,zones:['cathedral'],tr:'Lanetli Katedral',en:'Cursed Cathedral',col:'#ab92ff'},{id:7,zones:['ship'],tr:'Donmuş Batık',en:'Frozen Shipwreck',col:'#9ad4e2'},
 {id:8,zones:['swamp'],tr:'Ruhlar Bataklığı',en:'Swamp of Souls',col:'#9ee04a'},{id:9,zones:['desert'],tr:'Lanetliler Çölü',en:'Desert of the Damned',col:'#ffc371'},{id:10,zones:['skyfall'],tr:'Gökyüzü Çöküşü',en:'Skyfall',col:'#9fb2f0'},{id:11,zones:['hollow'],tr:'Hollow Diyarı',en:'The Hollow Realm',col:'#ff3a66'}];
// Biyom içi başlangıç/orta/final atmosferi (tek sahneli biyomlar için)
export function phaseEnv(e,k){const o={...e};if(k>.33){const t=smooth(.33,.5,k);o.fd*=1+.28*t;o.exp*=1-.06*t}if(k>.7){const t=smooth(.7,.85,k);o.vig=1+.35*t;o.sat*=1-.12*t;o.amS=e.amS.map((v,i)=>v*lerp(1,[1.12,.86,.9][i],t));o.wx=Math.min(1.2,e.wx*(1+.4*t))}return o}
