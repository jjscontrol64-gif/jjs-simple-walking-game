# 여행자 4방향 기본 자세

[가로형 시트](../traveler_base_48.png)는 192×48px이며, 왼쪽부터 48×48px씩 간격 없이 나뉩니다. 각 칸은 방향별 정지 자세 한 장입니다. 왼쪽과 오른쪽은 화면에서 인물이 바라보는 방향입니다.

| 칸 | 표시 방향과 개별 PNG | 시작 x | 불투명 색상 수 | 가방 위치 |
|---|---|---:|---:|---|
| 0 | [정면 ↓](../traveler_front_48_no_mouth.png) | 0 | 26 | 화면 오른쪽 |
| 1 | [후면 ↑](../traveler_back_48_no_mouth.png) | 48 | 21 | 화면 왼쪽 |
| 2 | [왼쪽 ←](../traveler_left_48_no_mouth.png) | 96 | 26 | 가까운 쪽 팔 뒤 |
| 3 | [오른쪽 →](../traveler_right_48_no_mouth.png) | 144 | 26 | 몸에 가려짐 |

## 정렬과 검수

각 칸의 왼쪽 위 경계를 (0, 0)으로 두고 지면 기준점을 (24, 45)에 맞췄습니다. 4방향 모두 3~44행에 그려져 인물 높이는 42px입니다. 측면에서는 양발이 겹치고 발끝이 진행 방향을 향합니다. 방향을 바꿀 때는 투명 여백을 유지해야 발 위치가 맞습니다.

저장된 PNG를 다시 읽어 알파가 0 또는 255인지, 모든 색이 기존 정면의 26색 안에 있는지 확인했습니다. 시트의 9,216픽셀은 개별 PNG와 일치하며 기존 정면의 SHA-256 해시는 그대로입니다. 밝은 풀색과 어두운 청록색에서 2배 확대해 확인했습니다. 실제 휴대폰과 게임 엔진 표시는 미검증입니다.

<details>
<summary>제작 방식과 방향별 프롬프트</summary>

내장 이미지 생성 도구에 입을 생략한 정면 원본의 최근접 이웃 확대본을 참조 이미지로 제공했습니다. 각 방향의 형태를 잡은 뒤 48px 격자에 원본 팔레트로 다시 그렸습니다. 각 요청에는 공통 문단에 방향별 문단 하나를 이어서 사용했습니다.

**공통**

Use the attached approved front sprite as the precise character model. Make one new orthographic standing pose for the same original tiny pixel art traveler. Keep exactly the same proportions: head half the total height including one curled cowlick, short flared orange bob with warm gold highlights, olive short hooded cape with thin gold hem, ivory blouse, dark brown shorts, brown ankle boots and small leather crossbody satchel worn on her own LEFT hip. Relaxed arms down, empty hands. Feet planted, no walk. 48 by 48 logical pixels, figure 42 logical pixels high, centered, 3 pixels top and bottom clear. Same dark brown 1-pixel contour and limited flat colors, light from upper left. Transparent background, no ground, no shadow, no text, no extra frames, no other accessories.

**후면**

Strictly REAR VIEW. Her back is facing the viewer. Back of orange bob with one tuft curving to screen right, no face or eyes. Show lowered olive hood, the short flaring cape with soft folds and gold hem, the strap from screen right shoulder to bag on SCREEN LEFT at waist, backs of both boots.

**왼쪽**

Strict side profile facing SCREEN LEFT, looking left, toes pointing left, hair trailing right. Show the character's left side and the small brown leather satchel prominently on the near hip slightly behind her arm. Show just one sparkling sky blue eye and tiny peach blush, NO MOUTH.

**오른쪽**

Strict side profile facing SCREEN RIGHT, looking right, toes pointing right, hair trailing left. Show the character's right side, the bag is on her far hip so is hidden. Brown strap drops from the visible shoulder. One sparkling sky blue eye and tiny peach blush, NO MOUTH.

</details>
