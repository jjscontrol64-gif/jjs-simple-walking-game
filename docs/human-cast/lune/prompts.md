# 루네의 표정 연구

[비교 화면](index.html) · [64픽셀 스프라이트 시트](cast.png)

Codex 내장 ImageGen의 참조 이미지 편집 기능으로 투명 배경의 정면과 후면 원화를 만들었다. 모든 안은 [04 루네](../art/04.png)를 첫 번째 참조로 사용했다. A에는 [11 설아](../art/11.png), B에는 [12 마루](../art/12.png), C에는 설아와 마루를 순서대로 추가했다.

## 64픽셀에서 조정한 부분

실제 게임에서 보이는 크기를 기준으로 눈의 하이라이트와 볼, 입 모양을 조정했다. 원화에 대한 첫 해석과 최종 도트에는 차이가 있다. 시트는 위에서부터 기존 루네, A, B, C 순서로 왼쪽이 정면이고 오른쪽이 후면이다.

- [A](sprites/02.png)는 기존 루네의 얼굴만 손봤다. 설아의 작은 입과 홍조를 반영해 분홍빛 입을 두 픽셀로 그렸다. 뒷모습은 기존과 동일하다.
- [B](sprites/03.png)는 마루처럼 눈을 세로로 길게 그리고 입을 생략했다. 모자와 옷에 넓은 면으로 명암을 넣었다.
- [C](sprites/04.png)는 볼에 색을 더하고 눈과 눈 사이에 여백을 남겼다. 작은 미소는 이 시안에만 남겼다.

## 공통 프롬프트

아래 $ 자리에 각 시안의 지시문을 넣었다.

This is a precision art-direction study for a cozy top-down pixel game, not a costume study. Make an edited sprite turnaround asset, preserving the identity of the character in REFERENCE 1, Lune, the little purple witch. Image 1 is the sole source of the character, costume, hairstyle, silhouette, dimensions and poses. Other images are ONLY face and pixel-technique references. Absolutely no borrowing any clothes, headgear, colors, props, flowers or design features from them. Keep both poses of the exact same Lune from reference 1, with identical floppy dark plum witch hat, gold-edged purple hatband with gold crescent moon on the front only, dangling gold star from the bent hat tip to viewer’s right in front and left in back, silver lavender twin braids, small gold star clasp, lilac sleeves, deep purple cloak with narrow gold edging, one large golden four-pointed star centered on back, short purple boots. No other symbols or accessories. Do not change outfits. 
STUDY: $
OUTPUT: Wide horizontal 2:1 transparent sprite sheet, exactly two full-body figures of Lune. LEFT CELL front facing straight at us, center x25%. RIGHT CELL directly from the back turned 180 degrees, absolutely no face in rear view, center x75%. Standing idle on same baseline in reference's identical relaxed stance. Same height, chibi 2 heads tall, large head small body. Whole hat and feet fully inside both square frames with clear margins. Classic clean hand-placed low resolution 16 bit game sprite, an authentic tiny 56px tall pixel sprite blown up with nearest neighbor with crisp chunky stepped edges, dark-purple 1pixel outlines. Not a drawing with pixel filter. NO smoothing or bloom. No scenery, text, labels, dividers, frame, floor, ambient or ground shadow.

## [A 원화](art/02.png)

A. Keep the exact sprite from reference 1 including the original rear, its original lilac shading, hair highlights and pose unchanged. ONLY change her facial expression and eyes. Take the soft gentle happy expression from image 2. Under the hat, give her a clearly visible tiny U-shaped closed smile, tender curved upper eyelids, open dark warm blackberry anime eyes with bright cream glints, two vivid warm coral blush dabs under each eye, a delighted friendly relaxed expression. Make the smile and round warm cheeks especially readable even at 64 pixels. Keep both eyes open. No other change.

## [B 원화](art/03.png)

B. Re-pixel the same Lune front and back in the clean iconic GRAPHIC LANGUAGE of image 2, the boy's economical bold pixel clusters and calm inquisitive neutral expression only. Make her face a little wider within the same hat, clear warm peach skin, two vertical narrow dark oval button eyes, each just two pixels wide and five high with a single white square highlight each, tiny dark short dash for mouth. Calm curious stare, no smile. Minimal blush. Sculpt light lavender hair like soft distinct chunks with flat planes of color on her fringe and both braids. Simplify the values on the witch hat and gown to large clearly separated planes of shadow, midtone and highlight and strong crisp outlines. Avoid stray glitter, texture, sparkle, stippling, dithering or gradients. Keep ornate details limited to the exact existing gold crescent and stars. No sailor motifs.

## [C 원화](art/04.png)

C. Blend the warmth of the pink-haired girl's facial expression (image 2) with the tiny calm open eyes, gentle negative space on the face, simplified graphic contrast and decisive clean low-res pixel clusters of image 3, retaining all Lune's purple witch details. Let her rounded peach cheeks show a bit more beneath the hat and between braids, lift the brim a tiny amount so the face has room to breathe. Two cute vertical plum eyes slightly rounded at the top, single white glint in each, a tiny deliberate curved smiling closed mouth (only 3-4 game pixels wide), two soft pink blush bars. Natural quiet contentment, approachable. Keep eyes open. Sculpt cool lilac braids, warm pale cream highlights on bangs, simplify into large solid violet color clusters with clear shadow planes across hat and robe, three values in each, crisp dark purple outline. Keep stars and crescent unchanged. No gradients, texturing or isolated glitter.
