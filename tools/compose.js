// 12 bölgenin 12 özgün parçası: nota + çalgı sentezi. Oyun bunu yüklemez; assets/music/*.aac dosyalarını üretir.
// Yeniden üretmek için oyunu yerel sunucuda aç, konsolda: (await import('/tools/compose.js')).bake()
import {PRE,CLICK} from '../src/audio/music.js';
const NN={C:0,D:2,E:4,F:5,G:7,A:9,B:11},semi=s=>NN[s[0]]+(s[1]=='#'?1:s[1]=='b'?-1:0);
const midi=s=>{const m=/^([A-G][#b]?)(\d)$/.exec(s);return semi(m[1])+12*(+m[2]+1)},hz=m=>440*Math.pow(2,(m-69)/12);
const chord=s=>{const m=/^([A-G][#b]?)(m?)$/.exec(s);return{r:semi(m[1]),t:[0,m[2]?3:4,7]}};
// Ezgi yazımı: "D5.3" = Re5, üç sekizlik; "-" = es; "|" = ölçü
export const parse=s=>s.split('|').map(b=>b.trim().split(/\s+/).map(x=>{const[n,d]=x.split('.');return{n:n=='-'?null:midi(n),d:+(d||1)}}));
// e: ölçüdeki sekizlik sayısı. ld/ld2: A ve B bölümünün solo çalgısı. arp: [çalgı, on altılık başına akor basamağı]. dr: on altılık vuruşlar
export const SONGS=[
 {bpm:84,e:8,ch:'Dm Bb F C Dm Bb Gm A Bb F C Dm Bb F Gm A',ld:'flute',ld2:'strings',pad:'glass',arp:['celesta','0.2.1.3.2.4.3.2.'],bs:'0:4 4:4',dr:{taiko:'x.........x.....',shaker:'....x.......x...'},
  m:'D5.3 E5 F5.2 A5.2|G5.3 F5 D5.4|C5.3 D5 F5.2 A5.2|G5.6 E5.2|D5.3 E5 F5.2 A5.2|Bb5.3 A5 F5.4|G5.2 Bb5.2 A5.2 G5.2|A5.6 -.2|D6.4 C6.2 Bb5.2|A5.4 F5.4|G5.2 A5.2 Bb5.2 G5.2|A5.4 D5.4|D6.4 C6.2 Bb5.2|A5.4 C6.4|Bb5.2 A5.2 G5.2 F5.2|E5.4 A4.4'},
 {bpm:100,e:6,ch:'Am Am F E Am Dm E Am C G Dm Am F Dm E E',ld:'reed',ld2:'flute',pad:'dark',arp:['pizz','0...2.1.3.2.'],bs:'0:2',dr:{frame:'x.......x...',wood:'....x.....x.'},
  m:'A4.2 C5.2 E5.2|D#5.3 E5 C5.2|A4.2 C5.2 F5.2|E5.4 -.2|A5.2 G#5.2 E5.2|F5.3 E5 D5.2|C5.2 B4.2 G#4.2|A4.6|E5.4 G5.2|D5.4 B4.2|F5.2 E5.2 D5.2|E5.6|C5.2 F5.2 A5.2|A5.2 F5.2 D5.2|E5.2 D5.2 B4.2|G#4.4 -.2'},
 {bpm:120,e:8,ch:'Em F Em F Em G F Em Am G F E Am G F E',ld:'brass',ld2:'brass',pad:'dark',arp:['growl','0.00.00.0.00.0.0'],bs:'0:3 3:3 6:2',dr:{taiko:'x..x..x.x.x.x...',anvil:'....x.......x...',hat:'..x...x...x...x.'},
  m:'E4.3 E4 F4.2 E4.2|A4.3 G4 F4.4|E4.3 G4 B4.2 A4.2|C5.4 A4.4|B4.3 B4 C5.2 B4.2|D5.3 C5 B4.4|A4.2 C5.2 A4.2 F4.2|E4.6 -.2|E5.4 C5.2 A4.2|D5.4 B4.2 G4.2|C5.4 A4.2 F4.2|G#4.2 B4.2 E5.4|E5.2 F5.2 E5.2 C5.2|D5.2 E5.2 D5.2 B4.2|C5.2 D5.2 C5.2 A4.2|B4.2 G#4.2 E4.4'},
 {bpm:104,e:8,ch:'Cm Cm Ab Ab Fm Fm Gm Gm Eb Bb Cm Ab Eb Bb G G',ld:'square',ld2:'square',pad:'glass',arp:['blip','0213042302130423'],bs:'0:1 2:1 3:1 5:1 6:1',dr:{kick:'x...x...x...x...',hat:'..x...x...x...x.',tick:'x..x..x...x..x..'},
  m:'G5 - Eb5 - C5.2 D5.2|Eb5.6 -.2|C5 - Eb5 - Ab5.2 G5.2|Eb5.6 -.2|F5 - Ab5 - C6.2 Bb5.2|Ab5.4 F5.4|G5 - F5 - D5.2 Bb4.2|D5.6 -.2|G5.3 F5 Eb5.4|F5.3 D5 Bb4.4|Eb5.3 D5 C5.4|C5.2 Eb5.2 Ab5.4|G5.3 Ab5 Bb5.4|D6.3 C6 Bb5.4|B5.4 G5.4|D5.4 B4.4'},
 {bpm:92,e:8,ch:'Gm Gm Eb D Gm Cm D Gm Bb F Gm D Eb Bb Cm D',ld:'dulcimer',ld2:'reed',pad:'dark',arp:['pizz','0...2...1...2...'],bs:'0:3 4:3',dr:{taiko:'x.......x.......',anvil:'....x..x....x...',shaker:'..x...x...x...x.'},
  m:'G4.2 Bb4 D5.3 C5.2|Bb4.2 A4 G4.5|G4.2 Bb4 Eb5.3 D5.2|C5.2 Bb4 A4.5|G4.2 Bb4 D5.3 G5.2|F5.2 Eb5 C5.5|D5.2 C5 A4.3 F#4.2|G4.6 -.2|D5.3 D5 F5.4|C5.3 C5 F5.4|Bb4.3 C5 D5.4|A4.6 -.2|G5.3 F5 Eb5.4|F5.3 D5 Bb4.4|Eb5.2 D5.2 C5.2 Bb4.2|A4.4 F#4.4'},
 {bpm:92,e:6,ch:'Em Em Am Em C Am B B G D Em C Am Em B Em',ld:'musicbox',ld2:'violin',pad:'dark',arp:['musicbox','....2...1...'],bs:'0:2',dr:{church:'x...........',wood:'....x...x...'},
  m:'B4.2 E5.2 G5.2|F#5.4 E5.2|A5.2 G5.2 E5.2|B4.6|C5.2 E5.2 G5.2|F#5.2 E5.2 C5.2|D#5.4 F#5.2|B4.6|D5.2 G5.2 B5.2|A5.4 F#5.2|G5.2 F#5.2 E5.2|G5.4 E5.2|A5.2 C6.2 B5.2|G5.4 E5.2|F#5.2 D#5.2 B4.2|E5.6'},
 {bpm:88,e:8,ch:'Dm A Dm C F C Bb A Gm Dm A Dm Gm Dm A A',ld:'organ',ld2:'organ',pad:'choir',arp:['organ2','0.1.2.1.3.1.2.1.'],bs:'0:8',dr:{church:'x...............',taiko:'x...............'},
  m:'A5.2 G5 A5.3 D5.2|C#5.2 D5 E5.3 A4.2|D5.2 E5 F5.3 D5.2|E5.2 F5 G5.5|A5.2 G5 F5.3 C5.2|E5.2 D5 C5.3 G4.2|D5.2 F5 Bb5.3 A5.2|G5 F5 E5.6|Bb5.4 G5.2 D5.2|A5.4 F5.2 D5.2|G5.2 F5.2 E5.2 C#5.2|D5.2 F5.2 A5.4|D6.4 Bb5.2 G5.2|F5.2 A5.2 D6.4|C#6.2 A5.2 G5.2 E5.2|C#5.4 A4.4'},
 {bpm:108,e:6,ch:'Bm Bm A Bm Bm G F#m Bm D A Bm F#m G D A Bm',ld:'accordion',ld2:'accordion',pad:'strings2',arp:['pizz','0...2.1...2.'],bs:'0:2 3:2',dr:{taiko:'x.....x.....',wood:'....x.....x.',shaker:'x.x.x.x.x.x.'},
  m:'B4.2 B4 D5.2 F#5|E5.2 D5 B4.3|A4.2 C#5 E5.2 D5|B4.5 -|B4.2 D5 F#5.2 A5|G5.2 F#5 D5.3|C#5.2 E5 C#5.2 A4|B4.5 -|A5.3 F#5.3|E5.2 F#5 E5.2 C#5|D5.2 C#5 B4.3|F#4.2 A4 C#5.3|B4.2 D5 G5.3|F#5.2 E5 D5.3|E5.2 D5 C#5.2 A4|B4.5 -'},
 {bpm:96,e:8,ch:'F#m F#m D C# F#m Bm C# F#m A E D C# Bm F#m C# C#',ld:'kalimba',ld2:'reed',pad:'dark',arp:['bubble','0..2..1...3..2..'],bs:'0:2 3:2 6:1',dr:{frame:'x.....x...x.....',shaker:'..x.x...x.x...x.',wood:'...x......x..x..'},
  m:'- F#4 A4 C#5.2 B4 A4.2|G#4 A4 F#4.4 -.2|- F#4 A4 D5.2 C#5 A4.2|G#4.6 -.2|- C#5 F#5 A5.2 G#5 F#5.2|D5 F#5 B4.4 -.2|- C#5 B4 G#4.2 F4 G#4.2|F#4.6 -.2|E5.3 C#5 A4.4|G#4.2 B4.2 E5.4|F#5.3 D5 A4.4|G#4.2 F4.2 C#5.4|D5.3 F#5 B5.4|A5.3 F#5 C#5.4|F5.2 G#5.2 B5.2 G#5.2|F5.4 C#5.4'},
 {bpm:104,e:8,ch:'D Eb D Cm D Gm Cm D Gm F Eb D Gm Cm Eb D',ld:'oud',ld2:'ney',pad:'drone',arp:['oud2','0..0..2...0.2.1.'],bs:'0:3 3:3 6:2',dr:{frame:'x..x....x.......',darbuka:'...x..x....xx.x.',shaker:'x.x.x.x.x.x.x.x.'},
  m:'D5.2 Eb5 F#5.2 G5 F#5 Eb5|G5.2 F#5 Eb5.5|D5 Eb5 F#5.2 A5.2 G5.2|F#5 Eb5 C5.4 -.2|A5.2 Bb5 A5.2 G5 F#5 G5|Bb5.2 A5 G5.5|Eb5.2 G5 F#5.2 Eb5 D5 C5|D5.6 -.2|D6.3 C6 Bb5.4|C6.3 Bb5 A5.4|Bb5.2 A5 G5.3 Eb5.2|F#5 G5 A5.6|G5.2 A5 Bb5.3 D6.2|C6.2 Bb5 G5.3 Eb5.2|G5 F#5 Eb5.2 G5 F#5 Eb5.2|D5.6 -.2'},
 {bpm:132,e:8,ch:'Em C G D Em C Am B C D Em G C D B B',ld:'brass',ld2:'strings',pad:'strings2',arp:['spicc','0010201000102010'],bs:'0:2 2:2 4:2 6:2',dr:{taiko:'x...x.x.x...x.xx',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.'},
  m:'E5.4 B5.4|G5.3 A5 G5.4|D5.4 G5.2 B5.2|A5.6 F#5.2|E5.4 B5.4|C6.3 B5 G5.4|A5.2 B5.2 C6.2 A5.2|B5.6 -.2|G5.2 C6.2 E6.4|F#5.2 A5.2 D6.4|E6.3 D6 B5.4|D6.4 B5.2 G5.2|C6.3 B5 G5.4|A5.3 B5 D6.4|D#6.4 B5.4|F#5.4 B5.4'},
 // Hollow: Aurora ezgisinin kararmış hâli
 {bpm:100,e:8,ch:'C#m D C#m G C#m A D G# F#m C#m D C#m F#m A G# G#',ld:'voice',ld2:'violin',pad:'choir',arp:['growl','0.......0..0....'],bs:'0:6',dr:{taiko:'x..x......x.....',church:'x...............',tick:'x...x...x...x...'},
  m:'C#5.3 D#5 E5.2 G#5.2|F#5.3 D5 A4.4|C#5.3 B4 G#4.4|B4.2 D5.2 G5.4|C#5.3 D#5 E5.2 G#5.2|A5.3 G#5 E5.4|F#5.2 A5.2 D5.4|D#5.4 C5.4|A5.4 F#5.2 C#5.2|G#5.4 E5.4|F#5.2 D5.2 A4.4|E5.4 C#5.4|C#6.4 A5.2 F#5.2|E5.2 A5.2 C#6.4|C6.2 G#5.2 D#5.4|F#5.2 D#5.2 C5.4'}];
// ---- çalgılar ----
let nz={};const noise=c=>nz.r==c.sampleRate?nz.b:(()=>{const n=c.sampleRate*2,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;nz={r:c.sampleRate,b};return b})();
const EV=(c,t,a,d,s,h,r,g)=>{const n=c.createGain(),p=n.gain;p.setValueAtTime(0,t);p.linearRampToValueAtTime(g,t+a);p.setTargetAtTime(g*s,t+a,Math.max(.01,d));p.setTargetAtTime(0,t+Math.max(a,h),r/4);return n};
// sürekli ses: osilatörler -> süzgeç -> zarf
const SU=(c,o,t,f,d,g,{w='sawtooth',det=[0],lp=2000,q=.7,a=.08,s=.85,r=.3,vib=0,vr=5.2,bp,env=0})=>{const e=EV(c,t,a,.3,s,d,r,g),end=t+d+r*1.6+.05,b=c.createBiquadFilter();b.type='lowpass';b.Q.value=q;b.frequency.setValueAtTime(lp*(env?.35:1),t);if(env)b.frequency.linearRampToValueAtTime(lp,t+env);let L;if(vib){L=c.createOscillator();const lg=c.createGain();L.frequency.value=vr;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(vib,t+Math.min(.5,d*.6));L.connect(lg);L.start(t);L.stop(end);L=lg}
  for(const x of det){const s=c.createOscillator();s.type=w;s.frequency.value=f;s.detune.value=x;L?.connect(s.detune);s.connect(b);s.start(t);s.stop(end)}
  if(bp)for(const[F,Q,k]of bp){const x=c.createBiquadFilter(),y=c.createGain();x.type='bandpass';x.frequency.value=F;x.Q.value=Q;y.gain.value=k;b.connect(x).connect(y).connect(e)}else b.connect(e);e.connect(o)};
// vurmalı/çekmeli ses: kısmi sesler ayrı söner
const PL=(c,o,t,f,g,P)=>{for(const[m,k,r,w]of P){const s=c.createOscillator(),e=c.createGain();s.type=w||'sine';s.frequency.value=f*m;if(f*m>c.sampleRate*.45)continue;e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g*k,t+.004);e.gain.exponentialRampToValueAtTime(g*k*.001,t+r);s.connect(e).connect(o);s.start(t);s.stop(t+r+.02)}};
const NO=(c,o,t,f,q,r,g,ty='bandpass',a=.002)=>{const s=c.createBufferSource(),b=c.createBiquadFilter(),e=c.createGain();s.buffer=noise(c);s.loop=true;b.type=ty;b.frequency.value=f;b.Q.value=q;e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+a);e.gain.exponentialRampToValueAtTime(g*.001,t+a+r);s.connect(b).connect(e).connect(o);s.start(t,Math.random());s.stop(t+a+r+.02)};
const TH=(c,o,t,f,f2,r,g)=>{const s=c.createOscillator(),e=c.createGain();s.frequency.setValueAtTime(f,t);s.frequency.exponentialRampToValueAtTime(f2,t+r*.5);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+.004);e.gain.exponentialRampToValueAtTime(g*.001,t+r);s.connect(e).connect(o);s.start(t);s.stop(t+r+.02)};
const I={
 flute:(c,o,t,f,d,g)=>{SU(c,o,t,f,d,g*.9,{w:'triangle',lp:f*3.2,a:.07,r:.25,vib:14});NO(c,o,t,f*2,3,Math.max(.12,d*.5),g*.05,'bandpass',.03)},
 ney:(c,o,t,f,d,g)=>{SU(c,o,t,f,d,g*.85,{w:'triangle',lp:f*4,a:.1,r:.25,vib:26,vr:5.6});NO(c,o,t,f*1.5,1.5,Math.max(.2,d*.8),g*.11,'bandpass',.05)},
 strings:(c,o,t,f,d,g)=>SU(c,o,t,f,d,g*.34,{det:[-9,0,8],lp:Math.min(5200,f*5),a:.13,r:.45,vib:9}),
 violin:(c,o,t,f,d,g)=>SU(c,o,t,f,d,g*.6,{det:[0,4],lp:f*5,a:.09,r:.3,vib:20,vr:5.9,bp:[[f<500?480:900,1.2,.9],[2400,1.4,.6],[f,.8,.9]]}),
 brass:(c,o,t,f,d,g)=>SU(c,o,t,f,d,g*.42,{det:[-5,5,-1200],lp:Math.min(3600,f*4.5),q:1.1,a:.05,env:.11,s:.8,r:.22}),
 reed:(c,o,t,f,d,g)=>SU(c,o,t,f,d,g*.5,{w:'square',lp:f*4,a:.05,r:.18,vib:10,s:.8}),
 square:(c,o,t,f,d,g)=>SU(c,o,t,f,d*.92,g*.38,{w:'square',det:[-6,6],lp:2600,a:.012,r:.16,s:.6}),
 organ:(c,o,t,f,d,g)=>{for(const[m,k]of[[.5,.5],[1,.8],[2,.45],[3,.22],[4,.2]])SU(c,o,t,f*m,d*.97,g*.42*k,{w:'sine',lp:9000,a:.02,r:.14,s:1})},
 organ2:(c,o,t,f,d,g)=>{for(const[m,k]of[[1,.8],[2,.35],[4,.12]])SU(c,o,t,f*m,d,g*.4*k,{w:'sine',lp:9000,a:.015,r:.15,s:1})},
 accordion:(c,o,t,f,d,g)=>SU(c,o,t,f,d*.95,g*.26,{w:'square',det:[-13,0,12],lp:3400,a:.045,r:.12,s:.9}),
 voice:(c,o,t,f,d,g)=>SU(c,o,t,f,d,g*1.1,{det:[-8,7],lp:5000,a:.14,r:.4,vib:18,bp:[[650,4,1],[1080,6,.6],[2650,8,.25],[f,1.4,.5]]}),
 celesta:(c,o,t,f,d,g)=>PL(c,o,t,f,g,[[1,.8,1.5],[4,.16,.5],[2,.12,.9]]),
 musicbox:(c,o,t,f,d,g)=>PL(c,o,t,f,g,[[1,.8,1.9],[2.01,.18,1],[5.4,.16,.28],[3,.08,.6]]),
 kalimba:(c,o,t,f,d,g)=>PL(c,o,t,f,g*1.15,[[1,.9,.95],[2.9,.14,.16],[5.2,.12,.1],[2,.1,.4]]),
 dulcimer:(c,o,t,f,d,g)=>PL(c,o,t,f,g,[[1,.5,1.4,'triangle'],[1.004,.4,1.2,'triangle'],[2,.24,.8],[3,.16,.5],[4.02,.12,.35]]),
 oud:(c,o,t,f,d,g)=>{PL(c,o,t,f,g,[[1,.55,1.1,'sawtooth'],[.5,.22,1,'triangle'],[2,.2,.5],[3,.12,.25]].map((x,i)=>i?x:[1,.5,.8,'triangle']));NO(c,o,t,f*3,2,.04,g*.35)},
 oud2:(c,o,t,f,d,g)=>PL(c,o,t,f,g,[[1,.6,.5,'triangle'],[2,.18,.25]]),
 pizz:(c,o,t,f,d,g)=>PL(c,o,t,f,g,[[1,.75,.42,'triangle'],[2,.25,.2],[3,.1,.1]]),
 bubble:(c,o,t,f,d,g)=>TH(c,o,t,f*.8,f*1.25,.22,g*.8),
 blip:(c,o,t,f,d,g)=>SU(c,o,t,f,.05,g*.32,{w:'square',lp:2200,a:.004,r:.12}),
 spicc:(c,o,t,f,d,g)=>SU(c,o,t,f,.06,g*.5,{det:[-7,7],lp:2400,a:.012,r:.14}),
 growl:(c,o,t,f,d,g)=>SU(c,o,t,f/2,.09,g*.8,{det:[-10,10],lp:520,q:3,a:.008,r:.16})};
const PAD={glass:[['sine','triangle'],.10,2400],dark:[['sawtooth'],.075,620],choir:[['sawtooth'],.24,3000,[[560,3,1],[980,5,.55],[2500,8,.18]]],strings2:[['sawtooth'],.06,1500],drone:[['sawtooth'],.05,900]};
const D={kick:(c,o,t)=>TH(c,o,t,140,44,.3,.75),taiko:(c,o,t)=>{TH(c,o,t,120,48,.55,.8);NO(c,o,t,420,.8,.09,.3)},frame:(c,o,t)=>{TH(c,o,t,165,78,.3,.55);NO(c,o,t,900,.9,.05,.13)},darbuka:(c,o,t)=>{PL(c,o,t,420,.16,[[1,1,.12],[1.6,.6,.08]]);NO(c,o,t,2600,1.2,.05,.24)},snare:(c,o,t)=>{NO(c,o,t,1900,.6,.16,.36);TH(c,o,t,210,150,.1,.25)},hat:(c,o,t)=>NO(c,o,t,8200,.8,.04,.10,'highpass'),shaker:(c,o,t)=>NO(c,o,t,6200,1.3,.06,.10,'bandpass',.018),tick:(c,o,t)=>NO(c,o,t,3800,9,.03,.35),wood:(c,o,t)=>PL(c,o,t,780,.20,[[1,1,.07],[2.4,.4,.04]]),anvil:(c,o,t)=>PL(c,o,t,1180,.09,[[1,1,.55],[1.52,.8,.4],[2.71,.6,.3],[4.1,.4,.15]]),church:(c,o,t)=>PL(c,o,t,146.8,.16,[[1,1,3.4],[2,.7,2.6],[2.4,.6,2],[3,.4,1.4],[4.2,.3,.9]])};
export const barLen=s=>s.e*30/s.bpm;export const songLen=s=>barLen(s)*16;
const rest=()=>new Promise(r=>setTimeout(r));
// Parçayı sırayla, kare bütçesini aşmadan kur; sonra ses iş parçacığında seslendir
export async function render(i){const S=SONGS[i],T=barLen(S),L=T*16,E8=30/S.bpm,TAIL=3.5,OC=window.OfflineAudioContext||window.webkitOfflineAudioContext;let c;const sr=44100;c=new OC(2,Math.ceil((L+TAIL)*sr),sr);
  const out=c.createGain();out.connect(c.destination);const bus=(g,p,send=0)=>{const n=c.createGain();n.gain.value=g;let q=n;if(c.createStereoPanner){q=c.createStereoPanner();q.pan.value=p;n.connect(q)}q.connect(out);if(send){const s=c.createGain();s.gain.value=send;n.connect(s).connect(dl)}return n};
  const dl=c.createDelay(1.5),fb=c.createGain(),df=c.createBiquadFilter();dl.delayTime.value=E8*3>1.4?E8*2:E8*3;fb.gain.value=.34;df.type='lowpass';df.frequency.value=2600;dl.connect(df).connect(fb).connect(dl);df.connect(out);
  const lead=bus(.34,.06,.30),arp=bus(.20,-.34,.22),pad=bus(1,0),bass=bus(.42,0),drum=bus(.36,.12),hi=bus(.36,.3);
  const ch=S.ch.split(' ').map(chord),M=parse(S.m),ap=S.arp[1],bs=S.bs.split(' ').map(x=>x.split(':').map(Number));let k=performance.now();const breathe=async()=>{if(performance.now()-k>4){await rest();k=performance.now()}};
  for(let b=0;b<16;b++){const t=b*T,C=ch[b],B=b>7,r0=C.r+(C.r>6?36:48);let x=t;
    for(const n of M[b]){const d=n.d*E8;if(n.n!=null)I[B?S.ld2:S.ld](c,lead,x+.004,hz(n.n),d*.96,B?1:.94);x+=d;await breathe()}
    // eşlik: B bölümünde ve her dördüncü ölçüde yoğunlaşır
    for(let s=0;s<ap.length;s++){const a=ap[s];if(a=='.')continue;const p=C.t[a%3]+12*(a/3|0)+r0+12;I[S.arp[0]](c,arp,t+s*E8/2,hz(p),E8*.8,(s%4?.75:1)*(B?1:.85));await breathe()}
    const[w,pg,lp,bp]=PAD[S.pad];for(const q of S.pad=='drone'?[0,7]:C.t)for(let j=0;j<w.length;j++)SU(c,pad,t,hz(r0+(q>6?q:q+12)),T*.98,pg/w.length,{w:w[j],det:w[j]=='sawtooth'?[-8,8]:[0],lp,a:T*.22,r:.9,s:1,bp});await breathe();
    for(const[s,d]of bs){const f=hz(C.r+(C.r>3?24:36));SU(c,bass,t+s*E8,f,d*E8*.9,.7,{w:'triangle',lp:700,a:.015,r:.12});SU(c,bass,t+s*E8,f,d*E8*.9,.16,{lp:380,a:.015,r:.12})}
    if(b>1||i==2||i==10)for(const n in S.dr){const P=S.dr[n];for(let s=0;s<P.length;s++)if(P[s]=='x')D[n](c,['taiko','kick','frame'].includes(n)?drum:hi,t+s*E8/2);await breathe()}}
  const R=await new Promise((ok,no)=>{c.oncomplete=e=>ok(e.renderedBuffer);const p=c.startRendering();p?.then?.(ok,no)});
  // döngü eki: kuyruğu başa katla; tüm parçaları aynı ses yüksekliğine getir
  const n=Math.round(L*R.sampleRate),X=[0,1].map(h=>R.getChannelData(h));let e=0,pk=0;for(const d of X){for(let j=n;j<d.length;j++)d[j-n]+=d[j];await rest()}
  for(const d of X)for(let a=0;a<n;a+=2e5|0){const z=Math.min(n,a+2e5);for(let j=a;j<z;j++){const v=d[j];e+=v*v;if(v>pk)pk=v;else if(-v>pk)pk=-v}await rest()}
  const g=Math.min(.16/Math.sqrt(e/n/2),.95/pk);return{buf:R,len:n/R.sampleRate,g,rms:Math.sqrt(e/n/2),pk,bpm:S.bpm,e:S.e,root:hz(ch[0].r+36)}}

// Dosya düzeni: [tık .05 sn][sessizlik][döngünün sonu][döngü][döngünün başı]. Tık, kod çözücünün eklediği gecikmeyi ölçmek içindir.
export async function encode(i){const r=await render(i),sr=44100,n=Math.round(r.len*sr),pre=PRE*sr,N=n+pre+Math.round(.5*sr),X=[0,1].map(h=>{const d=r.buf.getChannelData(h),o=new Float32Array(N);for(let j=Math.round(.2*sr);j<N;j++)o[j]=d[((j-pre)%n+n)%n]*r.g;for(let j=0;j<24;j++)o[Math.round(CLICK*sr)+j]=.9*Math.cos(j*.5)*(1-j/24);return o});
  const out=[];let err;const E=new AudioEncoder({output:c=>{const b=new Uint8Array(c.byteLength);c.copyTo(b);out.push(b)},error:e=>err=e});E.configure({codec:'mp4a.40.2',sampleRate:sr,numberOfChannels:2,bitrate:96000,aac:{format:'adts'}});
  for(let a=0;a<N;a+=4410){const m=Math.min(4410,N-a),d=new Float32Array(m*2);d.set(X[0].subarray(a,a+m));d.set(X[1].subarray(a,a+m),m);const f=new AudioData({format:'f32-planar',sampleRate:sr,numberOfFrames:m,numberOfChannels:2,timestamp:Math.round(a/sr*1e6),data:d});E.encode(f);f.close()}await E.flush();E.close();if(err)throw err;return{blob:new Blob(out,{type:'audio/aac'}),info:{len:+(n/sr).toFixed(6),bpm:r.bpm,e:r.e,root:+r.root.toFixed(2)},X}}
export async function bake(from=0,put=(p,b)=>fetch(p,{method:'PUT',body:b})){const T=[];for(let i=from;i<SONGS.length;i++){const r=await encode(i);await put(`/assets/music/${i}.aac`,r.blob);T.push({...r.info,kb:r.blob.size>>10})}return T}
