# 바람이 지나는 풀밭

[웹에서 플레이](https://jjs-simple-walking-game.vercel.app/) · [모바일 QR코드](docs/mobile-qr.png) · [기획서](docs/GAME_BLUEPRINT.md) · [루네 8방향 원본](assets/lune-a.png) · [동작 미리보기](docs/lune-eight.webp)

휴대폰에서는 위 링크나 QR코드로 게임을 열 수 있습니다. PC에서는 [index.html](index.html)을 Chrome이나 Edge로 열면 인터넷 연결 없이도 플레이할 수 있습니다. WebGL 2를 지원하는 브라우저가 필요합니다.

게임의 이용 조건은 [LICENSE](LICENSE)에, Three.js의 MIT 라이선스 전문은 [외부 라이브러리 고지](THIRD_PARTY_NOTICES.md)에 있습니다.

![풀밭에서 여덟 방향으로 걷는 루네](docs/lune-eight.webp)

## 산책하기

- 화면의 빈 곳을 누르고 원하는 방향으로 밀어 보세요. 마우스 드래그와 방향키, WASD도 사용할 수 있습니다. 방향키 두 개를 함께 누르면 대각선으로 걷습니다. 손을 떼면 마지막으로 걸었던 방향을 보고 멈춥니다.
- 처음에는 무음입니다. 오른쪽 위 스피커를 누르면 **Sunlit Dungeon Path**와 바람, 물소리, 발소리가 함께 들립니다. 개울로 다가가면 물소리가 커집니다.
- 스피커 옆 조절 버튼으로 배경음악과 환경음의 크기를 따로 바꿀 수 있습니다. 기본값은 각각 12%와 100%입니다. 화면을 밀면 조절 창이 닫히고, 같은 브라우저에서는 음량 설정이 유지됩니다.
- 왼쪽 꽃길과 오른쪽 물가 사이의 풀밭도 걸을 수 있습니다. 큰 나무 뒤로 돌아서 출발점에 와 보세요. 새로고침하면 처음부터 시작합니다.

갈림길에서 약 3초 기다리면 오른쪽 개울에서 불어온 바람이 루네의 모자 끝 별 장식과 양 갈래 머리, 망토를 차례로 흔듭니다. 왼쪽 꽃밭까지 이어지는 바람은 10초마다 돌아옵니다. 바람을 따라 걸으면 옷자락이 더 오래 날리고, 반대쪽으로 걸으면 바람이 빨리 지나갑니다.

아래쪽이나 옆으로 조금 걸은 뒤 멈추면 루네의 눈 깜빡임과 호흡이 보입니다. 가만히 6초가 지나면 하늘을 올려다봅니다. 언제든 이동하면 곧바로 산책을 이어갑니다.

## 살구빛 오후

게임은 **살구빛 오후** 한 가지 화면으로 진행됩니다. 여행자의 발밑은 선명하고, 먼 나무는 살구빛 안개에 감싸입니다. 걷기 속도는 초당 2.1m입니다.

## 수정과 검증

Node.js 22에서 개발했습니다. 원본을 수정하면 프로젝트 폴더에서 다음 명령을 실행하세요.

```sh
npm ci
npm run sprites
npm run build
npm run build:web
npm test
npm run test:browser
```

로컬용 `index.html`은 음악을 포함합니다. `npm run build:web`은 `.checks/web-release/`에 웹용 HTML과 별도 MP3를 만듭니다. 웹에서는 처음 소리를 켤 때 곡을 불러옵니다. 곡 끝의 2.5초를 첫 2.5초와 겹쳐 재생하고, 이미 들린 도입부 다음부터 이어집니다.

마지막 검사는 설치된 Chrome을 사용합니다. 세로·가로 뷰포트에서 터치와 취소, 키보드, 초점 이탈, 배경음악 재생과 음량 조절, 재시작을 확인합니다. 실제 휴대폰의 브라우저 복귀, 발열, 로딩 시간, 3분간의 프레임 유지 여부는 별도 검증이 필요합니다.

| 파일 | 역할 |
|---|---|
| `src/music.js`, `assets/sunlit-dungeon-path.mp3` | 배경음악 로딩과 반복 구간 처리 |
| `src/world.js` | 이동 속도, 카메라 각도, 바람 주기, 지형과 충돌 |
| `src/game.js`, `src/page.html` | 입력, 카메라, 화면 구성 |
| `src/lighting.js` | 살구빛 오후의 햇빛, 그림자, 피사계 심도와 빛 번짐 |
| `src/terrain.js`, `src/art.js`, `src/garden.js`, `src/air.js` | 3D 지형, 픽셀 식생과 바위, 수면과 바람 |
| `src/traveler.js`, `src/traveler-animation.js` | 여행자의 방향, 대기 시간, 이동 거리에 따른 프레임 표시 |
| `src/wind.js` | 위치와 시간에 따른 바람 세기, 부위별 반응 속도 |
| `src/traveler-wind.js`, `assets/lune-motion.png` | 바람 세기별 64×64 자세와 지면 그림자 |
| `assets/lune-a.png`, `assets/lune-rest.png`, `tools/lune.mjs` | A안 8방향 원본과 정면·후면 대기 동작, 동작 시트 조립 코드 |
| `src/audio.js` | 발소리와 합성 환경음 |

루네의 [동작 시트](assets/lune-motion.png)는 왼쪽부터 대기 8칸과 [걷기 6칸](docs/lune-walk/64/final/walk-sheet-clean.png)입니다. 아래, 오른쪽 아래, 오른쪽, 오른쪽 위, 위, 왼쪽 위, 왼쪽, 왼쪽 아래 순서로 여덟 줄씩 묶어 바람 세기 4단계를 담았습니다. 두 걸음에 한 번 걷기 동작이 반복되고 멈추면 같은 방향에서 대기 동작이 시작됩니다. 바람은 호흡과 눈 깜빡임, 발걸음과 독립적으로 이어집니다. 이전 [64×64 시트](docs/traveler-variants/a64/README.md)와 [48×48 시트](docs/CHARACTER_BASE_48.md)는 비교용으로 남겨 두었습니다.

배경은 코드로 생성하고 나무와 풀은 카메라를 바라보는 평면에 그립니다. [참고 영상](https://www.youtube.com/watch?v=4PqxQXFkN3U)의 구도와 명암을 참고했으며 영상 속 이미지와 음원은 사용하지 않았습니다. Three.js의 MIT 라이선스는 빌드에 포함됩니다.

## 개발용 원본과 시안 기록

`npm run build:original`은 조명과 후처리 비용을 비교할 때 쓰는 원본을 `.checks/original.html`에 만듭니다. 배포 파일 `index.html`은 그대로 유지됩니다.

[시안 비교 버전 d5dbace](https://github.com/jjscontrol64-gif/jjs-simple-walking-game/tree/d5dbacea51996d975dcc1486c027738ad17da8e8)에서 이전 설정과 비교 기능을 확인할 수 있습니다. [A–D 비교 이미지](docs/looks-preview.png)와 [B·살구빛 오후·C 비교 이미지](docs/looks-bc.png)도 보관했습니다.
