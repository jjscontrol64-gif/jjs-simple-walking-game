# 여행자 A · 64×64 네 방향 대기와 걷기

[게임](../../../index.html)에서 방향키나 드래그로 이동하면 여행자의 위치에 따라 머리카락과 망토가 주변 풀과 함께 움직입니다. [바람이 지나가는 장면](../../meadow-wind.webp)을 확인해 보세요.

## 게임에 적용한 바람 시트

[바람 시트](../../../assets/traveler-wind.png)는 896×1024이며 64×64 칸이 가로 14개, 세로 16개입니다. 4개 행이 한 묶음으로 정면, 후면, 화면 왼쪽, 화면 오른쪽 순서입니다. 아래 묶음으로 갈수록 바람이 강해집니다.

- 0–5열은 원본의 0, 1, 2, 4, 5, 13번 자세입니다. 호흡과 눈 깜빡임에 쓰입니다.
- 6–13열은 원본의 14–21번 걷기 자세입니다. 이동 거리 0.92m마다 반복합니다.
- 정수리, 단발 끝, 망토는 같은 열에서 서로 다른 세기의 행을 읽습니다. 정수리가 먼저 움직이고 망토가 가장 늦게 돌아옵니다. 그림자에도 같은 자세를 사용합니다.

## 원본 동작 미리보기

[동작 미리보기](index.html)에서 방향, 동작과 배경을 바꿀 수 있습니다. 재생 중 아래의 번호를 선택하면 그 자세에서 멈춥니다. 배경은 게임에서 캡처한 정지 화면입니다.

![네 방향 대기와 걷기](four-directions.gif)

[PNG](../../../assets/traveler-a64.png)는 1408×256이며, 64×64 칸이 가로 22개, 세로 4개입니다. [재생 정보](../../../assets/traveler-a64.json)의 행과 열은 0부터 셉니다. 각 행은 정면, 후면, 화면 왼쪽, 화면 오른쪽 순서입니다. 가방은 인물의 왼쪽 허리에 있으며 오른쪽을 볼 때는 몸 뒤에 가려집니다.

| 열 | 동작 | 재생 방법 |
|---|---|---|
| 0–13 | 대기 | 5.4초 동안 22단계를 재생합니다. 후면은 눈을 깜빡일 때 같은 자세를 유지합니다. |
| 14–21 | 걷기 | 실제 이동 거리 0.92m마다 8칸을 순서대로 재생합니다. 14번과 18번이 좌우 발의 착지입니다. |

두 시트 모두 발밑 기준점은 (32, 60)입니다. 원본 미리보기에서는 대기 중 정해진 순서대로 머리카락과 망토가 움직입니다.

## 정면 대기 원본

- [idle-front.png](idle-front.png)는 896×64 투명 PNG입니다. 64×64 칸 14개를 간격 없이 한 줄로 배치했습니다.
- [frames](frames)의 00.png부터 13.png까지는 시트를 각각 나눈 PNG입니다. 00.png가 기본 자세입니다.
- [idle-front.json](idle-front.json)의 sequence를 순서대로 재생합니다. frame은 0부터 시작하며 가로로 frame × 64 위치에서 한 칸을 읽습니다. durationMs는 해당 자세를 유지할 시간입니다. 22단계가 끝나면 처음으로 돌아갑니다.
- 두 발 사이의 지면 기준점은 왼쪽 위에서 (32, 60)입니다. 48×48 A안의 (24, 45)와 비율이 같으므로 같은 표시 크기를 사용합니다. 최근접 필터를 쓰고 프레임마다 투명 여백을 자르지 않습니다.
- [idle.gif](idle.gif)는 6배 확대해 5.4초 동안 반복하는 확인용 파일입니다.

| 칸 번호 | 동작 |
|---|---|
| 00–03 | 어깨가 들리고 머리와 삐친 머리카락이 따라오는 들숨 |
| 04–05 | 반쯤 감은 눈과 완전히 감은 눈 |
| 06–09 | 머리카락과 망토가 화면 왼쪽으로 날리는 모습 |
| 10–12 | 바람이 잦아들면서 옷과 머리카락이 돌아오는 모습 |
| 13 | 어깨가 먼저 내려오는 날숨 |

## 제작 기록

정면 원화에서 [후면과 두 측면](turnaround.png)을 내장 이미지 생성 도구로 확장했습니다. 기본 자세의 색과 비율을 맞춘 뒤 발, 팔, 망토, 가방 위치를 프레임별로 작업했습니다. 후면과 측면 원화에 사용한 프롬프트입니다.

A single landscape character turnaround concept sheet with three separate whole-body designs in one evenly spaced row on transparent background. Use the supplied front sprite as the exact character identity, pixel style, design and proportions reference. Show only these 3 new views: LEFT third = back view directly facing away, MIDDLE third = exact profile facing to screen LEFT, RIGHT third = exact profile facing to screen RIGHT. Zero three-quarter views. All three are standing with arms relaxed, boots flat on the same baseline. Leave gaps; include each entire sprout of hair and each sole. Same small chibi adult woman traveler two heads tall, oversized round fiery orange bob with outward flicked ends, sun-yellow pixel highlights at top left, a single curled cowlick on the crown. One visible vivid blue eye in each profile, blush, no mouth. Olive short hooded cape with lowered hood showing folds on the back, single gold trim, puffy ivory blouse sleeves, chocolate brown shorts, bare hands, brown ankle boots. Important: her small buckled leather satchel is at her anatomical left hip. Visible on SCREEN LEFT in rear view, visible behind her arm in the middle profile, hidden in last profile. Strong dark pixels and chunky deliberate clusters, authentic clean pixel art like the input, equal sprite height. No framing, text, panels, shadows on the ground, scenery, props, extra poses or accessories.

내장 이미지 생성 도구에서 [기존 A안](../art/A.png)을 참조해 [새 원화](art.png)를 만들었습니다. 원화의 색과 실루엣을 64×64 픽셀 격자에 맞추고, 눈과 의상 및 바람에 반응하는 부분을 프레임별로 정리했습니다. 아래는 원화에 사용한 프롬프트입니다.

Redraw the reference A at the next pixel-art resolution tier as a deluxe polished 64×64 logical game sprite on a genuinely transparent canvas. Keep her identity and silhouette very close. Show ONE adult woman as a super-deformed TWO HEADS TALL tiny RPG traveler, same huge head taking HALF the entire height, very short limbs, same proportions, stance facing DIRECTLY FORWARD, feet apart, both hands at sides and both soles level. Entire sprite centered with margin above and below. Single curled cowlick arcing toward screen left, flared rich orange short bob with three graceful overlapping bangs. Keep no mouth and no nose, big vivid ocean blue eyes with single sparkling glints, two little peach cheek blushes. Short olive hooded cape with hood down, tiny gold diamond clasp at neck, ivory shirt, short chocolate brown shorts, slim leather cross-body strap from SCREEN LEFT shoulder to small leather satchel on SCREEN RIGHT hip with a gold square buckle, two short sturdy brown ankle boots. Bare hands. Upgrade the pixel clusters: sculpt the hair with deliberate stepped warm yellow sun streaks and burnt orange and auburn shading at tips, a few folded pleats on olive cape, thin ochre trim, golden boot buckles. Exquisite highly legible game-ready pixel art. Selective warm outlines. Use large uniform sharply defined square pixels, no smooth lines or gradients. Light from top left. No props, text, shadow on floor, background, panels, extra character or border.
