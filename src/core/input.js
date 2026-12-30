// Dokunma (kaydırma eşiğinde anında tetik), klavye ve oyun kumandası
export class Input{
  constructor(el,on){this.on=on;let sx,sy,done,t0,last=0;const T=22;
    el.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;done=false;t0=performance.now()});
    el.addEventListener('pointermove',e=>{if(sx===undefined)return;const dx=e.clientX-sx,dy=e.clientY-sy;if(Math.max(Math.abs(dx),Math.abs(dy))<T||done)return;done=true;on(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'slide':'jump'))
      // aynı dokunuşta zincir hareket
      ;setTimeout(()=>{if(sx!==undefined){sx=e.clientX;sy=e.clientY;done=false}},90)});
    const up=()=>{if(sx!==undefined&&!done){const n=performance.now();if(n-t0<220){if(n-last<320){on('flare');last=0}else last=n}}sx=undefined};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
    const K={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'jump',KeyW:'jump',Space:'jump',ArrowDown:'slide',KeyS:'slide',KeyF:'flare',KeyE:'flare',ShiftLeft:'flare',Escape:'pause',KeyP:'pause',Enter:'ok'};
    addEventListener('keydown',e=>{const a=K[e.code];if(!a||e.repeat)return;if(e.target.closest?.('input,select'))return;if(a!='ok')e.preventDefault();on(a)});this.pad=[]}
  poll(){const g=navigator.getGamepads?.()[0];if(!g)return;const b=i=>g.buttons[i]?.pressed,x=g.axes[0]||0,y=g.axes[1]||0;const n={left:b(14)||x<-.6,right:b(15)||x>.6,jump:b(12)||b(0)||y<-.7,slide:b(13)||b(1)||y>.7,flare:b(2)||b(5),pause:b(9)};for(const k in n){if(n[k]&&!this.pad[k])this.on(k);this.pad[k]=n[k]}}
}
