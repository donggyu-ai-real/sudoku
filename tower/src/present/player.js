/* 위의 것을 하나로 잇는다: 사건 → 감독 → 무대 모형 → 렌더러, 소리는 따로.
   audio: {play(id,{gain}), music(id,{ms})} — 없어도 된다. 렌더러나 소리가 실패해도 게임은 계속된다. */
import { createDirector } from "./director.js";
import { createStage } from "./stage.js";
import { checkRenderer } from "./contract.js";
export function createPresenter({ rules, actors, renderer, audio = null, now, reducedMotion = false, onError = () => { } }) {
  checkRenderer(renderer); const dir = createDirector({ rules, now }), stage = createStage({ actors, reducedMotion }); let last = now(), dead = false; const safe = f => { try { f(); } catch (e) { onError(e); } };
  dir.onCue(c => { if (c.do === "sound") return audio && safe(() => audio.play(c.id, { gain: c.gain ?? 1 })); if (c.do === "music") return audio && safe(() => audio.music(c.id, { ms: c.ms || 0 })); stage.apply(c); });
  return { handle: ev => safe(() => dir.handle(ev)), /** 한 장면 그리기. 탭을 오래 떠났다 와도 한 번에 0.1초까지만 움직인다 */ frame() { if (dead) return; const t = now(), dt = Math.max(0, Math.min(100, t - last)); last = t; dir.tick(); stage.advance(dt); safe(() => renderer.draw(stage.model)); }, get model() { return stage.model; }, get stats() { return dir.stats; }, setReducedMotion: v => stage.reducedMotion(v), clear: () => dir.clear(), destroy() { dead = true; dir.clear(); safe(() => renderer.destroy()); } };
}
/** 그리지 않고 적기만 하는 렌더러. 검사용이자 새 렌더러의 최소 예 */
export function recorderRenderer() { const frames = []; return { frames, mount() { }, draw(m) { frames.push(m); }, resize() { }, destroy() { frames.length = 0; } }; }
