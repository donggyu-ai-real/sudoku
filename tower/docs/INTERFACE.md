# 인터페이스 명세서 — 화면·연출·층 데이터를 만드는 쪽

돌아가는 가장 짧은 예는 `tower/tools/quickstart.mjs`, 모든 기능을 붙인 예는 `tower/dev/harness.js` 다. 화면 코드는 재사용하지 말고 새로 만든다.

## 0. 꼭 지킬 것

1. **경기 중에 맞고 틀림을 보여 주지 않는다.** 엔진이 주지 않는다. 화면에서 `solve()` 를 불러 비교하지도 않는다. 같은 줄에 같은 숫자가 있다는 겹침 표시도 답을 알려 주는 셈이 될 수 있으니 기획에서 정한다.
2. **상대가 놓은 칸과 숫자를 보여 주지 않는다.** 개수(추월전)와 구역 주인만 안다. 다시 보기에서만 공개할 수 있다.
3. 판정은 엔진만 한다. 화면은 `duel.result()` 와 `settleRound()` 의 값을 보여 주기만 한다.
4. 엔진은 코드만 준다. 문장은 화면에서 붙인다(7절).
5. `twr1.` 밖의 저장 키를 쓰지 않는다.

## 1. 층 데이터

`loadTower(json)` → `{ok, errors:[{path, code}], tower}`. 틀린 곳을 `floors[3].rounds[0].rival` 처럼 알려 준다.

```jsonc
{
  "schema": 1, "id": "main", "rev": 1,
  "rivals": {
    "golem": { "pace": 1.1, "tempo": [0.8, 1, 1.3], "strategy": "sweep", "seed": 11 }
  },
  "floors": [{
    "id": "f001",               // 공개한 뒤 바꾸지 않는다. 기록이 여기에 붙는다
    "no": 1,                    // 층 번호. 겹치면 안 된다
    "rev": 1,                   // 층 내용을 크게 바꾸면 올린다(문제가 새로 나온다)
    "rival": "golem",
    "bestOf": 3,                // 1·3·5·7·9. 없으면 단판
    "puzzles": "new",           // "same" 이면 다시 도전해도 같은 문제
    "rounds": [ { "mode": "race", "level": 2 }, { "mode": "zone", "level": 2 } ],  // 판마다 차례로, 모자라면 처음부터 다시
    "requires": ["f000"],       // 없으면 바로 아래층
    "rewards": { "first": [{ "kind": "item", "id": "key", "n": 1 }], "repeat": [{ "kind": "coin", "id": "gold", "n": 5 }] },
    "tags": ["boss"]            // 엔진은 쓰지 않는다. 화면용
  }]
}
```

이름·대사·그림은 여기에 넣지 않고 같은 `id` 로 화면 쪽 데이터를 따로 둔다.

### 판(`rounds` 한 칸)

| 필드 | 값 |
|---|---|
| `mode` | `race` 추월전: 상대보다 먼저 맞게 끝내기 · `zone` 구역전: 3×3 구역 다섯 곳 먼저 · `clean` 정확성: 상대 시간 안에 한 번도 틀리지 않기 · `solo` 상대 없음 |
| `level` | 1 입문 · 2 보통 · 3 어려움 · 4 고수 · 5 전문가 |
| `puzzle` | 81자(빈칸 0). 없으면 만든다. 유일해가 아니면 데이터 검사에서 걸린다 |
| `rival`, `tune` | 이 판만 다른 상대, 또는 성향 일부만 바꾸기 `{"pace":0.9}` |
| `constraints` | 아래 표 |
| `goals` | 이기는 것에 더 필요한 목표. 하나라도 못 채우면 그 판은 진다(`cause:"goal"`) |
| `mid` | `true` 면 처음 3분의 1도 먼저 채워야 한다(추월전만) |
| `rules` | `submissions` 1 · `autoSubmit` false · `playOut` false · `rivalProgress` true(구역전 false) · `rivalZones` true · `timeLimit` null(초) · `peerNotes` false |

| 조건 | 뜻 |
|---|---|
| `{"k":"noNotes"}` | 메모 금지 |
| `{"k":"maxFixes","n":3}` | 고치기 3번까지 |
| `{"k":"startRows","rows":[6,7,8],"n":5}` | 처음 5수는 그 행(0부터)에만 |
| `{"k":"digitSeal","d":"auto","n":15}` | 숫자 하나는 다른 칸 15개를 채운 뒤에 |
| `{"k":"keepZones","zones":"rival","need":2}` | 구역 셋 중 둘 차지. `"player"` 면 직접 고르고, 배열이면 고정 |
| `{"k":"flawless"}` | 틀린 숫자를 한 번도 놓지 않기 |

목표: `score{min}` · `grade{min:"A"}` · `perfect` · `under{ratio}`(기준 시간의 몇 배 안) · `zones{min}`(구역전) · `margin{sec}`(추월전, 몇 초 차)

### 상대 성향

| 필드 | 뜻 |
|---|---|
| `pace` | 기준 시간의 몇 배로 푸는가. 1 이면 기준 시간, 0.8 이면 20% 빠름 |
| `tempo` | 초반·중반·후반의 상대적 느림 `[0.8,1,1.3]`, 또는 곡선 `[[0,1.6],[0.5,0.5],[1,1.2]]` |
| `strategy` | `sweep` 위에서부터 · `digit` 숫자별 · `focus` 한 구역씩 · `target` 정한 구역부터 · `plain` 쉬운 칸부터 |
| `order` | 구역 순서 0~8 (`focus`, `target`) |
| `seed` | 같은 성향이라도 다르게 두게 하는 값 |

상대는 정답표를 보지 않고 논리로 풀며, 성향과 문제가 같으면 언제나 똑같이 둔다.

## 2. 마탑

```js
const tower = createTower({ data, device, progress, active, save, latest, supply });
```

`supply(층 id, {tries, practice})` 는 선택이다. 이번 도전에 쓸 `rounds` 를 돌려주면 층 데이터 대신 쓴다(`loadTower` 를 거친 모양이어야 한다). 잘못된 값이면 `enter` 가 `rounds` 코드로 거절하고 횟수를 쓰지 않는다. 쓰는 예는 `app/floors.js`.

| 함수 | 돌려주는 것 |
|---|---|
| `floors()`, `floor(id)` | `{id, no, rival, bestOf, rounds, rewards, tags, unlocked, cleared, clearedAt, tries, wins, losses, quits, voids, best:{score,sec}, fast:{sec,score}}` |
| `summary()` | `{highest, top, cleared, wallet:{"coin/gold":15}, history:[최근 50개]}` |
| `active()` | 진행 중인 도전 `{id, floor, no, bestOf, need, round, points:[내 승, 상대 승], practice, ready, saved}` 또는 `null` |
| `enter(id, {practice})` | `ok` 또는 `locked`·`active-exists`·`no-floor`·`rounds`. 부르는 순간 도전 1회 |
| `await prepareRound({playerZones, signal})` | `{ok, spec, saved}`. 구역을 골라야 하면 `code:"need-zones"` 와 `puzzle` → 구역 3개를 골라 다시 부른다 |
| `keep(duel.snapshot())` | 진행 중 저장. 5초마다, 그리고 화면을 떠날 때 |
| `settleRound({id, round, result})` | 계속이면 `{done:false, win, points, next}`, 끝이면 `{done:true, outcome, firstClear, rewards, newBest, newFast, points}` |
| `adopt(progress)` | 합치거나 되돌린 진행 받기. `{dropped:true}` 면 하던 도전이 없어졌으니 경기 화면을 닫는다 |
| `abandon()` | 그만두기. 횟수에 남는다 |
| `voidActive()` | 엔진이 바뀌어 이어 할 수 없을 때. 승패 없이 닫는다 |

`id` 와 `round` 는 **경기를 시작할 때 적어 둔 값**을 넣는다. 두 번 누르거나 늦게 온 결과는 `stale` 로 무시된다.

`outcome`: `win`·`loss`·`quit`·`void`(사람 손으로 보기 어려운 속도, 엔진 교체).

## 3. 경기

```js
let duel;
try { duel = createDuel({ spec, now: () => performance.now(), saved }); }
catch (e) { if (e.code === "engine-mismatch") tower.voidActive(); else throw e; }
duel.on(ev => …);
saved && saved.started ? duel.resume() : duel.start();
// 장면마다 duel.tick()
```

입력은 `place(칸, 숫자)`·`erase(칸)`·`note(칸, 숫자)`·`undo()`·`submit()`·`forfeit()`·`pause()`·`resume()`. 칸은 0~80(왼쪽 위부터). 모두 `{ok, code}`.

화면을 떠나면 `pause()` 와 `keep()` 을 부른다. 멈춰 있는 동안 상대도 멈춘다. `status` 가 `paused` 이면 화면은 판의 숫자와 메모를 모두 가리고, `resume()` 뒤에 다시 보여 준다(저장본을 이어 할 때도 같다).

`view()`: 지금 보여도 되는 것 전부.

```jsonc
{ "status": "running", "mode": "race", "sec": 93, "par": 499, "limit": null,
  "puzzle": [81], "board": [81], "notes": [81],        // notes 는 비트값: n>>d&1
  "filled": 24, "total": 47, "canUndo": true, "canSubmit": false, "submissionsLeft": 1, "locked": null,
  "rival": { "filled": 9, "total": 47, "finished": false },   // 감추면 null
  "leader": "player", "zones": null,                          // 구역전은 9칸짜리 "player"|"rival"|null
  "constraints": [{ "k": "maxFixes", "n": 3, "left": 2 }] }
```

구역전에서 "player" 는 **다 채웠다**는 뜻이지 맞았다는 뜻이 아니다.

끝난 뒤:

- `result()`: `{win, cause, perfect, completed, sec, slips, rejected, zones, constraints:{ok,fails}, score:{time,acc,ind,total,grade}, implausible, …}`
- `report()`: 정답, 앞뒤 바뀐 순간(`flow.lead`), 구역을 차지한 순서(`flow.zone`), 결정적 순간 코드(`flow.key`), 오래 막힌 곳(`stuck`)
- `record()` → 저장해 두면 `openReplay(record)` 로 다시 본다: `{duration, events, at(초, {revealRival})}`

## 4. 사건

모두 `{type, …}` 이고 경기 사건에는 순번 `seq` 와 시각 `t`(초)가 있다. `at` 이 아니라 `t` 로 맞추면 배속과 다시 보기에서도 어긋나지 않는다.

| 사건 | 값 | 언제 |
|---|---|---|
| `duel.started` | mode | |
| `duel.paused`, `duel.resumed` | | |
| `player.input` | act, cell | 입력 하나마다 |
| `player.progress` | filled, total | 채운 칸 수가 바뀔 때 |
| `rival.progress` | filled, total | 상대가 한 칸 놓을 때(공개일 때만) |
| `checkpoint` | who, index 1~3 | 3분의 1마다 |
| `lead.changed` | leader(player·rival·null), gap | 추월전 |
| `final.stretch` | who, left | 10칸 남았을 때 한 번 |
| `rival.finished` | | 추월전, 또는 상대 진행을 공개한 경기 |
| `zone.changed` | zone, owner, player, rival | 구역 주인이 바뀔 때. 지우면 `null` 이 될 수 있다 |
| `zone.tie`, `zone.majority` | who | 4:4, 내가 다섯 곳 |
| `board.full` | | 다 채움. 제출 단추를 보여 줄 때 |
| `submit.rejected` | left | 제출 기회가 남아 있을 때 틀림 |
| `time.over` | | 시간 다 됨 |
| `duel.locked` | cause | `playOut` 일 때 질 것이 정해짐 |
| `duel.ended` | win, cause, perfect | |
| `floor.entered` | id, floor, no, practice, bestOf | |
| `round.ready` | id, floor, round, mode | |
| `round.settled` | floor, round, win, cause, points, need | |
| `attempt.settled` | floor, outcome, points, firstClear, rewards, newBest, newFast | |
| `floor.unlocked` | floor, no | |
| `tower.highest` | no | 최고 층이 올랐을 때 |

## 5. 연출

사건 → **규칙(JSON)** → 지시 → 무대 모형 → 렌더러. 연출을 바꿀 때는 규칙만 고친다.

```jsonc
{ "on": "lead.changed", "if": { "leader": ["player", "rival"] }, "gap": 250,
  "cues": [
    { "do": "actor", "who": "$leader|player=rival,rival=player", "state": "hurt" },
    { "do": "wait", "ms": 200 },
    { "do": "effect", "id": "pass", "at": "$leader", "ms": 500 } ] }
```

- `if`: 값, 여러 값 중 하나 `[…]`, 범위 `{"min":1,"max":3}`
- `$필드`: 사건의 값. `$leader|player=rival,rival=player` 는 바꿔 쓰기
- `gap`: 같은 규칙이 다시 나올 최소 간격(ms). 상대가 연달아 둘 때 연출이 겹치지 않게 한다
- `sets`: 같은 이름의 묶음에서 먼저 맞은 규칙 하나만

| 지시 | 필드 |
|---|---|
| `scene` | id, transition, ms |
| `actor` | who, state, hold(다음 장면까지 붙잡기) |
| `move` | who, x(0~1), ms |
| `layer` | layer, offset, alpha |
| `effect` | id, at, ms, power |
| `shake` | power, ms |
| `sound`, `music` | id, gain / id(`null` 은 끄기), ms |
| `wait` | ms |

**층**(아래→위): `sky far mid near actors effects front`

**캐릭터 상태**: `idle strike win lose` 필수. `think guard hurt stagger taunt move` 는 선택이고, 없으면 `idle` 로 대신한다. 상태를 더 늘리려면 `present/contract.js` 에 이름을 더한다.

```jsonc
"actors": { "golem": { "x": 0.75, "facing": -1, "sheet": "golem", "states": {
  "idle":   { "frames": [0,1,2,3], "fps": 6, "loop": true },
  "strike": { "frames": [4,5,6], "fps": 12, "next": "idle" },
  "win":    { "frames": [7,8], "fps": 4 }, "lose": { "frames": [9], "fps": 0 } } } }
```

반복하지 않는 상태는 `next` 가 있어야 한다(`win`·`lose` 제외). 그림이 한 장뿐이면 `frames:[0], fps:0, ms:300` 으로 쓴다.

### 렌더러가 할 일

`{mount, draw(model), resize, destroy}`. `draw` 는 매 장면 이것을 받아 그린다. 시간 계산은 이미 끝나 있다.

```jsonc
{ "scene": { "id": "f001", "prev": null, "transition": "fade", "p": 0.4 },     // p: 전환 진행 0~1
  "layers": { "far": { "offset": 0, "alpha": 1 } },
  "actors": [{ "id": "golem", "sheet": "golem", "facing": -1, "state": "strike", "frame": 5, "x": 0.75 }],
  "effects": [{ "key": 3, "id": "pass", "at": "player", "power": 1, "p": 0.2 }], "shake": 0 }
```

`createPresenter({rules, actors, renderer, audio, now, reducedMotion})` 가 모두 이어 준다. `audio` 는 `{play(id,{gain}), music(id,{ms})}`. 그림이나 소리에서 오류가 나도 경기는 멈추지 않는다. `reducedMotion` 을 켜면 흔들림·이동·장면 넘김을 멈춘다.

### 자산

```js
const assets = createAssets({ manifest, ...imageLoader, budget: 64 << 20 });
await assets.acquire("floor-001", { onProgress, signal });   // 다음 층은 미리 불러 둔다
assets.get("golem");                                         // 없으면 fallback, 그것도 없으면 null
assets.release("floor-001");
```

`manifest.items[id].bytes` 는 파일 크기가 아니라 **가로×세로×4**. 투명 배경 원본, 시트의 칸 크기, 발 위치를 함께 정해 두면 렌더러가 단순해진다.

## 6. 저장·동기화

```js
const repo = createRepo({ store: browserStore(), owner: "guest" });   // 로그인하면 사용자 id
const { progress, active, device, code, recovered } = repo.load();
repo.on(e => { if (e.type === "progress.merged" || e.type === "progress.replaced") tower.adopt(e.progress); });
```

- 설정 화면: `backups()`·`backup("이유")`·`restore(n)`·`reset()`·`exportFile()`·`importFile(글, "merge"|"replace")`
- `repo.pending()` 이 비어 있지 않으면 "저장하지 못한 기록이 있음"을 보여 주고 `flush()` 로 다시 시도한다
- 동기화 상태: `idle`·`syncing`·`offline`·`local-only`(서버 표 없음)·`auth`(다시 로그인)·`update`(새 버전 필요)·`error`

## 7. 코드 목록 (문장은 화면에서)

| 어디 | 코드 |
|---|---|
| 진 이유 `cause` | `submit` 틀린 제출 · `slow` 상대가 먼저 · `zones` 상대가 다섯 구역 · `mid` 처음 3분의 1을 늦음 · `constraint` 조건 어김 · `time` 시간 초과 · `forfeit` 기권 · `goal` 목표 미달 · `unfinished` |
| 입력 거절 | `ended` `not-running` `not-full` · `c.noNotes` `c.maxFixes` `c.startRows` `c.digitSeal` · `given` 주어진 칸 · `same` 같은 숫자 · `filled` 숫자 있는 칸에 메모 · `empty` 지울 것 없음 · `nothing` 되돌릴 것 없음 · `input` 범위 밖 |
| 결정적 순간 `flow.key` | `wire-to-wire` 처음부터 앞섬 · `comeback` `overtaken` `swing` `photo-finish` `margin` `pass` `behind` `recovered` · `zone-4-4` `zone-fifth` `zone-score` · `mid-lost` `wrong-submit` |
| 문제 | `format` `no-blank` `no-solution` `multiple-solutions` |
| 감점 `score.cuts` | `hint fill auto peek pos coach chk contra` (도움 기능을 만들 때 쓴다. 지금 경기에는 없다) |
| 저장 | `quota` `blocked` `verify` `future` `broken` `restored-backup` `backup-failed` `not-json` `not-ours` `shape` |

## 8. 스도쿠만 쓸 때

자유 연습·튜토리얼은 `sudoku/index.js` 만으로 만든다: `generateAsync(난이도, 시드)`·`createSession({puzzle, time})`·`nextStep`(다음 논리 단계)·`complexity`·`analyzePlay`·`score`.
