/* 무대 모형. 지시를 받아 지금 무엇이 어디에 어떤 모습으로 있는지 계산한다. 화면은 모른다.
   DOM·Canvas·PixiJS 렌더러는 model 을 그리기만 하면 되므로, 기술을 바꿔도 여기부터 위는 그대로다.
   actors 정의: {id: {x, facing, sheet, states: {idle:{frames:[0,1], fps:4, loop:true}, strike:{frames:[2,3], fps:12, next:"idle"}}}}
   fps 0 이거나 움직임 줄이기면 첫 장면에 머문다. */
import { STATES, REQUIRED, FALLBACK, LAYERS } from "./contract.js";
const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
/** 정의 검사 → 빠진 필수 상태·잘못된 이름 */
export function checkActor(def) { const e = []; for (const s of REQUIRED) if (!def.states || !def.states[s]) e.push("missing:" + s); for (const [k, v] of Object.entries(def.states || {})) { if (!STATES.includes(k)) e.push("unknown:" + k); if (!Array.isArray(v.frames) || !v.frames.length) e.push("frames:" + k); if (v.next && !(def.states[v.next])) e.push("next:" + k); if (!v.loop && !v.next && !["win", "lose"].includes(k)) e.push("no-exit:" + k); } return e; }
export function createStage({ actors, reducedMotion = false }) {
  for (const [id, d] of Object.entries(actors)) { const e = checkActor(d); if (e.length) throw new TypeError("캐릭터 " + id + ": " + e.join(", ")); }
  const resolve = (d, s) => { let k = s; while (!d.states[k]) k = FALLBACK[k] || "idle"; return k; };
  const A = Object.fromEntries(Object.entries(actors).map(([id, d]) => [id, { id, sheet: d.sheet || id, facing: d.facing || 1, state: "idle", t: 0, frame: d.states.idle.frames[0], x: d.x || 0, from: d.x || 0, to: d.x || 0, mt: 0, ms: 0, held: false }]));
  const L = Object.fromEntries(LAYERS.map(k => [k, { offset: 0, alpha: 1 }])); let scene = { id: null, prev: null, transition: "cut", t: 0, ms: 0, p: 1 }, fx = [], shake = { power: 0, t: 0, ms: 0 }, n = 0;
  const go = (a, d, s, hold) => { a.state = resolve(d, s); a.t = 0; a.held = !!hold; a.frame = d.states[a.state].frames[0]; };
  return {
    reducedMotion(v) { reducedMotion = v; },
    apply(c) {
      if (c.do === "actor") { const a = A[c.who]; if (!a || (a.held && !c.hold)) return; go(a, actors[c.who], c.state, c.hold); }
      else if (c.do === "move") { const a = A[c.who]; if (!a) return; a.from = a.x; a.to = c.x; a.mt = 0; a.ms = reducedMotion ? 0 : c.ms || 0; if (!a.ms) a.x = c.x; }
      else if (c.do === "scene") { scene = { id: c.id, prev: scene.id, transition: c.transition || "cut", t: 0, ms: reducedMotion ? 0 : c.ms || 0, p: 0 }; if (!scene.ms) scene.p = 1; fx = []; for (const id in A) { go(A[id], actors[id], "idle"); A[id].x = A[id].from = A[id].to = actors[id].x || 0; } }
      else if (c.do === "layer") Object.assign(L[c.layer], c.offset !== undefined ? { offset: c.offset } : {}, c.alpha !== undefined ? { alpha: c.alpha } : {});
      else if (c.do === "effect") { if (fx.length >= 32) fx.shift(); fx.push({ key: ++n, id: c.id, at: c.at || null, power: c.power ?? 1, t: 0, ms: c.ms || 400 }); }
      else if (c.do === "shake" && !reducedMotion) shake = { power: c.power, t: 0, ms: c.ms };
    },
    advance(dt) {
      for (const id in A) { const a = A[id], s = actors[id].states[a.state]; a.t += dt; const fps = reducedMotion ? 0 : s.fps || 0, k = fps ? Math.floor(a.t * fps / 1000) : 0; if (!s.loop && s.next && a.t >= (s.fps ? s.frames.length * 1000 / s.fps : s.ms || 400)) { a.held = false; go(a, actors[id], s.next); } else a.frame = s.frames[s.loop ? k % s.frames.length : Math.min(k, s.frames.length - 1)]; if (a.x !== a.to) { a.mt += dt; a.x = a.mt >= a.ms ? a.to : a.from + (a.to - a.from) * ease(a.mt / a.ms); } }
      if (scene.p < 1) { scene.t += dt; scene.p = Math.min(1, scene.t / scene.ms); } fx.forEach(f => { f.t += dt; }); fx = fx.filter(f => f.t < f.ms); if (shake.power) { shake.t += dt; if (shake.t >= shake.ms) shake = { power: 0, t: 0, ms: 0 }; }
    },
    get model() { return { scene: { ...scene }, layers: JSON.parse(JSON.stringify(L)), actors: Object.values(A).map(({ id, sheet, facing, state, frame, x }) => ({ id, sheet, facing, state, frame, x })), effects: fx.map(f => ({ key: f.key, id: f.id, at: f.at, power: f.power, p: f.t / f.ms })), shake: shake.power ? shake.power * (1 - shake.t / shake.ms) : 0 }; }
  };
}
