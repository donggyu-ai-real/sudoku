# 장면 데이터 (1장, 1~10층)

GPT 가 채우는 파일: `tower/data/ch1/scenes.json`(장면), `actors.json`(배우), `art.json`(그림 목록).
코드는 고치지 않는다. `node tower/tools/check-ch1.mjs` 가 잘못된 곳을 경로와 이유로 알려 준다.

## 1. 무대 좌표

- **x** 는 무대 폭의 %. 0 왼쪽 끝, 50 가운데, 100 오른쪽 끝. 화면 밖은 -30, 130 처럼 쓴다. 가로로 넓은 배경(`span` 2)이면 0~200.
- **발바닥 선**은 늘 화면 높이의 66%. 배우의 발이 여기에 놓이고, 배경의 `ground` 가 여기에 맞춰진다. `y` 는 이 선에서 위로 띄우는 높이(폭의 %).
- 렌(크기 40)은 x 22~78 안에 두면 어느 화면에서도 잘리지 않는다.
- **배우 크기** `size` 는 배우 칸 한 변이 무대 폭의 몇 % 인지. 렌 40, 루미 21 이 기본이다.
- 대사 상자는 발바닥 선 아래에 뜬다. 화면은 늘 세로로 길다(PC 에서도 폭 478px 까지).

## 2. 파일 모양

```json scenes
{
  "schema": 1,
  "chapter": { "id": "ch1", "floors": [1, 10] },
  "backgrounds": {
    "garden": { "art": "terrace", "ground": 0.73, "focus": 0.5, "span": 1 }
  },
  "scenes": [
    {
      "id": "f001.first-win",
      "title": "수첩에 보일 제목",
      "when": { "on": "win", "floor": 1, "first": true },
      "start": {
        "bg": "garden", "music": "garden", "camera": { "x": 50, "zoom": 1 },
        "cast": { "ren": { "x": 22 }, "lumi": { "x": 40 }, "foe": { "actor": "foe01", "x": 78, "dir": "left", "pose": "down" } }
      },
      "steps": [
        { "do": "say", "who": "lumi", "face": "smile", "text": "대사 한 줄." },
        { "do": "all", "steps": [
          { "do": "move", "who": "ren", "x": 60, "gait": "run" },
          { "do": "camera", "x": 60, "zoom": 1.3, "ms": 900 }
        ] },
        { "do": "jump", "who": "lumi" },
        { "do": "think", "who": "ren", "text": "독백 한 줄." },
        { "do": "tell", "text": "내레이션 한 줄." },
        { "do": "fade", "to": "black", "ms": 500 }
      ]
    }
  ]
}
```

| 장면 칸 | 뜻 |
|---|---|
| `id` | 겹치지 않는 영문·숫자·`.`·`-`. **공개한 뒤에는 바꾸지 않는다**(본 기록이 이 이름으로 남는다) |
| `title` | 여행 수첩에 보일 제목. 24자까지 |
| `when` | 언제 나오는지(4절). 없으면 저절로 나오지 않고 다른 곳에서 열기만 한다 |
| `once` | 기본 `true`: 한 번만. `false` 면 조건이 맞을 때마다 |
| `journal` | 기본 `true`: 여행 수첩에 실린다 |
| `priority` | 기본 0. 조건이 겹치면 큰 쪽. 같으면 조건이 더 자세한 쪽, 그다음 파일에서 앞선 쪽. **한 상황에 하나만** 나온다 |
| `start` | 시작 모습. `bg` 필수. `cast` 에 적은 배우는 처음부터 서 있다. `"hidden": true` 면 나중에 `show` 로 나온다 |
| `steps` | 위에서 아래로 하나씩 |

`cast` 의 이름은 장면 안에서 쓰는 별명이다. 배우 이름과 다르면 `actor` 로 알려 준다. 같은 배우를 둘 세울 때도 별명만 다르게 쓴다.
`cast` 칸: `actor` `x` `y`(0) `dir`("right") `pose`("idle") `size` `z`(앞뒤, 클수록 앞) `hidden`.

## 3. 명령

| `do` | 칸 | 끝나는 때 |
|---|---|---|
| `show` | `who`, `x`, `from`: `left` `right` `fade` `none`(기본 `fade`), `gait`, `ms`, `pose`, `dir` | 다 들어오면 |
| `hide` | `who`, `to`: `left` `right` `fade` `none`(기본 `fade`), `gait`, `ms` | 다 나가면 |
| `move` | `who`, `x`, `gait`: `walk` `run`(기본 `walk`), `ms`(없으면 거리로 계산) | 도착하면. 가는 쪽을 저절로 본다 |
| `jump` | `who`, `height`(기본 12), `x`(뛰어서 옮길 곳), `times`(1~5), `ms` | 내려서면 |
| `pose` | `who`, `pose`, `dir` | 바로 |
| `say` | `who`, `text`, `face`, `pose`, `name`(이름을 달리 보일 때) | 터치하면 |
| `think` | `who`, `text`, `face` | 터치하면(독백 모양) |
| `tell` | `text` | 터치하면(내레이션 모양) |
| `camera` | `x`, `zoom`(1~3), `y`(위로 %, 확대했을 때만), `ms`(기본 600) | 다 움직이면 |
| `bg` | `id`, `via`: `cut` `black` `white`(기본 `black`), `ms` | 다 바뀌면. 배우는 그대로 남는다 |
| `music` | `id` 또는 `null`(끄기) | 바로 |
| `sound` | `id` | 바로 |
| `fade` | `to`: `black` `white` `clear`, `ms` | 다 되면 |
| `wait` | `ms`(5000 까지) | 지나면 |
| `all` | `steps` | **동시에** 시작해 모두 끝나면 |
| `seq` | `steps` | 하나씩. `all` 안에서 순서가 필요할 때 |

- 글은 `text` 하나에 **50자 안쪽을 권하고 80자가 한도**다. 넘으면 검사에서 걸린다. 길면 두 번에 나눈다. 꾸밈 태그는 쓸 수 없다(그대로 글자로 보인다). 줄바꿈은 `\n`.
- `all` 하나에 대사는 하나만 넣는다.
- 터치하면: 움직이는 중이면 그 움직임을 바로 끝내고, 멈춰 있으면 다음 대사로 간다. 그래서 **움직임이 꼭 다 보인다고 믿고 쓰지 않는다.** 결과 자리는 늘 같다.
- 건너뛰기는 모든 장면에 저절로 붙는다. 다 본 것으로 친다.
- 보상·층 열기·사용권 명령은 없다. 장면은 무엇도 지급하지 않는다. 그래서 다시 봐도, 도중에 꺼져도 두 번 받을 수 없다.

음악 `id`: `garden` `corridor` `library` `belfry` `archive`. 지금은 코드로 내는 같은 곡의 조옮김이고, 설정에서 음악을 켠 사람에게만 들린다. **음원 파일은 아직 연결하지 않았다.** 파일을 쓰게 되면 `id` 는 그대로 두고 소리만 바꾼다.
효과음 `id`: `rise` `mew` `start` `key` `zone` `win` `lose` `drill` `on`.

## 4. 나오는 때 `when`

적은 칸이 **모두** 맞아야 나온다. 적지 않은 칸은 따지지 않는다. 연습, 기록에서 제외된 판에는 나오지 않는다.

| 상황 | `when` |
|---|---|
| 최초 방문 | `{"on":"visit","floor":3,"first":true}` |
| 재방문 | `{"on":"visit","floor":3,"first":false}` |
| 첫 승리(최초 돌파) | `{"on":"win","floor":3,"first":true}` |
| 다시 이김 | `{"on":"win","floor":3,"first":false}` |
| 첫 패배 | `{"on":"loss","floor":3,"first":true}` |
| 반복 패배 | `{"on":"loss","floor":3,"streak":3}` 연속 3패 이상 |
| 보스전 중간 승 / 패 | `{"on":"round","floor":10,"result":"win"}` / `"result":"loss"` |
| 보스전 특정 전적 | `{"on":"round","floor":10,"score":"1:1"}` (나:상대) |
| 최종 돌파(1장 끝) | `{"on":"win","floor":10,"final":true}` |

덧붙일 수 있는 칸

- `by`: `solo` / `lumi`. `win`·`loss` 에서 루미의 도움 여부.
- `cause`: `submit` 오답 · `slow` 상대가 먼저 · `forfeit` 기권 · `zones` 구역 부족. `loss`·`round` 에서.
- `count`: 그 층에서 n번째 이상(방문·패배).
- 방문은 그 층 입구에 올 때마다 센다. 게임을 다시 열거나 대결을 마치고 돌아와도 한 번이다. 자주 보지 않게 재방문 장면에는 `count` 를 붙이는 편이 좋다.
- `floor` 를 빼면 모든 층에서 맞는다.

나오는 자리: 방문은 입구가 열린 직후, 승패는 결과 화면에서 다음 단추를 누른 뒤, 보스전 중간은 다음 판 입구로 가기 전. 대결 화면에서는 어떤 장면도 나오지 않고, 장면이 나오는 동안에는 시작된 대결이 없으므로 시간이 흐르지 않는다.

도중에 새로고침하면 그 장면을 **처음부터** 다시 튼다. 끝까지 보거나 건너뛴 것만 본 것으로 친다.

여행 수첩에는 본 장면과, 이미 돌파한 층의 방문·승리 장면이 실린다. 패배 장면은 본 사람에게만 보인다.

## 5. 배우 `actors.json`

```json actors
{
  "schema": 1,
  "actors": {
    "lumi": {
      "name": "루미",
      "sheet": "lumi", "cols": 4, "rows": 3, "size": 21,
      "foot": [104, 1],
      "poses": {
        "idle": { "frames": [0, 1, 0, 0], "fps": 3 },
        "walk": { "frames": [4, 5, 6, 7], "fps": 7 },
        "run": { "frames": [4, 5, 6, 7], "fps": 11 },
        "jump": { "frames": [5] },
        "sleep": { "frames": [11] }
      },
      "faces": { "default": "cat0", "smile": "cat1" }
    }
  }
}
```

- 시트의 칸 번호는 왼쪽 위부터 0. `poses` 의 이름은 자유이고 `idle` 만 꼭 있어야 한다. `walk` 가 없으면 `run`, `run` 이 없으면 `walk`, 둘 다 없으면 `idle` 을 쓴다. `jump` 도 없으면 `idle`.
- `faces` 는 대사 상자에 뜨는 얼굴이다. 없으면 이름만 나온다. `default` 를 먼저 쓴다.
- `foot` 은 `[발 가운데 x, 배율]`(칸 폭 192 기준). 새 시트를 ART-SPEC-CH1 대로 그리면 `[96, 1]` 하나면 된다. 칸마다 다르면 칸 수만큼 배열로 적는다.
- 시트가 없는 인물(목소리만 나오는 사람)은 `name` 과 `faces` 만 적고 `cast` 에 넣지 않은 채 `say` 의 `who` 로 쓴다.
- 그림은 **오른쪽을 보게** 그린다. 왼쪽은 코드가 뒤집는다. 왼쪽을 보게 그린 상대는 `"faces_left": true` 로 적는다.

## 6. 그림 `art.json`

```json art
{ "schema": 1, "items": { "ch1-hall": { "url": "ch1/hall.webp", "w": 1200, "h": 1600 } } }
```

`url` 은 `tower/app/` 기준. 이름은 기존 그림 이름과 겹치지 않게 `ch1-` 로 시작한다. 이 이름을 배경 `art`, 배우 `sheet`·`faces`, 전리품 `icon`, 방 `art` 에 쓴다. 기존 그림 이름(`terrace`, `r1`~`r10`, `cat0`~`cat5` …)도 그대로 쓸 수 있다.
