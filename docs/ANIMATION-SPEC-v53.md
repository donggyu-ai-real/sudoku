# v53 연출 명세 (GPT 구현용)

이 문서는 연출을 **어디에, 무엇을 신호로, 어떻게 끄는지**만 정한다. 판정·보상·채점 코드는 건드리지 않는다.

모든 경로는 `v52/` 기준이다. v53 폴더를 만들 때는 같은 구조로 복사한다.

## 0. 지켜야 할 것
- **판정과 연출을 나눈다.** 연출 코드는 `naru:duel` 사건과 `RESULT`에 넘어온 값만 읽는다. `VERDICT`, `GROW`, `RIVAL`, `MATCH`를 고치거나 다시 계산하지 않는다.
- **입력을 막지 않는다.**
  - 판 도중 연출은 머리줄(`.duel`)과 판 바깥에만 둔다.
  - 판(`#board`), 숫자판(`.keys`), 도구(`.tools`) 위에 덮개를 올리지 않는다.
  - 덮개가 꼭 필요하면 `pointer-events:none`을 쓴다.
- **시간을 늘리지 않는다.** 판 시계는 연출과 상관없이 흐른다. 판 도중에 시계를 멈추는 연출은 금지다.
- **정답을 드러내지 않는다.** 판 도중 연출의 근거는 "칸 수·시각·구역 선점(잠정)"뿐이다. 맞고 틀림, 완승 가능 여부를 암시하는 효과는 금지다.
- **동작 줄이기**(`prefers-reduced-motion: reduce`)에서는 움직임 없이 색·글자만 바뀐다.
  - 이미 전역 규칙(`app.css` 282행)이 모든 animation·transition을 끈다.
  - 새 연출이 JS로 움직임을 만들면 그 규칙이 닿지 않는다. 반드시 `matchMedia('(prefers-reduced-motion: reduce)')`를 직접 확인한다.
- 화풍:
  - 먹·종이·붉은 인주. 반짝이, 별, 말풍선 같은 가벼운 효과는 쓰지 않는다.
  - 과장된 대사를 쓰지 않는다. 한자를 쓰지 않는다.

## 1. 판 도중 사건 알림 `naru:duel` (v52.1에 이미 있음)

`src/ui/30-play.js`가 `document`에 보낸다. 연출이 없어도 동작한다. 받는 쪽은 듣기만 한다.

```js
document.addEventListener("naru:duel", e => {
  const d = e.detail;   // {k, t, mode, kind, ...}
});
```

| k | 언제 | detail 추가 필드 | 비고 |
|---|---|---|---|
| `start` | 판 화면을 그릴 때 (이어 풀기 포함) | `foe`, `resumed` | `resumed:true`면 등장 연출을 생략한다 |
| `lead` | 칸 수 비교가 바뀔 때 (추월전) | `to`: me·him·tie, `me`, `him`, `lost` | 순간값이다. 결과의 3초 규칙과 다를 수 있다 |
| `mid` | 3분의 1 지점 판가름 (심화 추월전) | `who` | |
| `last10` | 두 사람 중 하나의 남은 칸이 10 이하가 될 때, 한 번 | `me`, `him` | 남은 칸 수 |
| `hisEnd` | 상대가 끝낸 시각이 지남 | `me` | 이 뒤로는 질 수밖에 없다(추월전) |
| `zone` | 구역 소유가 바뀜 (구역전) | `box` 0~8, `to`, `me`, `him` | 잠정이다. 끝까지 맞아야 확정 |
| `tie44` | 구역 4 대 4가 처음 됨 | | |
| `five` | 내가 다섯째 구역을 잡음(잠정) | | |
| `decided` | 판정 직후, 결과 화면을 열기 직전 | `win`, `perfect`, `cause`, `key`, `first` | 판정 결과를 그대로 싣는다 |

정답 여부(`ok`, `correct`, `slips`)는 절대 싣지 않는다. `tests/v521.py`가 이를 확인한다.

**타이밍 주의**:
- 머리줄은 0.25초마다 갱신한다(`setInterval 250ms`).
- 그래서 `lead`·`zone`은 실제 시각보다 최대 0.25초 늦게 온다. `detail.t`는 알린 시각이다.
- 정확한 사건 시각은 결과의 `MATCH`를 쓴다.

**번갈음 주의**: 두 사람이 같은 속도면 `lead`가 1초 안에 여러 번 올 수 있다. 연출 쪽에서 다음 두 가지를 지킨다.
- 같은 종류 연출은 최소 2.6초 간격을 둔다. 기존 `flash()`와 같은 값이다.
- `to:"tie"`에는 큰 연출을 하지 않는다.

## 2. 화면별 삽입 위치

| 화면 | DOM | 그림 방식 | 연출 넣을 곳 |
|---|---|---|---|
| 지역(객잔) `10-region.js` | `.scene` 안 배경 이미지, 인물 `canvas`, 손님 `.who-guest` | DOM + 캔버스 | 배경 성장 단계는 `.scene` 배경 교체만 한다. 물결·안개는 이미 `.weather`에 있다 |
| 준비(대치) `20-place.js` | `.prep .vs`: `canvas.l`(나), `canvas.r`(상대), `.nm` | 캔버스 2장 | 등장은 이미 `ink-enter .42s`가 있다. 맞수 문장은 `.key3` 위에 `<p class="rival">`로 넣는다 |
| 판 `30-play.js` | 모바일 `.bd .duel`, PC `.side .duel.pc`. 각각 `canvas.av.me`, `.hud`, `canvas.av.him` | 40px 원형 캔버스 + DOM | 초상 표정 교체(`ART.avatar(cv, who, mood)`), `.duel`에 클래스 붙이기. 판 위는 금지 |
| 결과 `40-result.js` | `.res .vs`(캔버스 2장 + `.st` 인장), `.verdict`, `.why`, `.keyev`, `.pmiss`, `.glines`, `.rewards`, `.btns .act`, `details.more` | DOM + 캔버스 | 3장 순서 참고 |
| 방문록 `62-book.js` | `#sheet` 안 칸 목록, 상세 | DOM | 인장 찍힘은 이미 `SEAL` |

두 개의 `.duel`(모바일·PC)이 동시에 DOM에 있고, CSS로 하나만 보인다. 연출은 `document.querySelectorAll(".duel")` 전체에 건다. 기존 `flash()`와 같다.

## 3. 결과 화면 순서 (판정 → 반응 → 인장 → 사건 → 보상 → 다음)

지금은 한 번에 그린다. v53에서는 **같은 DOM을 그대로 두고** 보이는 순서만 늦춘다. 점수표와 분석은 처음부터 DOM에 있어야 한다. 화면 읽기 도구와 검사가 읽기 때문이다.

| 순서 | 대상 | 시작 | 길이 | 동작 줄이기 |
|---|---|---|---|---|
| 1 판정 | `.verdict` | 0ms | 250ms 먹 번짐 | 즉시 표시 |
| 2 상대 반응 | `.vs canvas.r` 자세 win·lose | 200ms | 400ms | 즉시 |
| 3 인장 | `.vs .st` (기존 `printInk`) | 550ms | 600ms | 즉시 |
| 4 결정적 사건 | `.keyev`, `.pmiss` | 1000ms | 300ms | 즉시 |
| 5 보상 | `.glines`, `.rewards` (기존 `gift`) | 1300ms | 줄마다 120ms | 즉시 |
| 6 다음 행동 | `.btns .act` 버튼 | 1300ms에 **바로 누를 수 있게** | — | — |

- 다음 행동 버튼은 처음부터 누를 수 있어야 한다. 연출을 기다리게 하지 않는다.
- 화면을 한 번 누르면 남은 연출을 모두 끝낸다(건너뛰기).

```js
// 예: 40-result.js show_() 끝, show("res", html, el => { ... }) 안
const seq = [[".verdict",0],[".vs",200],[".vs .st",550],[".keyev,.pmiss",1000],[".glines,.rewards",1300]];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (!still){
  const ids = [];
  seq.forEach(([sel,ms]) => el.querySelectorAll(sel).forEach(n => {
    n.classList.add("pend");                       // .pend{opacity:0}
    ids.push(setTimeout(() => n.classList.replace("pend","show"), ms));
  }));
  const skip = () => { ids.forEach(clearTimeout); el.querySelectorAll(".pend").forEach(n => n.classList.replace("pend","show")); };
  el.addEventListener("pointerdown", skip, {once:true});
  UI.onLeave(skip);                                 // 화면을 떠나면 타이머 정리
}
```

## 4. 판 도중 연출 예 (초상 표정)

```js
// 새 파일 src/ui/35-duelfx.js (build.py 목록에서 30-play.js 뒤에)
var DUELFX=(function(){
  "use strict";
  const still=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
  let last=0;
  function mood(m){ // 상대 초상만 바꾼다. 파일이 없으면 ART가 기존 자르기로 되돌린다
    const P=PLAY.P; if (!P) return; const f=P.who||{id:P.foe};
    document.querySelectorAll(".duel .av.him").forEach(cv=>ART.avatar(cv,f.ghost?"ghost":f.id,m));
  }
  document.addEventListener("naru:duel",e=>{
    const d=e.detail, now=performance.now();
    if (d.k==="start"){ if (!d.resumed) mood("face"); return; }
    if (d.k==="decided") return;               // 결과 화면이 맡는다
    if (now-last<2600) return; last=now;        // 번갈음 막기
    if (d.k==="lead" && d.to==="me") mood("behind");
    if (d.k==="lead" && d.to==="him") mood("ahead");
    if (d.k==="last10") mood("focus");
  });
  return {mood};
})();
```

- 초상 교체는 40px 캔버스 한 장을 다시 그린다. 그림은 `ART.img` 캐시에서 오므로 두 번째부터는 디코딩이 없다.
- 상대가 그림자(과거의 나)면 표정을 바꾸지 않는다(`ghost`).

## 5. CSS 충돌 주의

| 기존 | 위치 | 주의 |
|---|---|---|
| 전역 동작 줄이기 `*{animation:none!important}` | app.css 282 | 새 keyframes도 자동으로 꺼진다. JS 타이머 연출은 직접 꺼야 한다 |
| `.duel.fx-me/.fx-him/.fx-key` | 440~447 | `flash()`가 클래스를 뺐다 다시 붙여 재생한다. 같은 이름을 쓰지 말 것 |
| `.duel.tense` | 443 | 남은 5칸 이하. 새 `last10` 연출과 겹치면 색이 두 번 바뀐다. 하나로 합칠 것 |
| `.zmap .g span.claim` | 449 | 구역 선점 1.2초 테두리. 구역 연출은 이것을 키우는 쪽으로 |
| `.seal` | 판 단계 표시 | 먹 인장은 `.inkseal`. `.seal` 클래스를 새로 쓰지 말 것 (v52에서 충돌했던 이름) |
| `.res .vs .st` | 353~354 | 인장 찍힘 `printInk`. 결과 순서에서 지연만 준다 |
| Netlify 미리보기 하단 도구 막대 | 미리보기 주소에서만 | 아래 고정 버튼을 가린다. 운영에는 없다 |

## 6. 모바일 성능
- 판 도중에는 `transform`과 `opacity`만 움직인다. `box-shadow` 애니메이션은 지금 40px 원 두 개뿐이라 허용하지만, 늘리지 않는다.
- 전체 화면 캔버스 연출(먹물 튀김 등)은 결과 화면에서만, 1초 이내, `requestAnimationFrame` 한 개로 한다.
- 판 화면에는 이미 0.25초 타이머가 하나 있다. 연출용 `setInterval`을 추가하지 말고 `naru:duel`만 듣는다.
- 그림은 WebP다. 전용 초상은 256×256 이하로 받는다. 40px × 기기 배율 2 = 80px이면 충분하고, 256은 확대를 대비한 여유다.

## 7. 정리 (cleanup)
- 화면을 떠날 때 `UI.onLeave(fn)`에 타이머·리스너 정리를 등록한다. 판 화면은 이미 이렇게 한다(30-play.js render).
- **주의: `UI.onLeave`는 함수 하나만 기억한다**(`leave=f`, 00-ui.js 25행). 같은 화면에서 두 번 부르면 앞의 정리가 사라진다.
  - 판 화면에서는 이미 30-play.js가 쓰고 있다. 판 화면 연출은 `onLeave`를 쓰지 말고 `naru:duel` 리스너 하나로 끝낸다.
  - 결과 화면처럼 비어 있는 화면에서만 쓴다. 여러 개가 필요하면 먼저 `onLeave`를 목록형으로 바꾸는 작은 수정을 Claude에게 요청한다.
- `document`에 건 `naru:duel` 리스너는 모듈당 한 번만 건다. 판마다 다시 걸면 판 수만큼 쌓인다. 위 예처럼 모듈 바깥에서 한 번 건다.
- 결과 화면 타이머는 건너뛰기·화면 떠남 모두에서 지운다.

## 8. 검사에 추가할 것 (GPT 구현 뒤 Claude가 확인)
- 각 연출 중에 숫자 입력이 되는지 (`tests/touch.py` 방식)
- 동작 줄이기 켠 상태에서 계산된 `animation-name`이 모두 none인지
- 결과 화면에서 0ms에 `.btns .act` 버튼을 누를 수 있는지
- 판 50판 반복 뒤 `naru:duel` 리스너 수가 늘지 않는지
- 390×844에서 가로 넘침이 없는지
