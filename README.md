# 바람이 지나는 풀밭

[웹에서 플레이](https://jjs-simple-walking-game.vercel.app/) · [모바일 QR코드](docs/mobile-qr.png) · [기획서](docs/GAME_BLUEPRINT.md) · [캐릭터 시트](docs/CHARACTER_BASE_48.md)

휴대폰에서는 위 링크나 QR코드로 게임을 열 수 있습니다. PC에서는 [index.html](index.html)을 Chrome이나 Edge로 열면 인터넷 연결 없이도 플레이할 수 있습니다. WebGL 2를 지원하는 브라우저가 필요합니다.

게임의 이용 조건은 [LICENSE](LICENSE)에, Three.js의 MIT 라이선스 전문은 [외부 라이브러리 고지](THIRD_PARTY_NOTICES.md)에 있습니다.

![초원 갈림길에서 시작하는 여행자](docs/meadow-preview.png)

## 산책하기

- 화면의 빈 곳을 누르고 원하는 방향으로 밀어 보세요. 마우스 드래그와 방향키, WASD도 사용할 수 있습니다. 손을 떼면 멈춥니다.
- 오른쪽 위 스피커를 누르면 바람과 발소리가 들립니다. 개울로 다가가면 물소리가 커집니다. 처음에는 무음입니다.
- 왼쪽 꽃길과 오른쪽 물가 사이의 풀밭도 걸을 수 있습니다. 큰 나무 뒤로 돌아서 출발점에 와 보세요. 새로고침하면 처음부터 시작합니다.

## 수정과 검증

Node.js 22에서 개발했습니다. 원본을 수정하면 프로젝트 폴더에서 다음 명령을 실행하세요.

```sh
npm ci
npm run build
npm test
npm run test:browser
```

마지막 검사는 설치된 Chrome을 사용합니다. 세로·가로 뷰포트에서 터치와 취소, 키보드, 초점 이탈, 소리 버튼, 재시작을 확인합니다. 실제 휴대폰의 브라우저 복귀, 발열, 로딩 시간, 3분간의 프레임 유지 여부는 별도 검증이 필요합니다.

| 파일 | 역할 |
|---|---|
| `src/world.js` | 이동 속도, 카메라 각도, 바람 주기, 지형과 충돌 |
| `src/game.js`, `src/page.html` | 입력, 카메라, 화면 구성 |
| `src/terrain.js`, `src/art.js`, `src/garden.js`, `src/air.js` | 3D 지형, 픽셀 식생과 바위, 수면과 바람 |
| `src/traveler.js`, `src/audio.js` | 기존 캐릭터의 간이 보행과 합성 환경음 |

기획서의 40프레임 애니메이션은 보류했습니다. 기존 `traveler_base_48.png`의 발 디딤을 이동 거리에 맞춰 간단히 표현합니다. 배경은 코드로 생성하고 나무와 풀은 카메라를 바라보는 평면에 그립니다. [참고 영상](https://www.youtube.com/watch?v=4PqxQXFkN3U)의 구도와 명암을 참고했으며 영상 속 이미지와 음원은 사용하지 않았습니다. Three.js의 MIT 라이선스는 빌드에 포함됩니다.
