# 카메라 감지 벤치 (QA, 10 Dec 2026)

관람객이 카메라 앞에 서거나 서지 않는 2000가지 장면을 합성해 `js/vision.js`의 감지(포즈 + 얼굴 보조)를 돌려 보는 도구예요.
전시 화면과 같은 기하(웹캠 1920×1080, 세로 화면 1080×1920 → 화면에 보이는 띠 x≈656..1264)로 `tests/vision-bench.html`을 띄워요.

## 준비
```bash
python3 -m venv ~/qi-qa/venv && . ~/qi-qa/venv/bin/activate
pip install playwright opencv-python-headless numpy pillow qrcode && python -m playwright install chromium
export QA_DIR=~/qi-qa          # 재료와 결과가 놓이는 곳
```
재료: COCO val2017 사람 주석(`$QA_DIR/dl/coco/annotations/person_keypoints_val2017.json`, `instances_val2017.json`)에서 고른
사람 잘라내기(`$QA_DIR/dl/coco/selection.json` + `img/`, `bg/`). 선택 기준: 코·두 눈·두 어깨가 보이고 높이 260px 이상, 가장자리에
잘리지 않은 사람 420명(373장), 사람이 없는 실내 배경 120장.

## 장면 만들기 · 돌리기 · 읽기
```bash
python -I tests/bench/gen_scenarios.py $QA_DIR/scenes 2000        # 장면 2000장 + manifest.jsonl(정답)
STEPS=8 python tests/bench/run_bench.py $QA_DIR/scenes $QA_DIR/results.jsonl 3   # 페이지 3개로 병렬, 이어서 돌릴 수 있어요
python -I tests/bench/analyse.py $QA_DIR/scenes $QA_DIR/results.jsonl       # 종류·태그별 감지율, 오탐, 놓친 장면
```
장면 종류: 빈 방, 한 명(가운데/치우침/띠 가장자리/띠 밖), 둘, 셋~다섯, 지나가는 사람, 뒷모습, QR 든 사람, QR로 얼굴 가린 사람,
마스크, 모자, 어린이, 휠체어, 아주 가까이, 포스터 얼굴만, 폰 화면 속 얼굴, 멀리 뒤의 사람들, 옆모습, 손 든 사람, 겹침, 거꾸로 달린
카메라, 바닥에 앉음, 기대어 들여다봄, 머리 잘림 — 거기에 조명(어둡게/밝게/색온도/역광), 화질(흐림/움직임 번짐/노이즈/JPEG), 기울기.

프레임은 거울상이에요: 결과의 x는 `1920 - 이미지 x`.

## 2단계: 가짜 웹캠으로 흐름까지
```bash
python -I tests/bench/make_flow_videos.py $QA_DIR/flow     # Y4M 영상 8개 + scenarios.json
python tests/bench/run_flow.py $QA_DIR/flow                 # aura.html을 가짜 웹캠으로 열고 상태·전송을 기록
```
