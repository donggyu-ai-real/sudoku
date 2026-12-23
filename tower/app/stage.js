/* 연출 연결부. 엔진 사건 → rules.json → 여기. 그림은 정지 원화라서 움직이는 것은 초상과 점수줄의 짧은 강조뿐이다.
   스프라이트가 오면 actors 를 채우고 draw 에서 그리면 된다(docs/INTERFACE.md 5절). */
import { createPresenter } from "../src/present/index.js";

const SOUNDS = { start: [523, 784], key: [485], zone: [587, 740], win: [523, 659, 784, 1047], lose: [440, 330], drill: [640], on: [660] };
/** 짧은 효과음. 켜져 있을 때만 소리 장치를 연다 */
export function createSound(enabled) {
  let ac = null;
  return { music() { }, play(id) {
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
  const renderer = { mount() { }, resize() { }, destroy() { }, draw(m) { for (const e of m.effects) { if (e.key <= seen) continue; seen = e.key; if (!calm.matches && MOVES[e.id]) targets(e.at).forEach(el => el.animate(MOVES[e.id], { duration: 600, easing: "ease-out" })); } } };
  return createPresenter({ rules, actors: {}, renderer, audio, now, reducedMotion: calm.matches });
}
