# v54.1 운영 전환 · 되돌리기

## 지금 상태

| 브랜치 | 내용 | 비고 |
|---|---|---|
| main | v41(숫자 노트) 운영본, 커밋 055e100 | https://sudokudk.netlify.app — 아직 그대로 |
| v54.1 | 최종 출시 후보(v54 + 데이터 보호·기록 기준·진행·문구 손질) | 미리보기: PR #6 의 deploy-preview 주소 |
| v54 | 첫 출시 후보 (보존) | PR #5 |
| v41-stable | main 과 같은 055e100 | v41 복구용(브랜치) |
| v53, v52.1, v52, v51 … | 이전 작업본 | 지우지 않음 |

v54 브랜치에서는 Netlify 가 `python3 release.py release` 로 운영 묶음을 만들고 `release/` 폴더만 공개한다. qa.html · tests · tools · docs · src 원본은 공개 주소에 올라가지 않는다.

## 운영 전환 순서

1. **Supabase 표 만들기(한 번)**: Supabase 대시보드 → SQL Editor 에 `docs/v54/SUPABASE-naru_saves.sql` 을 붙여 넣고 실행. 기존 `saves` 표는 건드리지 않는다. 이 단계를 건너뛰어도 게임과 풀이 기록 동기화는 되고, 강호 진행만 기기 안에 남는다.
2. **미리보기 확인**: PR 의 deploy-preview 주소에서 로그인 → 설정의 계정 카드에 '풀이 기록 · 강호 진행' 둘 다 동기화됨이 뜨는지 본다.
3. **지금 기기 백업**: 운영 주소(v41)에서 쓰던 기기라면, 전환 전에 v41 의 기록 내보내기로 파일을 하나 받아 둔다(아래 백업 문서 참고).
4. **병합**: GitHub 에서 PR(v54.1 → main)을 Merge. (v54 PR #5 는 병합하지 않고 닫는다.) Netlify 가 main 을 자동으로 다시 배포한다.
5. **설치 앱 갱신 확인**: 홈 화면에 설치한 앱을 한 번 열면 새 서비스 워커가 깔리고 '새 판이 있다' 알림이 뜬다. 누르면 v54.1 로 바뀐다. 옛 캐시(numnote-*)는 새 캐시에 필수 파일이 모두 들어간 것을 확인한 뒤에만 지워진다. 필수 파일을 못 받으면 새 워커는 자리를 잡지 않고 쓰던 판이 그대로 남는다. 알림을 놓쳐도 앱을 한 번 닫았다 열면 바뀐다.
6. **기록 확인**: 기록 › 풀이 기록 조회에서 예전 기록(예전 표시)이 보이는지 확인.

## 되돌리기 (v41 로 복구)

v54 는 v41 저장 키(sdk2-*)를 지우지 않고 형식도 그대로 쓰므로, 되돌려도 v41 이 그 기록을 그대로 읽는다. v54 에서 새로 푼 판도 v41 기록 화면에 보인다.

가장 간단한 방법(되돌리기 커밋):

```sh
git checkout main
git revert -m 1 <병합 커밋>
git push origin main
```

또는 Netlify 대시보드 → Deploys 에서 전환 직전 배포(055e100)를 골라 'Publish deploy'. 코드 변경 없이 바로 v41 로 돌아간다.

또는 main 을 v41-stable 로 되돌린 뒤 강제 푸시(히스토리를 지우므로 마지막 수단).

되돌린 뒤 설치 앱: v41 서비스 워커(numnote-v41)가 다시 깔리면서 v54 캐시(naru-v541-*)를 지운다. 앱을 한두 번 닫았다 열면 v41 화면이 된다. 저장 데이터(localStorage)는 서비스 워커와 상관없이 남는다.

## 배포 구조

```
루트(v54 브랜치)
  index.html, sw.js, manifest.webmanifest, config.js, gallery.html  ← 운영 파일
  assets/ icons/ vendor/                                          ← 원화·아이콘·supabase-js
  src/            원본(빌드 때 index.html 로 합침)
  build.py        index.html 생성 (assets/index.json 에 그림별 해시)
  release.py      운영 묶음 생성 → release/ (검사 장치 __v50 이 있으면 실패)
  qa.py           검사용 qa.html 생성 (운영에 안 올라감)
  offline.py      독립 실행 HTML(naru-complete.html, naru-gallery.html) 생성
  tests/ tools/ docs/
  netlify.toml    command = "python3 release.py release", publish = "release"
```

원화를 바꿀 때: assets 의 그림을 바꾸고 `python3 build.py` → index.json 의 해시가 바뀌어, 설치 앱도 바뀐 그림만 새로 받는다. index.json 과 index.html 은 늘 네트워크를 먼저 본다.
