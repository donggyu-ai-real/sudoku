/* 수직 지도 시제품. 견본 기록만 쓰고 저장소를 건드리지 않는다. tools/dev-pages.mjs 가 묶는다 */
import { createTowerMap } from "../app/towermap.js";
const { floors, map, images } = window.__data, $ = q => document.querySelector(q), url = {}, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const art = k => url[k] ||= URL.createObjectURL(new Blob([Uint8Array.from(atob(images[k]), c => c.charCodeAt(0))], { type: "image/webp" }));
/** 견본: 1~n 층 돌파. 일곱 층마다 루미와 함께 */
export const sample = n => ({ highest: n, current: Math.min(100, n + 1), known: Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, { solo: (i + 1) % 7 !== 0, lumi: (i + 1) % 7 === 0 }])) });
const tm = createTowerMap({ host: $("#map"), floors, map, art, still, state: sample(12), onOpen: card }); window.tm = tm;
for (const n of [0, 3, 9, 12, 36, 75, 76, 99, 100]) $("#at").add(new Option(n ? n + "층까지 돌파" : "처음", n, false, n === 12)); $("#at").onchange = e => { $("#card").hidden = true; tm.set(sample(+e.target.value)); tm.goto(tm.state.current, 0); };
const win = lumi => { const s = tm.state; if (tm.busy || s.highest >= 100) return; $("#card").hidden = true; tm.advance({ highest: s.current, current: Math.min(100, s.current + 1), known: { ...s.known, [s.current]: { solo: !lumi, lumi } } }); }; $("#win").onclick = () => win(false); $("#lumi").onclick = () => win(true);
function card(no, q) { const f = floors[no - 1], box = $("#card"); box.innerHTML = `<h2>${no}층　${f.name}</h2><p>${f.boss ? `관문 · ${f.need}승 선취` : "한 판 승부"}</p><p>${q.cleared ? `<b>${q.solo ? "단독 돌파" : "루미와 돌파"}</b><br>(견본) 3회 도전 · 1승 2패` : "아직 돌파하지 않은 층"}</p><button data-k="go">${q.cleared ? "다시 방문" : "도전하기"}</button><button data-k="x">닫기</button>`; box.hidden = false; box.onclick = e => { const k = e.target.dataset.k; if (k === "x") box.hidden = true; if (k === "go") e.target.textContent = "실제 게임에서는 이 층 입구가 열립니다"; }; }
