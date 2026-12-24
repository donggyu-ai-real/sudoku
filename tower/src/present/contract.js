/* 연출 규약. 엔진과 그림 사이의 말을 정한다. 그림이 무엇이든(스프라이트 시트, 단일 그림, 도형) 이 이름만 지키면 된다. */
/** 캐릭터 상태. 필수 네 가지만 있으면 돌아가고, 없는 상태는 FALLBACK 을 따라간다 */
export const STATES = ["idle", "think", "strike", "guard", "hurt", "stagger", "taunt", "move", "win", "lose"];
export const REQUIRED = ["idle", "strike", "win", "lose"];
export const FALLBACK = { think: "idle", guard: "idle", hurt: "idle", stagger: "hurt", taunt: "idle", move: "idle" };
/** 장면의 층. 아래에서 위 순서. 스도쿠 판과 글자는 여기 없다: 무대와 판은 따로 그린다 */
export const LAYERS = ["sky", "far", "mid", "near", "actors", "effects", "front"];
/** 연출 지시(cue). 렌더러와 소리는 이것만 받는다 */
const str = x => typeof x === "string" && x.length > 0, num = x => typeof x === "number" && Number.isFinite(x), opt = (f, x) => x === undefined || f(x);
const CUES = {
  scene: c => str(c.id) && opt(str, c.transition) && opt(num, c.ms),
  actor: c => str(c.who) && STATES.includes(c.state) && opt(x => typeof x === "boolean", c.hold),
  move: c => str(c.who) && num(c.x) && opt(num, c.ms),
  layer: c => LAYERS.includes(c.layer) && opt(num, c.offset) && opt(num, c.alpha) && opt(num, c.ms),
  effect: c => str(c.id) && opt(str, c.at) && opt(num, c.ms) && opt(num, c.power),
  sound: c => str(c.id) && opt(num, c.gain),
  music: c => (c.id === null || str(c.id)) && opt(num, c.ms),
  shake: c => num(c.power) && num(c.ms),
  wait: c => num(c.ms) && c.ms >= 0
};
export const CUE_KINDS = Object.keys(CUES);
export const validCue = c => !!c && !!CUES[c.do] && CUES[c.do](c);
/** 엔진이 내보내는 사건 이름 전체 */
export const EVENTS = ["duel.started", "duel.paused", "duel.resumed", "duel.locked", "duel.ended", "player.input", "player.progress", "rival.progress", "rival.finished", "checkpoint", "final.stretch", "lead.changed", "zone.changed", "zone.tie", "zone.majority", "time.over", "board.full", "submit.rejected",
  "floor.entered", "round.ready", "round.settled", "attempt.settled", "floor.unlocked", "tower.highest", "tower.lumi"];
/** 렌더러가 갖춰야 하는 것. 상태를 스스로 갖지 않고 무대 모형(stage.model)을 받아 그리기만 한다 */
export const RENDERER = ["mount", "draw", "resize", "destroy"];
export function checkRenderer(r) { const miss = RENDERER.filter(k => typeof r[k] !== "function"); if (miss.length) throw new TypeError("렌더러에 없는 함수: " + miss.join(", ")); return r; }
