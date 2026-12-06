# TT GAMES — 가상 포인트 카드게임 앱

한게임 스타일의 **모바일 카드게임 앱**입니다. 로비 → 게임 채널 → 실제 게임 테이블로 이어지는 앱 프레임과
카드 섞기·딜·칩·승리 효과음(Web Audio 직접 합성)을 갖췄습니다.

모든 포인트는 **게임 전용 가상 포인트**이며 금전적 가치가 없습니다. 회원가입, 서버 저장, 정산 기능은
**구현되어 있지 않습니다**.

## 게임

| 게임 | 방식 | 정산 |
|---|---|---|
| 세븐포커 | 플레이어 + AI 2명, 3장(2장 히든·1장 오픈) 시작 → 7장까지 5차 베팅, 체크·콜·레이즈·폴드 | 팟 획득 |
| 블랙잭 | 딜러 1:1, 히트·스탠드·더블다운, A 1/11 자동, 딜러 17 스탠드 | 승리 2배, 블랙잭 2.5배 |
| 섯다 | 화투 1~10월 20장 중 2장, 38광땡~망통 족보, 1:1 베팅 | 팟 획득 |
| 뉴맞고 | 10장씩 + 바닥 8장, 패 먹기·뒤집기, 광/열끗/띠/피 점수, 고·스톱 | 승리 2배 × 고 배수 |
| 원카드 | 7장 시작, 무늬/숫자 매칭, 2·조커 공격, A 스킵, 원카드 선언 | 승리 2배 |

## 실행

빌드 도구가 필요 없습니다. `index.html`을 열면 바로 동작합니다.

- 라이브: https://wjsdnjseo37-coder.github.io/tt-games/
- 390px 미니앱 프레임 미리보기: https://wjsdnjseo37-coder.github.io/tt-games/preview.html

```bash
python3 -m http.server 8765 --directory .
# → http://localhost:8765/
```

## 구조

```
index.html                    로비 · 게임 테이블 · 기록 · 안내 화면
assets/css/style.css          다크 네이비 + 딥 그린 펠트 + 골드, 100dvh 앱 프레임
assets/js/core.js             지갑(localStorage) · 효과음 · 시트 · 화면 전환 · 판돈 선택 · 텔레그램
assets/js/cards.js            트럼프 덱 · 7장 포커 족보 판정 · 블랙잭 계산
assets/js/hwatu.js            화투 48장 덱 · 자체 SVG 패 그림 · 섯다 족보 · 맞고 점수
assets/js/games/sevenpoker.js 세븐포커
assets/js/games/blackjack.js  블랙잭
assets/js/games/seotda.js     섯다
assets/js/games/matgo.js      뉴맞고
assets/js/games/onecard.js    원카드
```

## 포인트

- 시작 100,000 P, 부족하면 상단 `무료 충전 +10,000 P` (횟수 제한 없음)
- 보유 포인트·최근 80건 기록은 `localStorage`(`tt-games-demo-v3`)에만 저장
- 서버·회원가입·결제 연동 없음

## 텔레그램 미니앱

`index.html`에 `https://telegram.org/js/telegram-web-app.js`를 포함합니다.

- 텔레그램 안에서 열리면 `ready()` / `expand()` / `setHeaderColor()` / `disableVerticalSwipes()`를 호출하고
  `viewportStableHeight`에 맞춰 `--app-h`를 잡아 화면을 꽉 채웁니다.
- `initDataUnsafe.user.first_name`을 상단에 표시하고, 일반 브라우저에서는 **게스트 / 웹**으로 표시됩니다.
- 봇: `@tt_wondae_game_bot` (Web App URL = GitHub Pages 주소)

## 배포

GitHub Pages (`main` 브랜치 루트) — 빌드 단계 없음.

## 검증 기록 (2026-12-06 · 390×844 라이브)

GitHub Pages 라이브 URL을 390×844 미니앱 프레임에서 실제 클릭으로 확인했습니다.

| 항목 | 결과 |
|---|---|
| 로비 | 채널 5종·무료 충전·효과음 토글·배너 회전·내 기록 정상 |
| 세븐포커 | 3장 시작 → 7장까지 5차 베팅, AI 2명 콜/폴드, 쇼다운·팟 정산 확인 |
| 블랙잭 | 딜 → 히트(22 버스트)·스탠드(15 vs 딜러 17) 정산, 더블 버튼 노출 확인 |
| 섯다 | 2장 배분 → 1·2차 베팅(따당/콜) → 쇼다운 족보 비교, 남은 칩 환급 확인 |
| 뉴맞고 | 10장+바닥 8장 → 패 먹기·뒤집기 반복 → AI 9점 스톱, 점수 내역 정산 확인 |
| 원카드 | 무늬/숫자 매칭, 조커 공격(상대 2장), 1장 남았을 때 원카드 선언 잠금/해제, 승리 정산 확인 |
| 콘솔 오류 | 0건 (`window.__ttErrors`) |
| 문구 점검 | 현금·환전·입금·출금·USDT·테더·총판·에이전트·코인 0건 |
