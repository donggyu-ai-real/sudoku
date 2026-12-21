/* 효과음 (v41 이식, 브라우저에서 직접 합성). 설정의 '소리'가 꺼졌거나 회사 모드면 내지 않는다.
   실전·비무에서는 맞고 틀림과 상관없이 같은 소리를 낸다(정답이 소리로 새지 않게). */
var SFX=(function(){
  "use strict";
  const AU={c:null};
  function ac(){
    const o=window.LEG?LEG.opts:{}; if (!o.sound||o.office) return null;
    try{ AU.c=AU.c||new (window.AudioContext||window.webkitAudioContext)(); if (AU.c.state==="suspended") AU.c.resume(); return AU.c; }catch(e){ return null; }
  }
  function tone(f,dur,type,vol,when){
    const c=ac(); if (!c) return; const t=c.currentTime+(when||0), o=c.createOscillator(), g=c.createGain();
    o.type=type||"sine"; o.frequency.setValueAtTime(f,t); g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(vol||.12,t+.012); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t+dur+.05);
  }
  function noise(dur,vol,freq,when){
    const c=ac(); if (!c) return; const t=c.currentTime+(when||0), n=Math.max(1,Math.floor(c.sampleRate*dur)), b=c.createBuffer(1,n,c.sampleRate), d=b.getChannelData(0);
    for (let k=0;k<n;k++) d[k]=(Math.random()*2-1)*Math.pow(1-k/n,2);
    const s=c.createBufferSource(); s.buffer=b; const f=c.createBiquadFilter(); f.type="bandpass"; f.frequency.value=freq||3000; f.Q.value=.9; const g=c.createGain(); g.gain.value=vol||.15;
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t);
  }
  return {
    write(){ noise(.06,.22,4200); noise(.05,.12,2600,.045); },
    note(){ noise(.035,.12,5600); },
    wrong(){ tone(150,.22,"triangle",.18); tone(118,.28,"triangle",.12,.06); },
    line(){ tone(784,.28,"sine",.07); tone(1175,.38,"sine",.055,.07); },
    win(){ [523,659,784,1047,1319].forEach((f,k)=>tone(f,.55,"sine",.07,k*.09)); },
    stamp(){ tone(85,.3,"sine",.32); noise(.14,.3,700); noise(.08,.15,1800,.02); }
  };
})();
