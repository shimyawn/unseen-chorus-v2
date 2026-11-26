# 프리쇼 애니메이션 — 스토리보드 (2026-11-27, 2차)

하연: "모든 사람에게 아우라가 있다. 그런데 잃어버렸다… 그걸 보는 법을, 듣는 법을." · "제대로 애니메이션: 정석 모션, 몰랑몰랑한 젤리 점프, 단순 페이드 금지, 풀샷으로 때우지 말고."
파일: preshow.html (브라우저에서 바로 재생, ?t=초 로 건너뛰기, ?name= 로 장치 이름 변경) · 렌더: python3 scripts/render-preshow.py · 66초, 1920×1080, 30fps.

## 모션 원칙
- 모든 움직임은 젤리 점프 하나로 만든다: 준비(납작) → 도약(길쭉) → 포물선 → 착지(납작) → 출렁이며 정착. 부피는 유지(가로 = 1/√세로).
- 등장은 스프링 팝, 감정은 몸의 기울기와 점프 크기로(얼굴 없음): 신나면 높이, 지치면 낮고 느리게, 놀라면 뒤로 젖힘.
- 자막은 단어 하나씩 통통 튀며 들어오고, 떨어지며 나간다.
- 장면 전환: 아이리스, 오버슈트 스냅 줌, 휩 팬, 암전 컷, 링 와이프, 충격파. 페이드 없음.

## 샷 리스트
| # | 시간 | 샷 크기 | 화면 | 모션 | 자막 | 다음 샷으로 |
|---|---|---|---|---|---|---|
| 1 | 0–2.6 | 인서트 | 어둠 속 빛 한 점 | 심장 박동처럼 두 번씩 뜀 | Everybody is born with an aura. | 아이리스 오픈 |
| 2 | 2.6–4.2 | 클로즈업 | 갓 태어난 丙火(태양) | 스프링 팝으로 등장, 첫 점프 | (이어짐) | 스냅 줌아웃 |
| 3 | 4.2–8.5 | 미디엄 | 친구 셋(甲 壬 辛)이 양옆에서 뛰어 들어옴 | 두 번 점프로 입장, 넷이 박자 맞춰 점프 ×2 | It arrived with you, on the day you came into the world. | 스냅 줌아웃 + 스트리크 |
| 4 | 8.5–13 | 와이드 | 13명이 더 팝, 총 17명 | 안쪽에서 바깥으로 파도타기 점프 ×2 | — | 휩 팬 |
| 5 | 13–17.9 | 클로즈업 | 태양 | 점프가 점점 작아짐 → 발끝부터 색이 빠져 올라감 → 축 처짐 | Then, somewhere along the way, we stopped seeing it. | 스냅 줌아웃 |
| 6 | 17.9–20.2 | 와이드 | 모두 | 도미노처럼 차례로 '푸슉' 꺼짐 | We forgot how to see it. How to hear it. | 푸시 인 |
| 7 | 20.2–22.7 | 클로즈업 | 마지막 남은 丁火(촛불) | 좌우를 두리번, 꺼짐 | (이어짐) | 암전 컷 |
| 8 | 23–28 | 인서트 | 장치: 눈이 그려지고 깜빡, 유리 윤곽이 선으로 그려짐 | 이름 글자가 하나씩 점프해 착지 | AURASCOPE — An instrument for finding it again. | 카메라 풀백 |
| 9 | 28–32.3 | 미디엄 | 회색 사람이 왼쪽에서 등장 | 지친 작은 점프 4번 → 발견(뒤로 젖힘, !) → 큰 점프 2번 | Stand in front of it. | 푸시 인 |
| 10 | 32.3–35 | 미디엄 클로즈 | 유리 앞에 섬. 생일이 한 글자씩 찍힘, 스캔 바가 내려옴 | 대기 호흡 | Tell it the day you were born. | 스냅 푸시 인 |
| 11 | 35–39.9 | 클로즈업 | 깊게 웅크렸다가 큰 나무로 터져 나옴 | 변신 버스트 + 충격파 링 + 기쁨의 점프 ×2 | You are Wood — a great tree. / It is your nature to keep growing. | 풀백 |
| 12 | 39.9–46 | 투샷 | 두 번째 회색 사람이 오른쪽에서 쭈뼛쭈뼛. 나무가 손 흔들듯 흔들 | STAND CLOSER 팝 → 둘 다 다가옴 → 스캔 → 물방울로 변신 | Come with someone, | 푸시 인 |
| 13 | 46–51 | 클로즈 투샷 | 물의 빛이 나무로 흐름, 나무가 자람 | 둘이 박자 맞춰 점프 ×3 | and it shows what you are to each other. · WATER FEEDS WOOD 水生木 | 링 와이프 |
| 14a | 51–52.2 | 미디엄, 색면 배경 | 庚金 vs 甲木 | 물러났다 돌진 → 쾅 → 꽁 → 별 | CRASH! | 링 와이프 |
| 14b | 52.2–53.4 | 〃 | 戊土 vs 壬水 | 부풀어 한입에 꿀꺽, 헤헤 | GULP! | 링 와이프 |
| 14c | 53.4–54.6 | 〃 | 丙火 × 2 | 쌍둥이 점프 | TWINS! | 링 와이프 |
| 15 | 54.6–57.6 | 클로즈업 → 와이드 | 나무가 월드 한가운데서 크게 점프 | 착지 충격파가 퍼지며 회색 군중이 차례로 자기 아우라로 켜지고 점프 | — | 크레인 풀백 |
| 16 | 57.6–65 | 와이드 | 아우라로 가득한 월드 | 파도 점프 계속 | Come closer. · AURASCOPE · CLOSER — everybody has their own aura · SHIM YEON 심연 · 10–18 DEC 2026 | 아이리스 클로즈 |
| 17 | 65–66 | 인서트 | 빛 한 점 | — | — | 끝 |

## 아직 없는 것
소리(오행 음: 켜질 때 宮商角徵羽, 꺼질 때 무음), 내레이션, 한국어·중국어 자막판.

## Third cut — 27 Nov 02:40
- Picture: every sprite has a roomier box and is painted at the size of its closest shot, so no halo is cut and nothing is stretched. The jewel moved out of the hero's close-up; "You are Wood" sits beside the tree instead of across it.
- Sound: `scripts/preshow-sound.py` synthesizes the effects and a quiet bed in C pentatonic (each character jumps on its element's note) and mixes the narration → `assets/preshow-sound.m4a`. `scripts/render-preshow.py` puts it on the film; in the browser, click once to start with sound.
- Narration: a synthetic voice (Kokoro, `bf_emma`) reading the eleven lines in `NARRATION`. Replace the n*.wav files with a recording to use a real voice.

## Fourth cut — 27 Nov 03:25
Narration and captions rewritten as a teaser (Hayeon: "이게 뭐하는건지를 보여주는 티저"): what it is (an installation, a mirror with a camera and a keypad), what you do (step up, type your birthday, bring someone), what you get (your aura in light, what you are to each other, a world of everyone who came), and the dates.

## Fifth cut — 27 Nov 03:40
- Losing the aura now takes the form too: each figure becomes a dark, slender human silhouette and trudges off (small slow steps, a lean, soft footfalls) instead of standing as a grey copy of itself.
- "You are Wood. A great tree." is spoken by a second voice (`bm_george`): the instrument's own. The narrator follows with what it did.

## Sixth cut — 27 Nov 04:35
The title is now 氣色 · 기색 · The Colour of Qi. Captions, narration ("The Colour of Qi is an installation…", "This is the Aurascope…") and the end card follow; AURASCOPE stays as the instrument's name.
