/* 100층 데이터를 엔진에 잇는다. 층마다 미리 고른 문제 묶음(deck)에서 도전할 때마다 다음 문제를 쓴다.
   data/ascent/floors.json: f 층, seq 판 방식, rounds 판별 상대 성향, deck {z 문제, l 난이도 묶음, k 세트의 몇째 판, end 상대가 끝내는 초} */
import { loadTower, createTower } from "../src/tower/index.js";
import { createRepo, browserStore } from "../src/save/index.js";
import { exclusive } from "./lock.js";
import { parTime } from "../src/sudoku/index.js";

export const OWNER = "ascent-01";
const LEVEL = { 1: 1, 2: 3, 3: 4, 4: 5 };
export const fid = n => "f" + String(n).padStart(3, "0");
/** k 째 판에서 turn 번째 도전이 쓸 문제 */
export const pick = (row, k, turn) => { const list = row.deck.filter(d => d.k === k); return list[turn % list.length]; };

/** 연습에 줄 문제의 turn. 다음 실전 문제를 미리 풀어 보면 단독 기록을 믿을 수 없어서, 이미 지나온 쪽으로 거슬러 가며 다음 실전 문제만 건너뛴다 */
export const practiceTurn = (tries, practiced, size) => size < 2 ? tries : tries + size - 1 - practiced % (size - 1);

/** turn 번째 도전의 층 데이터. loadTower 에 그대로 넣는다. peerNotes: 숫자를 놓으면 같은 줄·구역의 그 메모를 지운다(설정) */
export function makeData(rows, turn = 0, { peerNotes = false } = {}) {
  const raw = { schema: 1, id: "ascent", rev: 1, rivals: {}, floors: [] };
  for (const row of rows) {
    const id = fid(row.f), rival = "r" + row.f; raw.rivals[rival] = { strategy: "plain", pace: 1, tempo: [1, 1, 1], seed: row.f };
    const rounds = row.rounds.map((q, k) => {
      const d = pick(row, k, turn), level = LEVEL[d.l];
      return { mode: q.mode, level, puzzle: d.z, tune: { strategy: q.sel, tempo: q.tempo, order: q.order, seed: q.seed, pace: d.end / parTime(Array.from(d.z, Number), level) }, rules: { playOut: true, autoSubmit: false, submissions: 1, rivalProgress: q.mode === "race", rivalZones: true, ...(peerNotes ? { peerNotes } : {}) } };
    });
    raw.floors.push({ no: row.f, id, rev: 1, rival, bestOf: rounds.length, rounds, tags: ["region" + row.region], rewards: { first: [{ kind: "seal", id, n: 1 }] } });
  }
  return raw;
}

/** practiced(층 번호) → 그 층을 연습한 횟수. 연습은 도전 횟수에 남지 않아 화면이 따로 센다 */
export function setup(rows, { practiced = () => 0, peerNotes = () => false, store = browserStore() } = {}) {
  const checked = loadTower(makeData(rows)); if (!checked.ok) throw new Error(JSON.stringify(checked.errors.slice(0, 3)));
  const repo = createRepo({ store, owner: OWNER }), saved = repo.load(), no = id => +id.slice(1);
  const turn = (f, tries, practice) => practice ? practiceTurn(tries, practiced(f), rows[f - 1].deck.filter(d => d.k === 0).length) : tries;
  const tower = createTower({
    data: checked.tower, device: saved.device, progress: saved.progress, active: saved.active, save: repo.save, latest: () => { repo.refresh(); return repo.progress; },
    lumi: { start: 1, floors: rows.filter(r => r.f % 10 === 0).map(r => fid(r.f)) },
    supply(id, { tries, practice }) { const f = no(id), one = loadTower(makeData([rows[f - 1]], turn(f, tries, practice), { peerNotes: !!peerNotes() })); return one.ok ? one.tower.floor(id).rounds : null; }
  });
  repo.on(e => { if (e.type === "progress.merged" || e.type === "progress.replaced") tower.adopt(e.progress); });
  /** 지금 들어가면 k 째 판에 나올 문제. 입구에 보여 주는 값과 실제 경기가 같은 곳에서 나온다 */
  const upcoming = (f, k, practice) => pick(rows[f - 1], k, turn(f, tower.floor(fid(f)).tries, practice));
  /** 탭을 여러 개 열어도 사용권은 한 곳에서만 쓴다. run(free) 는 쓴 결과 {ok} 를 돌려준다 */
  const spend = run => exclusive("lumi@" + OWNER, free => { const r = run(free); return r && r.ok && !r.free ? r : null; });
  return { tower, repo, saved, upcoming, spend };
}
