// Her bölgenin kendi parçası (assets/music, notaları tools/compose.js) ve parçalar arası geçiş.
// ---- çalar: iki parça arasında eşit güçlü geçiş (şarkı bitmeden diğeri altından girer) ----
export const FADE=5,PRE=.5,CLICK=.05;
const TRACKS=[[45.714286,84,8,73.42],[28.8,100,6,110],[32,120,8,82.41],[36.923084,104,8,65.41],[41.739138,92,8,98],[31.304354,92,6,82.41],[43.636372,88,8,73.42],[26.666667,108,6,123.47],[40,96,8,92.5],[36.923084,104,8,73.42],[29.090907,132,8,82.41],[38.4,100,8,69.3]];// [süre, tempo, ölçüdeki sekizlik, kök ses]
const load=async(c,b)=>{const r=await fetch(new URL(`../../assets/music/${b}.aac`,import.meta.url));if(!r.ok)throw Error(r.status);const a=await r.arrayBuffer(),buf=await new Promise((y,n)=>{const q=c.decodeAudioData(a,y,n);q?.catch?.(n)});
  const d=buf.getChannelData(0),m=Math.round(.18*buf.sampleRate);let k=0;for(let i=0;i<m;i++)if(Math.abs(d[i])>Math.abs(d[k]))k=i;const[len,bpm,e,root]=TRACKS[b];return{buf,len,bpm,e,root,at:k/buf.sampleRate-CLICK+PRE}};// at: ilk vuruşun dosyadaki yeri
export class Player{
  constructor(c,out){this.c=c;this.out=out;this.lib=new Map();this.decks=[];this.want=-1;this.cur=null}
  prepare(b){if(!this.lib.has(b))this.lib.set(b,load(this.c,b).catch(e=>{this.lib.delete(b);console.warn('music',b,e);return null}));return this.lib.get(b)}
  async go(b){if(this.want===b)return;this.want=b;const s=await this.prepare(b);if(this.want!==b)return;if(!s){this.want=-1;this.again=[b,this.c.currentTime+8];return}const t=this.c.currentTime+.03,first=!this.decks.length;let d=this.decks.find(d=>d.b==b);
    if(!d){const src=this.c.createBufferSource(),g=this.c.createGain();src.buffer=s.buf;src.loop=true;src.loopStart=s.at-.15;src.loopEnd=s.at-.15+s.len;src.connect(g).connect(this.out);g.gain.value=0;src.start(t,s.at);d={b,src,g,s,t0:t,f:{a:0,z:0,t,d:.01}};this.decks.push(d)}
    for(const x of this.decks)this.fade(x,x==d?1:0,t,first?1.6:FADE);this.cur=d;for(const k of[...this.lib.keys()])if(k!=b)this.lib.delete(k)}// yalnız çalan parça bellekte kalır, sıradaki yaklaşınca hazırlanır
  // eşit güç: a²+z² sabit; yarıda kesilen geçiş bulunduğu seviyeden sürer
  val(f,t){const k=Math.min(1,Math.max(0,(t-f.t)/f.d)),p=Math.sin(k*Math.PI/2)**2;return Math.sqrt(f.a*f.a+(f.z*f.z-f.a*f.a)*p)}
  fade(x,z,t,d){const f={a:this.val(x.f,t),z,t,d},p=x.g.gain,C=new Float32Array(64);for(let i=0;i<64;i++)C[i]=this.val(f,t+d*i/63);x.f=f;try{p.cancelScheduledValues(t);p.setValueCurveAtTime(C,t,d)}catch{p.cancelScheduledValues(0);p.setTargetAtTime(z,t,d/3)}}
  tick(){const t=this.c.currentTime;if(this.again&&t>this.again[1]){const b=this.again[0];this.again=null;if(this.want<0)this.go(b)}this.decks=this.decks.filter(x=>{if(x==this.cur||x.f.z||t<x.f.t+x.f.d+.1)return true;try{x.src.stop()}catch{}x.src.disconnect();x.g.disconnect();return false})}
}
