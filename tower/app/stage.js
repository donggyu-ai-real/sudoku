/* 연출 연결부. 엔진 사건 → rules.json → 여기. 초반 정원은 garden.js가 공개 사건만 받는다. */
import { createPresenter } from "../src/present/index.js";

const SOUNDS = { rise:[392,523,659,784,1047], mew:[720,980,740], start: [523, 784], key: [485], zone: [587, 740], win: [523, 659, 784, 1047], lose: [440, 330], drill: [640], on: [660] };
/** 짧은 효과음. 켜져 있을 때만 소리 장치를 연다 */
export function createSound(enabled) {
  let ac = null;
  // 정원 주제. 8마디, 구역에 따라 이조. 경기 중에는 중지.
  let timer, bus, playing = 0;
  return { sleep() { ac?.suspend(); }, music(floor) {
    if (floor && floor === playing) { if (ac.state !== "running") ac.resume(); return; }   // 입구를 다시 그려도 처음부터 다시 틀지 않는다
    clearInterval(timer); playing = 0;
    if(bus){bus.disconnect();bus=null}
    if(!floor||!globalThis.AudioContext)return;
    ac ??= new AudioContext();ac.resume();playing=floor;
    bus=ac.createGain();bus.gain.value=.042;bus.connect(ac.destination);
    const melody=[76,0,79,81,83,0,79,0,74,76,0,71,74,0,0,0,72,76,79,0,81,0,76,0,74,0,71,0,67,0,0,0];
    let step=0;
    function note(key,len,vol){
      const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;
      o.frequency.value=440*2**((key+[0,-2,3,5,-4][Math.floor((floor-1)/10)%5]-69)/12);
      o.type=vol===1?'sine':'triangle';
      g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol,t+.028);g.gain.exponentialRampToValueAtTime(.001,t+len);
      o.connect(g);g.connect(bus);o.start();o.stop(t+len);
    }
    timer=setInterval(()=>{
      if(ac.state!=='running')return;
      if(step%4===0)note([48,55,47,50,45,52,43,50][step/4],1.8,.48);
      if(melody[step])note(melody[step],1.2,1);
      step=(step+1)%melody.length;
    },290);
  }, play(id) {
    const notes = SOUNDS[id]; if (!notes || !enabled()) return; ac ??= new AudioContext(); ac.resume();
    notes.forEach((hz, i) => { const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime + i * .115; o.frequency.value = hz; a.gain.setValueAtTime(.042, t); a.gain.exponentialRampToValueAtTime(.0001, t + .26); o.connect(a); a.connect(ac.destination); o.start(t); o.stop(t + .28); });
  } };
}
const MOVES = {
  lead: [{ transform: "none" }, { transform: "scale(1.06)", filter: "brightness(1.45)" }, { transform: "none" }],
  zone: [{ transform: "none" }, { transform: "scale(1.06)", filter: "brightness(1.45)" }, { transform: "none" }],
  stretch: [{ filter: "none" }, { filter: "brightness(1.6)" }, { filter: "none" }, { filter: "brightness(1.6)" }, { filter: "none" }]
};
MOVES.finish = MOVES.tie = MOVES.stretch;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
export function createStageView({ rules, root, audio, now }) {
  let seen = 0; const targets = at => (at === "both" ? ["player", "rival"] : [at]).flatMap(w => [...root.querySelectorAll(`[data-side="${w}"]`)]);
  const renderer = { mount() { }, resize() { }, destroy() { }, draw(m) { for (const e of m.effects) { if (e.key <= seen) continue; seen = e.key; root.querySelector(".arena.garden")?.dispatchEvent(new CustomEvent("pulse",{detail:e.at})); if (!calm.matches && MOVES[e.id]) targets(e.at).forEach(el => el.animate(MOVES[e.id], { duration: 600, easing: "ease-out" })); } } };
  return createPresenter({ rules, actors: {}, renderer, audio, now, reducedMotion: calm.matches });
}
