// Tamamen sentezlenen ses motoru (örnek dosyası yok -> telif riski yok). 3B HRTF konumlama, mekân yankısı, uyarlanabilir müzik.
import {clamp,lerp,rng} from '../core/util.js';import {Player} from './music.js';
const buf={};
function noise(c,kind='w'){const k=kind+c.sampleRate;if(buf[k])return buf[k];const n=c.sampleRate*3,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);let a=0,p=[0,0,0];for(let i=0;i<n;i++){const w=Math.random()*2-1;if(kind=='b'){a=(a+.02*w)/1.02;d[i]=a*3.4}else if(kind=='p'){p[0]=.997*p[0]+w*.029;p[1]=.985*p[1]+w*.032;p[2]=.95*p[2]+w*.048;d[i]=(p[0]+p[1]+p[2]+w*.05)*1.6}else d[i]=w}return buf[k]=b}
// Zarf yardımcıları
const env=(c,t,a,h,r,g)=>{const n=c.createGain();n.gain.setValueAtTime(.0001,t);n.gain.linearRampToValueAtTime(g,t+a);n.gain.setValueAtTime(g,t+a+h);n.gain.exponentialRampToValueAtTime(.0001,t+a+h+r);return n};
const N=(c,o,t,{k='w',f=1000,f2,q=1,type='bandpass',a=.005,h=0,r=.2,g=1,rate=1})=>{const s=c.createBufferSource();s.buffer=noise(c,k);s.playbackRate.value=rate;const b=c.createBiquadFilter();b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+a+h+r);const e=env(c,t,a,h,r,g);s.connect(b).connect(e).connect(o);s.start(t,Math.random()*2);s.stop(t+a+h+r+.05);return e};
const O=(c,o,t,{f=200,f2,type='sine',a=.005,h=0,r=.3,g=.5,vib=0,vr=6,det=0,lp})=>{const s=c.createOscillator();s.type=type;s.detune.value=det;s.frequency.setValueAtTime(f,t);if(f2)s.frequency.exponentialRampToValueAtTime(Math.max(8,f2),t+a+h+r);if(vib){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=vr;lg.gain.value=vib;l.connect(lg).connect(s.frequency);l.start(t);l.stop(t+a+h+r+.05)}const e=env(c,t,a,h,r,g);let q=s;if(lp){const b=c.createBiquadFilter();b.type='lowpass';b.frequency.value=lp;s.connect(b);q=b}q.connect(e).connect(o);s.start(t);s.stop(t+a+h+r+.05);return e};
const R=(a,b)=>a+Math.random()*(b-a);
let VK=1;// yaratık sesinin perdesi: play/at çağrısı süresince geçerli
const formant=(c,o,t,f0,F,{r=1,g=.3,a=.1,h=.1,f2,vib=8,vr=7})=>{const vq=Math.sqrt(VK);f0*=VK;if(f2)f2*=VK;const s=c.createOscillator(),e=env(c,t,a,h,r,g);s.type='sawtooth';s.frequency.setValueAtTime(f0,t);s.frequency.exponentialRampToValueAtTime(f2||f0*.7,t+a+h+r);const l=c.createOscillator(),lg=c.createGain();l.frequency.value=vr;lg.gain.value=vib;l.connect(lg).connect(s.frequency);l.start(t);l.stop(t+a+h+r+.05);for(const[f,q,k]of F){const b=c.createBiquadFilter();b.type='bandpass';b.frequency.value=f*vq;b.Q.value=q;const m=c.createGain();m.gain.value=k;s.connect(b).connect(m).connect(e)}e.connect(o);s.start(t);s.stop(t+a+h+r+.05)};
export const SFX={
 step_metal:(c,o,t)=>{N(c,o,t,{f:R(1500,2100),q:1.4,r:.05,g:.32});O(c,o,t,{f:R(300,350),f2:260,type:'triangle',r:.15,g:.13});O(c,o,t,{f:R(1130,1260),r:.22,g:.035});O(c,o,t,{f:82,f2:48,r:.07,g:.3})},
 step_ice:(c,o,t)=>{N(c,o,t,{f:R(3200,4600),q:.8,r:.05,g:.22});N(c,o,t+.012,{f:R(5500,7500),q:3,r:.03,g:.13});O(c,o,t,{f:110,f2:62,r:.05,g:.25})},
 step_snow:(c,o,t)=>{for(let i=0;i<5;i++)N(c,o,t+i*.013+R(0,.008),{k:'w',f:R(1300,2900),q:1.1,r:.035,g:.12});N(c,o,t,{k:'b',type:'lowpass',f:360,r:.09,g:.5})},
 step_stone:(c,o,t)=>{N(c,o,t,{f:R(900,1300),q:1,r:.045,g:.34});O(c,o,t,{f:125,f2:66,r:.06,g:.36});N(c,o,t+.02,{f:3800,q:1,r:.03,g:.05})},
 step_wood:(c,o,t)=>{O(c,o,t,{f:R(160,205),f2:105,type:'triangle',r:.09,g:.5});N(c,o,t,{f:R(500,780),q:2.4,r:.06,g:.36});if(Math.random()<.13)O(c,o,t+.05,{f:R(300,420),f2:R(420,560),type:'sawtooth',r:.14,g:.02,lp:900})},
 step_dirt:(c,o,t)=>{N(c,o,t,{k:'p',f:R(420,680),q:.7,r:.085,g:.55});O(c,o,t,{f:88,f2:50,r:.07,g:.34});if(Math.random()<.3)N(c,o,t+.02,{f:3400,q:2,r:.03,g:.07})},
 step_sand:(c,o,t)=>{N(c,o,t,{k:'w',f:R(1700,2500),q:.6,a:.02,r:.1,g:.13});N(c,o,t,{k:'b',type:'lowpass',f:300,r:.08,g:.42})},
 step_tile:(c,o,t)=>{N(c,o,t,{f:R(2000,2600),q:1.6,r:.035,g:.26});O(c,o,t,{f:155,f2:84,r:.06,g:.33})},
 step_void:(c,o,t)=>{O(c,o,t,{f:R(180,260),f2:70,r:.28,g:.24});O(c,o,t,{f:R(700,900),f2:340,r:.32,g:.045});N(c,o,t,{f:900,q:3,r:.1,g:.1})},
 jump:(c,o,t)=>{N(c,o,t,{k:'p',f:500,f2:1900,q:.8,a:.03,r:.2,g:.24});formant(c,o,t,205,[[700,5,1],[1200,7,.6],[2600,8,.2]],{r:.1,g:.13,a:.015,h:.02,f2:250,vib:2})},
 land:(c,o,t)=>{O(c,o,t,{f:105,f2:38,r:.15,g:.65});N(c,o,t,{k:'p',f:700,q:.7,r:.13,g:.45})},
 slide:(c,o,t)=>{N(c,o,t,{k:'p',f:1500,f2:650,q:.9,a:.04,h:.32,r:.24,g:.36});N(c,o,t,{f:4200,q:1.2,a:.05,h:.25,r:.2,g:.07})},
 lane:(c,o,t)=>N(c,o,t,{k:'p',f:700,f2:1500,q:1,a:.03,r:.11,g:.15}),
 hit:(c,o,t)=>{O(c,o,t,{f:135,f2:32,r:.34,g:.95});N(c,o,t,{k:'p',f:900,f2:240,q:.6,r:.24,g:.8});formant(c,o,t+.03,255,[[650,5,1],[1100,7,.7],[2500,8,.25]],{r:.22,g:.24,a:.01,h:.03,f2:165,vib:5})},
 death:(c,o,t)=>{O(c,o,t,{f:90,f2:22,r:1.5,g:.95});N(c,o,t,{k:'b',type:'lowpass',f:500,f2:60,r:1.6,g:.9});formant(c,o,t+.04,330,[[720,5,1],[1250,7,.7],[2700,8,.3]],{r:.55,g:.26,a:.02,h:.14,f2:180,vib:12,vr:9})},
 fall:(c,o,t)=>{formant(c,o,t,390,[[760,5,1],[1300,7,.7],[2800,8,.3]],{r:1.1,g:.22,a:.03,h:.2,f2:190,vib:8});N(c,o,t,{k:'p',f:600,f2:2400,q:.7,a:.5,h:.3,r:.6,g:.42})},
 shard:(c,o,t,p=0)=>{const f=1174.7*Math.pow(2,[0,2,3,7,8,12][p%6]/12);O(c,o,t,{f,r:.34,g:.10});O(c,o,t,{f:f*2.76,r:.17,g:.032});O(c,o,t+.03,{f:f*1.5,r:.28,g:.04})},
 relic:(c,o,t)=>{[587,880,1174,1760].forEach((f,i)=>{O(c,o,t+i*.075,{f,r:.95,g:.12});O(c,o,t+i*.075,{f:f*2.01,r:.5,g:.03})})},
 brake:(c,o,t)=>{N(c,o,t,{f:3100,f2:1500,q:7,a:.08,h:.5,r:.7,g:.26});N(c,o,t,{k:'p',f:900,f2:320,q:1,a:.05,h:.4,r:.6,g:.3});O(c,o,t,{f:150,f2:62,type:'triangle',a:.04,r:.8,g:.16})},
 power:(c,o,t)=>{O(c,o,t,{f:220,f2:880,type:'sawtooth',a:.05,r:.5,g:.1,lp:1900});O(c,o,t,{f:330,f2:1320,a:.05,r:.6,g:.15});N(c,o,t,{f:1800,f2:6500,q:2,a:.15,r:.4,g:.09})},
 shield:(c,o,t)=>{for(let i=0;i<9;i++)O(c,o,t+R(0,.13),{f:R(1700,5400),r:R(.15,.5),g:.05});N(c,o,t,{f:4200,q:.8,r:.32,g:.45});O(c,o,t,{f:210,f2:60,r:.3,g:.5})},
 near:(c,o,t)=>N(c,o,t,{k:'p',f:1300,f2:420,q:1.1,a:.03,r:.26,g:.45}),
 crack:(c,o,t)=>{for(let i=0;i<7;i++)N(c,o,t+R(0,.3)*i/4,{f:R(1200,5200),q:R(2,6),r:R(.02,.08),g:R(.25,.6)});O(c,o,t,{f:R(170,230),f2:70,r:.25,g:.35});O(c,o,t+.05,{f:R(1500,2400),f2:R(420,700),r:.22,g:.09})},
 shatter:(c,o,t)=>{N(c,o,t,{f:3600,q:.6,r:.3,g:.8});for(let i=0;i<13;i++)O(c,o,t+R(0,.35),{f:R(1900,6800),r:R(.05,.28),g:.05});O(c,o,t,{f:95,f2:33,r:.4,g:.85})},
 boom:(c,o,t)=>{O(c,o,t,{f:78,f2:26,r:.85,g:1});N(c,o,t,{k:'b',type:'lowpass',f:900,f2:90,r:.95,g:1.1});for(let i=0;i<5;i++)N(c,o,t+R(.1,.6),{k:'p',f:R(300,900),q:1.5,r:.07,g:.26})},
 rumble:(c,o,t)=>{N(c,o,t,{k:'b',type:'lowpass',f:130,f2:250,a:.55,h:.5,r:.5,g:1.1});for(let i=0;i<10;i++)O(c,o,t+R(0,1.3),{f:R(90,190),f2:R(200,400),r:.08,g:.13})},
 geyser:(c,o,t)=>{N(c,o,t,{k:'w',type:'lowpass',f:7000,f2:1100,a:.03,h:.8,r:1.5,g:.6});N(c,o,t,{k:'b',type:'lowpass',f:420,a:.02,h:.6,r:1.3,g:1.2});O(c,o,t,{f:66,f2:30,r:.9,g:.8})},
 lava:(c,o,t)=>{N(c,o,t,{k:'b',type:'lowpass',f:640,f2:140,a:.02,h:.35,r:.95,g:1.25});O(c,o,t,{f:85,f2:29,r:.8,g:.8});for(let i=0;i<8;i++)O(c,o,t+R(0,.8),{f:R(70,140),f2:R(170,320),r:.1,g:.2})},
 charge:(c,o,t)=>{O(c,o,t,{f:90,f2:1300,type:'sawtooth',a:.9,r:.2,g:.09,lp:2400});N(c,o,t,{f:5200,q:4,a:.9,r:.2,g:.12})},
 zap:(c,o,t)=>{for(let i=0;i<8;i++)N(c,o,t+i*.032+R(0,.02),{f:R(2400,7200),q:2,r:.024,g:.5});O(c,o,t,{f:110,type:'square',r:.32,g:.08,lp:1500})},
 thunder:(c,o,t)=>{N(c,o,t,{f:3200,f2:600,q:.4,r:.2,g:.95});N(c,o,t+.03,{k:'b',type:'lowpass',f:520,f2:55,a:.02,h:.5,r:2.7,g:1.4});for(let i=0;i<6;i++)N(c,o,t+R(.2,1.7),{k:'b',type:'lowpass',f:R(120,300),a:.06,r:.45,g:.7})},
 hiss:(c,o,t)=>N(c,o,t,{f:5200,f2:3300,q:.7,a:.2,h:.7,r:.7,g:.25}),scrape:(c,o,t)=>{N(c,o,t,{k:'p',f:420,f2:820,q:3,a:.2,h:.5,r:.35,g:.6});N(c,o,t,{k:'b',type:'lowpass',f:160,a:.2,h:.4,r:.4,g:.7})},
 roll:(c,o,t)=>{for(let i=0;i<10;i++)O(c,o,t+i*.13+R(0,.03),{f:R(55,85),f2:36,r:.12,g:.55});N(c,o,t,{k:'b',type:'lowpass',f:260,a:.25,h:.85,r:.5,g:.9})},whoosh:(c,o,t)=>{N(c,o,t,{k:'p',f:260,f2:950,q:1.3,a:.35,r:.42,g:.85});O(c,o,t,{f:R(400,470),f2:360,type:'sawtooth',a:.2,r:.4,g:.02,lp:800})},
 servo:(c,o,t)=>{O(c,o,t,{f:140,f2:320,type:'sawtooth',a:.1,h:.6,r:.2,g:.09,lp:1100});N(c,o,t,{f:900,q:3,a:.1,h:.6,r:.2,g:.13})},clang:(c,o,t)=>{for(const[f,g]of[[212,.35],[531,.22],[987,.16],[1612,.1],[2570,.06]])O(c,o,t,{f:f*R(.98,1.02),r:1.2,g});N(c,o,t,{f:2600,q:.7,r:.08,g:.7})},hum:(c,o,t)=>{for(const f of[60,120,240])O(c,o,t,{f,type:'sawtooth',a:.4,h:.6,r:.6,g:.07,lp:700})},
 bell:(c,o,t)=>{for(const[k,g,r]of[[.5,.2,6],[1,.24,5],[1.19,.12,4],[1.5,.09,3.4],[2,.11,2.6],[2.74,.05,1.6],[3.76,.03,1]])O(c,o,t,{f:174*k,r,g})},
 drip:(c,o,t)=>{const f=R(900,1900);O(c,o,t,{f,f2:f*1.9,a:.004,r:.06,g:.2});O(c,o,t+.045,{f:f*1.4,f2:f*2.2,r:.05,g:.08})},groan:(c,o,t)=>{const f=R(48,80);O(c,o,t,{f,f2:f*R(.55,1.35),type:'sawtooth',a:.55,h:.35,r:1.5,g:.22,lp:290,vib:4,vr:3});N(c,o,t+.4,{k:'p',f:R(300,600),q:8,a:.2,r:.9,g:.22})},creak:(c,o,t)=>{const f=R(150,290);for(let i=0;i<9;i++)O(c,o,t+i*.055*R(.8,1.3),{f:f*(1+i*.05),type:'sawtooth',r:.045,g:.07,lp:1500})},
 chitter:(c,o,t)=>{for(let i=0;i<15;i++)N(c,o,t+i*.042+R(0,.017),{f:R(2300,4800),q:7,r:.018,g:.55});O(c,o,t,{f:720,f2:1240,type:'sawtooth',a:.1,r:.42,g:.04,lp:3000,vib:180,vr:32})},
 wail:(c,o,t)=>{formant(c,o,t,430,[[520,9,1],[1050,11,.8],[2700,12,.3]],{a:.45,h:.35,r:1.15,g:.32,f2:250,vib:16,vr:5});N(c,o,t,{f:1600,q:5,a:.5,h:.2,r:.9,g:.15})},growl:(c,o,t)=>{formant(c,o,t,66,[[290,3,1],[720,5,.8],[1500,6,.3]],{a:.08,h:.45,r:.6,g:.95,f2:42,vib:17,vr:26});N(c,o,t,{k:'b',type:'lowpass',f:380,a:.1,h:.35,r:.6,g:.5})},
 roar:(c,o,t)=>{formant(c,o,t,96,[[330,3,1],[820,4,.9],[1850,5,.45]],{a:.12,h:.75,r:1.25,g:1.15,f2:40,vib:24,vr:21});formant(c,o,t+.03,51,[[190,2,1],[430,3,.7]],{a:.15,h:.7,r:1.3,g:.9,f2:29,vib:9,vr:13});N(c,o,t,{k:'p',f:1100,f2:320,q:.6,a:.1,h:.65,r:1.2,g:.65})},
 screech:(c,o,t)=>{formant(c,o,t,690,[[1250,5,1],[2700,7,.8],[4300,8,.4]],{a:.02,h:.16,r:.5,g:.38,f2:360,vib:95,vr:41});N(c,o,t,{f:3300,f2:1900,q:2,r:.42,g:.4})},watcher:(c,o,t)=>{formant(c,o,t,46,[[170,4,1],[360,6,.6]],{a:.7,h:.6,r:1.5,g:.85,f2:38,vib:3,vr:2});N(c,o,t+.2,{k:'p',f:900,q:9,a:.6,r:1,g:.15})},
 hollow:(c,o,t)=>{formant(c,o,t,74,[[240,5,1],[610,8,.8],[2350,12,.35]],{a:.18,h:.5,r:1.6,g:.95,f2:31,vib:7,vr:11});formant(c,o,t+.1,223,[[980,9,.9],[2100,12,.5]],{a:.35,h:.35,r:1.35,g:.26,f2:148,vib:21,vr:4.5});N(c,o,t,{f:2100,f2:480,q:2.4,a:.3,h:.3,r:1.35,g:.22});O(c,o,t,{f:41,f2:26,a:.1,r:2,g:.65})},
 stomp:(c,o,t)=>{O(c,o,t,{f:66,f2:24,r:.32,g:1});N(c,o,t,{k:'p',f:360,q:.8,r:.14,g:.5});N(c,o,t+.03,{f:2900,q:3,r:.06,g:.16})},
 stinger:(c,o,t)=>{for(const f of[233,247,466,493.9])O(c,o,t,{f,type:'sawtooth',a:.7,h:.12,r:1.4,g:.05,lp:1400,vib:4,vr:6});O(c,o,t+.72,{f:49,f2:30,r:1.8,g:.7})},
 whisper:(c,o,t)=>{let x=t;for(let i=0;i<8;i++){const l=R(.05,.17);N(c,o,x,{f:R(1500,2500),f2:R(1300,3500),q:R(3,6),a:l*.4,r:l,g:R(.2,.46)});N(c,o,x+l*.5,{f:R(4600,7200),q:2,a:.02,r:.05,g:.1});x+=l+R(.03,.16)}},breath:(c,o,t,k=0)=>{N(c,o,t,{k:'p',f:1100,f2:1700,q:1.4,a:.12,r:.14,g:.055+.10*k});N(c,o,t+.3,{k:'p',f:900,f2:480,q:1.2,a:.06,r:.24,g:.075+.12*k})},heart:(c,o,t)=>{O(c,o,t,{f:62,f2:36,r:.13,g:.8});O(c,o,t+.17,{f:54,f2:32,r:.16,g:.58})},
 joint:(c,o,t)=>{for(const d of[0,.055]){N(c,o,t+d,{k:'b',type:'lowpass',f:300,r:.07,g:.8});O(c,o,t+d,{f:R(180,210),f2:120,r:.05,g:.12})}},chain:(c,o,t)=>{N(c,o,t,{k:'p',f:R(1500,1900),q:4,r:.028,g:.5});O(c,o,t,{f:R(300,340),type:'square',r:.02,g:.05,lp:1400})},
 ui:(c,o,t)=>{O(c,o,t,{f:620,r:.09,g:.09});O(c,o,t+.03,{f:930,r:.15,g:.05});N(c,o,t,{f:5200,q:2,r:.04,g:.05})},uiBack:(c,o,t)=>O(c,o,t,{f:440,f2:310,r:.14,g:.10}),unlock:(c,o,t)=>{[293.7,440,587.3,880,1174.7].forEach((f,i)=>O(c,o,t+i*.11,{f,r:1.5,g:.11}));N(c,o,t,{f:2200,f2:8200,q:1,a:.55,r:.7,g:.07})}
};
const AMB={rail:[['b',240,.8,1.1],['p',620,2.2,.30],['w',2600,3,.035]],wind:[['p',420,.7,.55],['w',1500,2.2,.05]],fall:[['w',900,.35,.5],['b',220,.5,.9]],sea:[['p',520,.5,.42],['b',160,.6,.55]],river:[['w',1300,.6,.16],['p',500,.8,.25]],lava:[['b',170,.7,1],['p',330,2,.16]],rain:[['w',4200,.4,.17],['p',1400,.6,.16]],sand:[['w',2700,.7,.15],['p',650,1,.32]]};
export class Audio{
  constructor(lite){this.lite=!!lite;this.on=false;this.vol={master:.9,music:.7,sfx:1};this.q=0;this.lyr={};this.next=0;this.bar=0;this.threat=0;this.voices=0;this.timer={}}
  start(){if(this.on){this.c.resume();return}const c=this.c=new(window.AudioContext||window.webkitAudioContext)({latencyHint:this.lite?'balanced':'interactive'});this.on=true;const G=(g,o)=>{const n=c.createGain();n.gain.value=g;n.connect(o);return n};const lim=c.createDynamicsCompressor();lim.threshold.value=-14;lim.knee.value=10;lim.ratio.value=9;lim.attack.value=.003;lim.release.value=.22;lim.connect(c.destination);
    this.master=G(this.vol.master*.8,lim);this.sfx=G(this.vol.sfx,this.master);this.amb=G(.55*this.vol.sfx,this.master);this.music=G(.8*this.vol.music,this.master);
    const lt=this.lite,ir=c.createBuffer(lt?1:2,c.sampleRate*(lt?1.3:3.4),c.sampleRate);for(let ch=0;ch<ir.numberOfChannels;ch++){const d=ir.getChannelData(ch);let lp=0;for(let i=0;i<d.length;i++){const t=i/c.sampleRate;const w=(Math.random()*2-1)*Math.exp(-t*(lt?3.2:2.1));lp+=(w-lp)*Math.max(.08,.75-t*.28);d[i]=lp*(t<.012?t/.012:1)}for(const e of[.019,.031,.047,.071,.103])d[e*c.sampleRate*(1+ch*.07)|0]+=.5}
    const cv=c.createConvolver();cv.buffer=ir;this.rev=G(0,cv);const rg=G(.9,this.master);cv.connect(rg);this.sfx.connect(this.rev);this.amb.connect(this.rev);if(!lt){const mr=G(.3,cv);this.music.connect(mr)}
    for(const k in AMB)this.lyr[k]=G(0,this.amb);this.bakeAll();
    this.buildMusic(G)}
  // Ortam sesleri bir kez hesaplanıp döngü olarak çalınır. Canlı hesap (sürekli oynayan süzgeçler) ses iş parçacığını her ayarda yoruyordu: telefonda oyunu kastıran yük
  async bakeAll(){for(const k in AMB)try{const s=this.c.createBufferSource();s.buffer=await this.bake(k);s.loop=true;s.connect(this.lyr[k]);s.start()}catch(e){console.warn('amb',k,e)}}
  async bake(k){const sr=this.c.sampleRate,len=9,fd=1,o=new OfflineAudioContext(1,sr*(len+fd),sr);for(const[n,f,q,v]of AMB[k]){const s=o.createBufferSource();s.buffer=noise(o,n);s.loop=true;s.playbackRate.value=R(.85,1.1);const b=o.createBiquadFilter();b.type=n=='b'?'lowpass':'bandpass';b.frequency.value=f;b.Q.value=q;const l=o.createOscillator(),lg=o.createGain(),g=o.createGain();l.frequency.value=R(.08,.2);lg.gain.value=f*(k=='wind'?.45:.12);g.gain.value=v;l.connect(lg).connect(b.frequency);l.start();s.connect(b).connect(g).connect(o.destination);s.start(0,Math.random()*2)}
    // kuyruk başa eşit güçle bindirilir: döngüde ek yeri duyulmaz
    const d=(await o.startRendering()).getChannelData(0),N=sr*len,M=sr*fd,r=this.c.createBuffer(1,N,sr),x=r.getChannelData(0);x.set(d.subarray(0,N));for(let i=0;i<M;i++){const t=i/M*Math.PI/2;x[i]=d[i]*Math.sin(t)+d[N+i]*Math.cos(t)}return r}
  buildMusic(G){this.per=G(0,G(.62,this.music));this.pl=new Player(this.c,this.music);if(this.b!==undefined)this.pl.go(this.b)}
  // bölge değişince o bölgenin parçasına yumuşak geçiş; prepare sıradaki parçayı önceden hazırlar
  setBiome(b){this.b=b;if(this.on)this.pl.go(b)}
  prepare(b){if(this.on&&this.pl.cur?.b!==b)this.pl.prepare(b)}
  setVol(){if(!this.on)return;const t=this.c.currentTime;this.master.gain.setTargetAtTime(this.vol.master*.8,t,.05);this.sfx.gain.setTargetAtTime(this.vol.sfx,t,.05);this.amb.gain.setTargetAtTime(.55*this.vol.sfx,t,.05);this.music.gain.setTargetAtTime(.8*this.vol.music,t,.05)}
  play(n,arg,g=1,vk=1){if(!this.on||this.c.state!='running')return;const o=this.c.createGain();o.gain.value=g;o.connect(this.sfx);VK=vk;SFX[n]?.(this.c,o,this.c.currentTime+.002,arg);VK=1;setTimeout(()=>o.disconnect(),7000)}
  at(n,p,g=1,vk=1){if(!this.on||this.c.state!='running'||this.voices>16)return;const c=this.c,P=c.createPanner();P.panningModel=this.lite?'equalpower':'HRTF';P.distanceModel='inverse';P.refDistance=7;P.rolloffFactor=1.05;P.maxDistance=160;P.positionX.value=p[0];P.positionY.value=p[1];P.positionZ.value=p[2];const o=c.createGain();o.gain.value=g*1.5;o.connect(P).connect(this.sfx);this.voices++;VK=vk;SFX[n]?.(c,o,c.currentTime+.002);VK=1;setTimeout(()=>{o.disconnect();P.disconnect();this.voices--},4200)}
  whisper(){if(!this.on)return;const a=Math.random()*6.28,l=this.lp||[0,0,0];this.at('whisper',[l[0]+Math.cos(a)*2,l[1],l[2]+Math.sin(a)*2+1],.55)}
  cut(s=1.4){if(!this.on)return;const t=this.c.currentTime;this.music.gain.cancelScheduledValues(t);this.music.gain.setTargetAtTime(.0001,t,.03);this.music.gain.setTargetAtTime(.8*this.vol.music,t+s,.6)}
  duck(k){if(this.on)this.master.gain.setTargetAtTime(this.vol.master*.8*k,this.c.currentTime,.1)}
  listen(cam){if(!this.on)return;const l=this.c.listener,p=cam.position,e=cam.matrixWorld.elements;this.lp=[p.x,p.y,p.z];if(l.positionX){l.positionX.value=p.x;l.positionY.value=p.y;l.positionZ.value=p.z;l.forwardX.value=-e[8];l.forwardY.value=-e[9];l.forwardZ.value=-e[10];l.upX.value=e[4];l.upY.value=e[5];l.upZ.value=e[6]}else{l.setPosition(p.x,p.y,p.z);l.setOrientation(-e[8],-e[9],-e[10],e[4],e[5],e[6])}}
  // Ortam + müzik güncellemesi
  update(dt,{snd={},speed=0,rail=0,climb=0,threat=0,play=0,lamp}){if(!this.on||this.c.state!='running')return;const c=this.c,t=c.currentTime;this.threat+=(threat-this.threat)*Math.min(1,dt*2);if((this.ut=(this.ut||0)-dt)<0){this.ut=.1;for(const k in this.lyr)this.lyr[k].gain.setTargetAtTime(k=='rail'?rail*rail*(snd.room?1.1:.85):(snd[k]||0)*(k=='wind'?.75+speed*.022:1)+(k=='wind'?rail*rail*.45:0),t,k=='rail'?.18:.7);this.rev.gain.setTargetAtTime(.06+(snd.room||0)*.85,t,.5);this.pl.tick();this.per.gain.setTargetAtTime(play?.12+this.threat*.95:0,t,.4)}
    // ray ekleri hızla sıklaşır; tırmanışta zincir tıkırtısı
    if(rail>.05&&(this.jt=(this.jt||0)-dt*speed)<0){this.jt=12;this.play('joint',0,.35+rail*.5)}
    if(climb>.22&&rail>0&&(this.ct=(this.ct||0)-dt)<0){this.ct=.105;this.play('chain',0,.55)}
    // rastgele çevre olayları
    const l=this.lp||[0,0,0],ev=(k,n,a,b,d=16)=>{if(!snd[k])return;this.timer[k]=(this.timer[k]??R(a*.3,b*.5))-dt*snd[k];if(this.timer[k]<0){this.timer[k]=R(a,b);const q=R(0,6.28);this.at(n,[l[0]+Math.cos(q)*d,l[1]+R(0,8),l[2]-R(2,d*1.6)],1)}};
    ev('drip','drip',.35,1.5,6);ev('crack','groan',4,11,30);ev('creak','creak',3,8,12);ev('bell','bell',9,18,60);ev('insects','chitter',5,12,24);ev('bubble','drip',.4,1.3,9);ev('spark','zap',3,8,10);ev('whisper','whisper',5,11,5);ev('thunder','groan',6,14,50);
    // nabız
    if(play&&this.threat>.35){this.hb=(this.hb||0)-dt;if(this.hb<0){this.hb=lerp(1,.5,this.threat);this.play('heart',0,.35+this.threat*.5)}}
    // tehlike katmanı: çalan parçanın temposuna ve tonuna kilitli vurmalılar
    const D=this.pl.cur;if(!D||!play)return;const sp=30/D.s.bpm,n8=D.s.e,rt=D.s.root;if(this.pd!==D||this.next<t){this.pd=D;this.bar=Math.ceil((t+.02-D.t0)/sp);this.next=D.t0+this.bar*sp}while(this.next<t+.18){const i=this.bar%(n8*2),T=this.next;
      if(this.threat>.12){if(i%n8==0)O(c,this.per,T,{f:rt*1.05,f2:rt*.42,r:.5,g:.85});if(i%n8==3||i%n8==n8-2){if(this.threat>.25)O(c,this.per,T,{f:rt*1.6,f2:rt*.8,r:.18,g:.42})}if(i%2==1&&this.threat>.45)N(c,this.per,T,{f:5200,q:1.5,r:.045,g:.17});if(this.threat>.6)O(c,this.per,T,{f:rt*(i%4==2?1.06:1),type:'sawtooth',r:sp*.85,g:.16,lp:520})}
      this.next+=sp;this.bar++}}
}
