# TT GAMES — 가상 포인트 캐주얼 미니게임 데모

Canva 제안서 「게임명 : TT」의 **화면·흐름을 체험하기 위한 데모**입니다.
실제 현금·암호화폐(USDT/테더), Web3 지갑, 입출금·환전, 총판 정산 기능은 **구현되어 있지 않습니다**.
모든 포인트는 가상이며 금전적 가치가 없습니다.

## 게임

| 게임 | 방식 | 배당 |
|---|---|---|
| 홀짝 | 주사위 2개 합의 홀/짝 선택 | 적중 시 ×2 |
| 사다리 | 좌/우 · 3줄 · 4줄 · 홀/짝, Canvas 경로 애니메이션 | 최대 ×2 |
| 윷놀이 | AI와 1:1, 도·개·걸·윷·모 + 말판 이동, 먼저 16칸 완주 | 승리 시 판돈 ×2 |
| 룰렛 | 8칸 / 12칸 Canvas 원판 회전 | 최대 ×3 |

## 실행

빌드 도구가 필요 없습니다. `index.html`을 브라우저로 열면 바로 동작합니다.

- 라이브: https://wjsdnjseo37-coder.github.io/tt-games/
- 390px 미니앱 프레임 미리보기: https://wjsdnjseo37-coder.github.io/tt-games/preview.html

```bash
# 로컬 서버로 확인할 때
python3 -m http.server 8765 --directory .
# → http://localhost:8765/
```

## 구조

```
index.html                 허브 + 4개 게임 화면 + 기록/안내 (해시 라우팅)
assets/css/style.css       다크 + 로열블루 테마, 390px 모바일 기준
assets/js/core.js          지갑(localStorage) · 토스트/바텀시트 · 라우터 · 효과음 · 텔레그램
assets/js/games/oddeven.js 홀짝
assets/js/games/ladder.js  사다리 (Canvas)
assets/js/games/yut.js     윷놀이
assets/js/games/roulette.js 룰렛 (Canvas)
```

## 포인트·기록

- 시작 100,000 P, 부족하면 상단 `+10,000 P 무료 리필` (횟수 제한 없음)
- 보유 포인트·최근 60건 기록은 `localStorage`(`tt-games-demo-v2`)에만 저장
- 서버·회원가입·결제·코인 연동 없음

## 텔레그램 미니앱

`index.html`에 `https://telegram.org/js/telegram-web-app.js`를 포함하고 있습니다.

- 텔레그램 안에서 열리면 `Telegram.WebApp.ready()` / `expand()`를 호출하고,
  `initDataUnsafe.user.first_name`을 상단에 표시합니다.
- 일반 브라우저에서는 **게스트 / 웹 데모**로 표시됩니다.
- 텔레그램에서 열려면 BotFather로 봇을 만든 뒤 Web App URL(GitHub Pages 주소)을 등록하면 됩니다.

## 배포

GitHub Pages (`main` 브랜치 루트) — 빌드 단계 없음.

## 검증 기록 (2026-12-06)

390×844 뷰포트에서 실제 클릭으로 확인:

| 항목 | 결과 |
|---|---|
| 홀짝 | 주사위 4·5 = 합 9(홀) 적중 → +5,000 P, 잔액 반영 |
| 사다리 | 좌/우·4줄·홀/짝 3모드 경로 애니메이션·정산 확인 |
| 윷놀이 | 16칸 완주 승리 → 판돈 ×2 지급, 결과 시트 확인 |
| 룰렛 | 8칸 ×3 적중 +10,000 P / 꽝 -5,000 P 확인 |
| 지갑 | 포인트·기록 localStorage 저장, 무료 리필 동작 |
| 레이아웃 | 390px 가로 스크롤 0, 상단 고정 헤더 정상 |
