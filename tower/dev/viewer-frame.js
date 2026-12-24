/* 검수 도구의 미리 보기 틀 안에서 도는 코드. 게임 코드 바로 뒤에 붙어 게임의 화면 함수를 그대로 부른다.
   이 틀은 출처가 없는 격리 상태이고 저장소는 메모리 흉내다(viewer.js). 실제 기록을 읽거나 쓸 길이 없다. */
(() => {
  const { createTowerMap } = __v[__v.length - 1]; let tm = null, guide = null, looping = 0;
  const reset = () => { cancelAnimationFrame(looping); if (guide) guide.remove(); guide = null; if (tm) tm.destroy(); tm = null; if (dlg.open) closeBox(); if (playing) { playing.destroy(); playing = null; } root.innerHTML = ""; };
  /** n 층까지 돌파한 것으로. lumi 에 든 층은 루미와 */
  const climb = (n, lumi = []) => { const s = repo.progress; s.floors = {}; for (let k = 1; k <= n; k++) s.floors[fid(k)] = { by: { v: { tries: 1, wins: 1, losses: 0, quits: 0, voids: 0 } }, cleared: { at: k, id: "smp:" + k, ...(lumi.includes(k) ? { lumi: 1 } : {}) }, best: null, fast: null }; tower.adopt(s); sync(); db.story.queue = []; db.story.room = Array.from({ length: n }, (_, i) => i + 1); };
  const known = n => Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, { solo: (i + 1) % 7 !== 0, lumi: (i + 1) % 7 === 0 }]));
  function guides(host) {
    guide = document.createElement("div"); guide.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:9;font:11px system-ui"; host.append(guide);
    const line = (x, y, w, h, c, s = "") => `<i style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;box-sizing:border-box;${c}">${s}</i>`;
    (function loop() { if (!playing || !guide.isConnected) return; const R = host.getBoundingClientRect(), box = e => { const r = e.getBoundingClientRect(); return [r.x - R.x, r.y - R.y, r.width, r.height]; }; let h = line(0, playing.ground, R.width, 0, "border-top:2px solid #ff3d7f", `<b style="color:#fff;background:#ff3d7f;padding:0 4px;font-style:normal">발바닥 선</b>`);
      for (const [k, w] of [[.22, "x 22"], [.5, "x 50"], [.78, "x 78"]]) h += line(R.width * k, playing.ground - 60, 0, 66, "border-left:1px dashed #ff3d7f", `<b style="color:#ff3d7f;font-style:normal;position:absolute;top:-14px;left:-10px;white-space:nowrap">${w}</b>`);
      for (const a of host.querySelectorAll(".actor:not([hidden])")) { const [x, y, w, t] = box(a); h += line(x, y, w, t, "border:1px dashed #ffe600", `<b style="background:#ffe600;color:#000;font-style:normal;padding:0 3px;white-space:nowrap">${a.dataset.who} ${a.dataset.n}번</b>`); }
      for (const a of host.querySelectorAll(".stand.on")) h += line(...box(a), "border:1px solid #2be4ff"); const t = host.querySelector(".talk:not([hidden])"); if (t) h += line(...box(t), "border:2px solid #2be4ff"); guide.innerHTML = h; looping = requestAnimationFrame(loop); })();
  }
  const DO = {
    scene({ scene, guides: on, motion = true, loud = false }) { reset(); db.quiet = !loud; mode = "viewer"; const host = document.createElement("div"); host.className = "scene"; root.append(host); playing = playScene({ host, scene, actors: lib.actors.actors, backgrounds: lib.scenes.backgrounds, art: k => art[k], still: !motion, sound: sound.play, onEnd(how) { playing = null; host.remove(); tell("end", how); } }); if (on) guides(host); },
    next() { if (playing) playing.next(); }, skip() { if (playing) playing.skip(); },
    room({ n, before }) { reset(); climb(n); mode = "viewer"; if (before !== undefined) db.story.room = Array.from({ length: before }, (_, i) => i + 1); openRoom(); },
    loot({ n, of }) { reset(); climb(n); mode = "viewer"; lobby(Math.min(100, n + 1)); of === "foe" ? foeList() : lootList(); },
    /** 결과 화면의 획득 줄과 전리품 카드 */
    gain({ n }) { reset(); climb(n); position(n); mode = "viewer"; view("done", `<div class="hero result won"><div class="poster"></div><div></div><section><div class="title">${n}층 돌파</div>${gain({ firstClear: true })}</section></div>`); garden(".poster", "won"); },
    /** 1~3층은 게임의 실제 이동 연출, 그 위는 입구가 바로 바뀐다 */
    move({ n }) { reset(); climb(n - 1); position(n); mode = "viewer"; view("done", `<div class="hero result won"><div class="poster"></div><div></div><section><div class="title">${n}층 돌파</div></section></div>`); garden(".poster", "won"); climb(n); here = n + 1; setTimeout(() => { n <= 3 ? ascend() : lobby(); }, 900); },
    map({ n, go }) { reset(); mode = "viewer"; const host = document.createElement("div"); host.style.cssText = "position:absolute;inset:0"; root.append(host); tm = createTowerMap({ host, floors: window.__map.floors, map: window.__map.map, art: k => art[k], still: still.matches, state: { highest: n, current: Math.min(100, n + 1), known: known(n) } }); if (go && n < 100) setTimeout(() => tm && tm.advance({ highest: n + 1, current: Math.min(100, n + 2), known: known(n + 1) }), 500); }
  };
  const tell = (type, x) => parent.postMessage({ from: "tower-frame", id: window.__id, type, x }, "*");
  addEventListener("message", e => { if (e.source !== parent || !e.data || !Object.hasOwn(DO, e.data.do)) return; try { DO[e.data.do](e.data); tell("done", e.data.do); } catch (x) { console.error(x); tell("error", String(x.message || x)); } });
  addEventListener("error", e => tell("error", e.message)); tell("ready");
})();
