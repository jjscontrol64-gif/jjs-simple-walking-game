# 여행자 정면 시안 검수

## 추가 비교 · 입을 생략한 48px 시안

[48px 입 생략본](traveler_front_48_no_mouth.png)은 [기존 48px 원본](traveler_front_48.png)에서 입 6픽셀만 피부색으로 바꿨습니다. 눈의 반사광과 양 볼의 홍조는 그대로입니다. 저장 후 다시 열어 48×48px, 인물 높이 42px(3–44행), 기준점 (24, 45), 불투명 26색, 완전 투명 1,575픽셀, 반투명 0픽셀을 확인했습니다. 실제 휴대폰 표시는 미검증입니다.

<details>
<summary>내장 이미지 생성 도구에 사용한 편집 프롬프트</summary>

Remove only the mouth in image 1 (the 48px sprite). Image 2 is its nearest-neighbor enlargement for precise reference. Fill only the four burgundy mouth pixels in the middle of the face and two coral tongue pixels below with the identical flat light peach of the surrounding skin. No mouth, no nose or other marks in the center of the face. Keep the existing coral blush pixels at both sides of the cheeks and sparkling blue eyes exactly unchanged. Every other pixel including hair, clothing, pose and silhouette remains the same. One front-facing 48x48 pixel art sprite with transparent background, no shadow or text.

편집 결과의 입 부분을 원본 격자와 팔레트에 맞춘 뒤 전체 2,304픽셀을 대조했습니다.

</details>

## 추가 비교 · 입을 생략한 32px 시안

산책 중 기본 표정에는 [입을 생략한 32px 시안](traveler_front_32_no_mouth.png)을 권장합니다. 인물 높이 84px로 맞춰 보면 눈의 반사광과 양 볼의 홍조가 남아 있고, 기존의 크게 벌린 입이 주던 들뜬 느낌이 줄었습니다. 48px에서 팔과 가방이 더 선명한 장점은 여전합니다. 차분한 표정과 후속 걷기 프레임의 수정 비용을 함께 고려하면 32px가 적합합니다. 실제 휴대폰 표시는 미검증입니다.

기존 32px 원본과 비교해 얼굴 14픽셀만 바뀌었습니다. 투명 영역과 외곽선은 같습니다. 저장한 PNG를 다시 열어 32×32px, 인물 높이 28px(2–29행), 위아래 여백 각 2px, 발밑 기준점 (16, 30), 기존 팔레트 중 25색 사용, 완전 투명 650픽셀, 반투명 0픽셀을 확인했습니다.

<details>
<summary>추가 시안 제작 프롬프트</summary>

내장 이미지 생성 도구로 표정을 검토하고 기존 32px 픽셀 격자에 맞춰 얼굴을 정리했습니다.

Edit the face of this front view game sprite. Reference 1 is the actual 32x32 sprite, reference 2 is its nearest neighbor zoom for clarity. Remove the mouth completely by filling the four dark red and two pink pixels at the center of the face with the surrounding peach skin color. No mouth, no nose, no lines or dots on the lower center of the face. Give her one tiny bright glint in each blue eye and two pixels of soft apricot blush on each cheek, keep the warm friendly expression. Keep all other pixels unchanged including orange hair, cowlick, clothing, hands, bag, pose, silhouette and scale. Strict 32x32 pixel art, transparent background, no shadow, no grid or labels.

</details>

## 최초 비교 · 입이 있는 두 시안

**48×48px를 권장합니다.** 96px 캔버스에서 보이는 인물 높이는 두 안 모두 84px입니다. 같은 크기에서도 48px 쪽이 눈동자 반사광과 앞머리 끝, 망토 아래 팔, 가방과 손의 경계를 더 또렷하게 보여 줍니다. 32px에서도 캐릭터의 위치와 두 발은 쉽게 구분됩니다. 걷기 프레임마다 가방끈의 사선, 망토 끝과 손 사이의 간격, 부츠의 명암을 다시 맞추는 부담은 32px 쪽이 작습니다.

| 원본 | 실제 크기 | 인물 높이와 행 | 좌·상·우·하 여백 | 기준점 | 불투명 색 | 투명 픽셀 | 반투명 픽셀 |
|---|---|---|---|---|---|---|---|
| [32px](traveler_front_32.png) | 32×32 | 28px, 2–29행 | 6·2·6·2px | (16, 30) | 27 | 650 | 0 |
| [48px](traveler_front_48.png) | 48×48 | 42px, 3–44행 | 11·3·11·3px | (24, 45) | 27 | 1,575 | 0 |

저장한 두 PNG를 다시 열어 모든 픽셀을 검사했습니다. 두 파일의 불투명 RGB 색상 집합이 일치하며 알파는 0과 255 두 값뿐입니다.

- 원본 1배와 정수 배율 확대에서 삐친 머리가 정수리에 이어지고 앞머리와 눈이 분리됩니다. 밑창 사이에는 각각 2px와 4px의 빈 공간이 있습니다.
- 최근접 이웃 방식으로 32px를 3배, 48px를 2배로 표시했습니다. 밝은 풀색(`#ABDA69`)에서는 망토의 짙은 외곽선이 유지됩니다. 어두운 청록색(`#163F40`)에서는 밑창의 대비가 약해져도 부츠의 밝은 가죽색과 발 사이의 틈이 보입니다.
- 실제 휴대폰에서 인물 높이를 화면의 12~15%로 맞춘 검사는 **미검증**입니다.

<details>
<summary>제작 방식과 사용 프롬프트</summary>

내장 이미지 생성 도구로 디자인을 잡고 두 원본의 픽셀을 각 격자에 따로 배치했습니다. 생성 이미지의 크기를 일괄 변환하지 않았습니다.

### 32px 디자인

Create a single tiny handmade JRPG pixel art sprite of an original cheerful woman traveler, idle full body directly FRONT facing, on transparent canvas. Reference 1 ONLY use the compact proportions of the tiny example front-facing walking-game sprites in the bottom half, head half the height, legs short, feet slightly apart. Reference 2 use character appearance and colors, including her distinctive orange bob flicking out, one hooked orange hair sprout arcing toward viewer left above crown with a visible gap, sky blue eyes, happy smile, lowered olive hood and short cape, ivory top. Translate her to a chunky authentic ultra low-res 32 by 32 pixel grid. Character exactly 28 logical pixels high centered, from row 2 to row 29, tiny boots straddling center. Hair about 16 logical pixels wide. Strong simple masses, one logical pixel dark brown outline, warm top left light and limited 24 colors, no gradients. Arms hanging relaxed, hands empty, dark brown shorts, brown leather ankle boots. Leather strap from screen left shoulder to small brown satchel on SCREEN RIGHT hip. Both feet on same baseline. Flat hard edged square pixels, no antialias or semi-transparency, no cast shadow, no floor, no text, no weapons, no accessories other than bag, no border, no grid, no background. One sprite only.

### 48px 디자인

Redraw the traveler in reference 1 by hand as a single 48x48 logical pixel art idle sprite on transparent canvas. The exact same woman facing straight forward, standing, in same clothes, same color scheme, same half-height head, feet slightly apart, relaxed empty hands. Reference 2 shows her orange flared bob with individual curving lock at the top, sky blue eyes and happy expression. One hooked cowlick toward viewer left with gap beneath. Use a 42 pixel tall sprite starting at row 3 ending on row 44, centered. Make beautiful intentional low-res pixel clusters and use the extra pixels for crisp sparkly blue eyes and a tiny open smile, distinct separation of the arms from the short olive cape, ivory blouse, dark brown shorts and leather boots. Single diagonal strap from screen left shoulder to tiny leather bag on screen right hip. Do not introduce any new details or accessories. Consistent rich dark brown pixel outline, bright upper left light. Only 27 colors, no gradients, no antialiasing. Single standing sprite, no shadow, no ground, no text or grid or background.

</details>
