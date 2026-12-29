# 배경음악과 제작 프롬프트

다섯 곡 모두 [Suno](https://suno.com)로 만들었습니다. 곡 제목은 전부 `Sunlit Dungeon Path`이고, 풍경에 맞춰 파일 이름을 나눴습니다.

모두 무료 플랜으로 만들어 저장소의 재사용 허용 범위에 들어가지 않습니다. 이용 조건은 [외부 자료 고지](../THIRD_PARTY_NOTICES.md#배경음악)에 있습니다.

| 풍경 | 파일 | 길이 | 만든 날 | 원본 |
|---|---|---|---|---|
| 살구빛 오후 (첫 배경음악) | `assets/sunlit-dungeon-path.mp3` | 2분 47초 | 2026-12-23 | [Suno](https://suno.com/song/4c5efc66-8d1c-4fc4-8300-886c62960a83) |
| 아침 안개 | `assets/sunlit-dungeon-path-dawn.mp3` | 3분 5초 | 2026-12-28 | [Suno](https://suno.com/song/40c2ea28-2aa6-4d5a-8888-e8651c23723c) |
| 노을 | `assets/sunlit-dungeon-path-dusk.mp3` | 3분 24초 | 2026-12-28 | [Suno](https://suno.com/song/921559f8-587f-47c6-b5c8-2ac9dffe7735) |
| 밤 반딧불이 | `assets/sunlit-dungeon-path-night.mp3` | 2분 51초 | 2026-12-28 | [Suno](https://suno.com/song/c2c8ea47-038a-433d-94cf-236653c770e4) |
| 비 오는 날 | `assets/sunlit-dungeon-path-rain.mp3` | 3분 25초 | 2026-12-28 | [Suno](https://suno.com/song/5185ff53-ee3a-474c-8ff5-7d156ab40576) |

비가 오면 시간대와 관계없이 비 오는 날의 곡이 나옵니다. 풍경과 곡의 연결, 반복할 때 겹치는 길이는 `src/music.js`에서 조정합니다. 음원 파일은 받은 그대로이고, 반복 처리는 재생할 때 합니다.

## 프롬프트

아침 안개, 노을, 밤 반딧불이, 비 오는 날의 프롬프트는 제작 전에 제안한 원문입니다. Suno에 넣을 때 고쳤다면 이 문서도 함께 고쳐 주세요.

### 살구빛 오후

```text
Late 2000s Japanese dungeon-crawler RPG field theme; 100 BPM, D major, gentle walking pulse with steady energy; flute and bright FM synth share a memorable singable lead melody over fingerpicked acoustic guitar arpeggios, FM electric bass, light brushed percussion and glockenspiel accents. Warm sampled string counter-melody returns on the final phrase; fresh and adventurous with a touch of nostalgia, instrumental, sparse and clear mix with each part clearly separated and a seamless loop feel.
```

### 아침 안개

```text
Late 2000s Japanese dungeon-crawler RPG early morning field theme; 84 BPM, D major with airy Lydian color, slow gentle walking pulse; soft breathy flute carries a simple memorable singable melody, answered by glassy FM electric piano; sparse fingerpicked acoustic guitar harmonics, warm sampled string pad, light glockenspiel dew-drop accents, very soft FM bass, no drums. Misty, hushed and hopeful, gradually brightening on the final phrase; instrumental, sparse and clear mix with each part clearly separated and a seamless loop feel.
```

### 노을

```text
Late 2000s Japanese dungeon-crawler RPG sunset field theme; 90 BPM, G major with bittersweet minor chords, relaxed homeward walking pulse; mellow ocarina-like flute and warm FM synth share a memorable singable lead melody over fingerpicked nylon guitar arpeggios, round FM electric bass and soft brushed percussion. Warm sampled string and solo cello counter-melody rises on the final phrase; golden, nostalgic and tender but not sad, instrumental, sparse and clear mix with each part clearly separated and a seamless loop feel.
```

### 밤 반딧불이

```text
Late 2000s Japanese dungeon-crawler RPG quiet night field theme; 72 BPM, B minor resolving to D major, slow calm drifting pulse; celesta and soft bell-like FM synth play a memorable lullaby-like lead melody with wide spaces between phrases, low flute answers; sparse acoustic guitar arpeggios, warm sub-soft FM bass, gentle string pad, tiny twinkling glockenspiel accents like fireflies, no drums. Peaceful, mysterious and safe, never dark or scary; instrumental, sparse and clear mix with each part clearly separated and a seamless loop feel.
```

### 비 오는 날

```text
Late 2000s Japanese dungeon-crawler RPG rainy day field theme; 80 BPM, F major with gentle jazzy seventh chords, unhurried walking pulse; mellow FM electric piano and soft clarinet share a memorable singable lead melody over muted acoustic guitar arpeggios, round FM electric bass and very light brushed percussion; pizzicato strings and marimba make playful raindrop-like accents. Cozy, reflective and quietly cheerful, instrumental, no rain sound effects, sparse and clear mix with each part clearly separated and a seamless loop feel.
```

### 제외 요소

새 네 곡과 함께 제안한 제외 요소(Exclude)입니다. 빗소리는 게임에서 따로 나므로 곡에서는 뺐습니다.

```text
vocals, choir, heavy drums, EDM, distorted guitar, rain sounds, nature ambience
```
