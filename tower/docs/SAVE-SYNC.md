# 저장·동기화

**운영 서버와 기존 표는 바꾸지 않았다.** 아래 SQL 은 초안이고 아직 어디에도 적용하지 않았다.

## 1. 저장 영역

새 게임은 `twr1.` 로 시작하는 키만 쓴다. `sdk2-`, `sdk3-`, `sdk54-`, `ink-auth` 에는 쓰는 길이 없다(이름공간 밖의 쓰기는 예외가 난다).

| 키 | 내용 | 서버로 |
|---|---|---|
| `twr1.progress@주인` | 진행 | O |
| `twr1.active@주인` | 진행 중인 도전과 경기 | - |
| `twr1.backup@주인` | 자동 백업 최근 3개 | - |
| `twr1.device@주인` | 기기 id | - |
| `twr1.broken@주인` | 읽을 수 없던 원본 | - |
| `twr1.settings` | 설정, 최근 대결 20판, 본 장면(`story`, 신규 콘텐츠 판은 `stories.v2`. [CONTENT](CONTENT.md)) | - |

`주인` 은 로그인 전 `guest`, 로그인 뒤 사용자 id 다. 계정이 바뀌어도 기록이 섞이지 않는다. 로그인할 때 손님 기록을 옮기려면 `claimGuest` 를 부른다(두 번 불러도 같다).

기존 게임의 동기화 코드는 `sdk2-`·`sdk3-` 만 보므로 `twr1.` 키를 건드리지 않는다. 다만 기존 **서비스 워커는 켜질 때 자기 것이 아닌 캐시를 모두 지운다.** 같은 주소에서 새 게임이 캐시를 쓰려면 서비스 워커를 함께 바꿔야 한다. localStorage 는 영향이 없다.

## 2. 실패했을 때

| 상황 | 처리 | 코드 |
|---|---|---|
| 쓰는 도중 꺼짐, 한쪽 손상 | A/B 두 자리 중 멀쩡한 쪽으로 연다 | `recovered:true` |
| 둘 다 손상 | 원본을 `broken` 에 남기고 최근 백업으로 연다 | `restored-backup`, 백업도 없으면 `broken` |
| 공간 부족 | 오래된 백업부터 덜고 다시 쓴다. 마지막 하나는 남긴다 | 그래도 안 되면 `quota` |
| 저장소 차단(사생활 보호 모드) | 메모리로 계속한다 | `blocked` |
| 저장본이 더 새 버전 | 읽지도 쓰지도 않는다. 새로고침을 안내한다 | `future` |
| 탭 두 개 | 쓸 때마다 다시 읽어 합친다 | 사건 `progress.merged` |

저장에 실패해도 진행은 메모리에 남고 `repo.pending()` 에 표시된다. `repo.flush()` 로 다시 시도한다.

복원·초기화·가져오기는 먼저 백업하고, 백업에 실패하면 하지 않는다.

## 3. 기기 사이

받기 → 합치기 → 올리기. 서버의 `rev` 가 읽었을 때와 다르면 다시 받아 합친다(최대 5번). 합치는 규칙은 ARCHITECTURE.md 4절에 있다. 충돌을 사용자에게 묻지 않는다.

언제 부를지는 화면 쪽이 정한다. 권장: 로그인, 화면으로 돌아올 때, 온라인 복귀, 도전 정산 뒤 몇 초.

## 4. 기존 계정

**로그인은 다시 쓸 수 있다.** 같은 주소와 같은 Supabase 프로젝트를 쓰면 `ink-auth` 세션이 그대로 보인다. 코드로 확인했고 실제 계정으로는 확인하지 않았다.

- `legacyAuth(store)` 는 사용자 id 와 만료 여부만 준다. 토큰은 내주지 않는다.
- 실제 연결은 `vendor/supabase.js` 로 같은 `storageKey:"ink-auth"` 클라이언트를 만들고 `getAuth` 에 넣는다. 토큰 갱신도 그쪽이 맡는다.

```js
const sb = supabase.createClient(url, anonKey, { auth: { storageKey: "ink-auth" } });
const transport = supabaseTransport({ url, key: anonKey, getAuth: async () => {
  const { data } = await sb.auth.getSession(); return data.session && { token: data.session.access_token, user: data.session.user.id }; } });
```

기존 `saves`·`naru_saves` 표는 쓰지 않는다. 다른 모양의 자료가 들어가면 기존 게임이 읽지 못한다.

기존 스도쿠 기록은 `legacySummary` 로 읽을 수 있다(난이도별 판수·최고 기록·레이팅). 새 게임의 첫 난이도 추천에 쓸 수 있고, 진행으로 바꿔 주지는 않는다.

## 5. 서버에 적용하는 절차 (사용자가 결정한 뒤)

파일: [sql/tower_saves.sql](sql/tower_saves.sql) · 되돌리기 [sql/tower_saves.rollback.sql](sql/tower_saves.rollback.sql)

새 표 `tower_saves` 하나와 함수·트리거 하나씩을 만든다. 기존 표는 건드리지 않는다.

1. Supabase 대시보드 → Table Editor 에서 `saves`, `naru_saves` 를 CSV 로 내려받는다(만약을 위한 백업).
2. SQL Editor 에서 `select to_regclass('public.tower_saves');` 를 실행해 빈 값인지 본다.
3. `tower_saves.sql` 전체를 붙여 넣고 실행한다. 한 덩어리로 묶여 있어 중간에 실패하면 아무것도 남지 않는다.
4. 확인한다. 정책 3개와 `relrowsecurity = true` 가 나와야 한다.
   ```sql
   select relrowsecurity from pg_class where oid = 'public.tower_saves'::regclass;
   select policyname, cmd from pg_policies where tablename = 'tower_saves';
   ```
5. 시험 계정 두 기기로 동기화를 확인한 뒤 공개한다.
6. 문제가 있으면 `tower_saves` 를 CSV 로 내려받고 되돌리기 SQL 을 실행한다.

표가 없는 동안에는 상태가 `local-only` 가 되고 게임은 기기 저장만으로 돈다. **SQL 적용 전에 새 게임을 올려도 멈추지 않는다.**

기존 표와 다른 점: 버전 번호와 시각을 서버가 정한다, 옛 형식으로 덮어쓰기를 막는다, 1MB 를 넘으면 거부한다. 300층을 모두 돌파한 저장본은 160KB 아래다.

## 6. 저장 모양을 바꿀 때

`tower/progress.js` 의 `PROGRESS_VERSION` 을 올리고 `save/repo.js` 의 `migrator(버전, {옛 버전: 바꾸는 함수})` 에 한 줄을 더한다. 빠뜨리면 시작할 때 예외가 난다. 옛 함수는 지우지 않는다. 서버에 새 버전이 올라간 뒤 옛 앱은 `update` 상태가 되고 덮어쓰지 않는다.

루미의 마법은 버전을 올리지 않고 칸을 더하기만 했다. 이전 판에서도 그대로 읽힌다(LUMI-MAGIC.md 3절).

## 7. 알려진 한계

- 브라우저 프로필을 통째로 복사해 두 곳에서 쓰면 기기 id 가 같아 횟수가 덜 세어질 수 있다. 돌파·최고 기록은 영향이 없다.
- 두 기기에서 거의 동시에 초기화하면 세대가 같아져 이후 기록이 합쳐진다.
- 본 장면 기록은 기기마다 따로다. 다른 기기에서는 장면이 다시 나올 수 있고, 돌파한 층의 장면은 수첩에서 바로 볼 수 있다. 전리품·방·사용권은 진행에서 계산하므로 함께 옮겨진다.
- 진행 중인 경기는 기기 사이에서 이어지지 않는다.
- 탭 두 개에서 동시에 경기하면 진행 중 저장은 나중 것 하나만 남는다. 정산은 둘 다 된다.
