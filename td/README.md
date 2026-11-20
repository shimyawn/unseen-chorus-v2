> 2026-11-20: 웹으로 매핑하기로 했어요 → docs/WEB-MAPPING.md. 이 폴더는 기록으로 남겨 둬요.

# CLOSER — 월드를 TouchDesigner에서 프로젝션 매핑하기

월드(world.html)를 TouchDesigner의 **Web Render TOP**으로 불러와서, 워프(Stoner 또는 Corner Pin)를 거쳐 프로젝터 창으로 내보내는 구성.
카메라 화면(aura.html)은 지금처럼 크롬에서 돌리고, 둘은 서버를 통해 연결돼 (`world.html?relay=1`).

## 처음 한 번: 네트워크 만들기
1. 터미널
   ```
   cd ~/Downloads/CLOSER/01_code_version-new
   python3 scripts/serve.py 8080
   ```
2. 크롬: `http://localhost:8080/aura.html` (카메라 화면, 평소처럼)
3. TouchDesigner 새 프로젝트 → Textport 열기 (Dialogs → Textport, 또는 Option+T) → 아래 한 줄 붙여 넣고 Enter
   ```
   exec(open('/Users/simhayeon/Downloads/CLOSER/01_code_version-new/td/build_closer_td.py', encoding='utf-8').read())
   ```
4. `/project1/CLOSER`가 생겨. File → Save As… `CLOSER_world_mapping.toe`로 저장하면 다음부터는 이 .toe만 열면 돼.

## 구성
```
web_world (world.html?relay=1) ─┐
                                 ├─ show(스위치) ─ level ─ stoner / cornerpin ─ OUT ─→ projector(Window COMP)
web_grid  (mapgrid.html)        ─┘
sound: 월드의 소리 → Mac 오디오 출력
```

## CLOSER 파라미터 페이지 (CLOSER 컴포넌트 선택 → 파라미터 창)
| 항목 | 설명 |
|---|---|
| Server | `http://localhost:8080` |
| World page | `world.html?relay=1` (라이트로 보려면 `world.html?relay=1&theme=light`) |
| Projector width / height | 기본 1920 × 1200 (PT-MZ880W, WUXGA) |
| Show | World / Mapping grid |
| Brightness · Gamma · Contrast | 공간·프로젝터에 맞춰 조정 |
| Projector monitor | 프로젝터가 연결된 모니터 번호 (0 = 맥 화면) |
| Open / Close projector window | 프로젝터로 출력 |
| Reload the pages | 페이지 새로고침 |

## 매핑 순서
1. Show = **Mapping grid** → Open projector window
2. 워프
   - **Stoner**가 로드됐으면: stoner 선택 → 편집 화면에서 네 모서리 드래그, 곡면이면 그리드 포인트 추가 (값은 .toe에 저장됨)
   - Stoner를 못 찾았으면 **Corner Pin TOP**: Pin 페이지에서 네 모서리 조정. (Palette → Mapping → Stoner를 끌어다 level과 OUT 사이에 넣어도 됨)
3. Show = **World**로 바꾸고 밝기·감마 조정
4. 저장

## 알아 둘 것
- 빌드 스크립트는 TouchDesigner 버전마다 이름이 다른 파라미터가 있으면 멈추지 않고 Textport에 목록만 보여 줘. 그 항목만 손으로 설정하면 돼.
- 월드 단축키(H 등)는 web_world 뷰어를 클릭한 뒤 누르면 돼.
- 관객 폰(QR)은 그대로 서버에 연결되니 TouchDesigner와 상관없이 동작해.

## 2026-11-19 저녁: 지금 쓰는 구성 (td/CLOSER_world_mapping.toe)
- **맥 화면 = 카메라**: 크롬에서 `http://localhost:8080/aura.html` (평소처럼).
- **프로젝터 = 월드**: `/project1/kantanMapper`가 내보내. 화면 전체를 채우는 네모(Rectangle) 하나에 `/project1/CLOSER/level`이 텍스처로 들어가 있어
  (level = World / Mapping grid 전환 + 밝기·감마·콘트라스트가 적용된 그림). kantan의 출력 창은 디스플레이 1, Fill.
  - 모서리 맞추기: `kantanMapper` 선택 → **Open Kantan Window** → 네모의 꼭짓점을 드래그. 출력 창이 닫혔으면 그 창의 **Toggle Output**.
  - CLOSER 안의 stoner → OUT → projector 창은 그대로 남아 있지만 지금은 쓰지 않아 (Stoner로 바꾸고 싶을 때 CLOSER 페이지의 Open projector window).
- **페이지 새로고침**: `CLOSER` 노드 선택(안에 들어가 있으면 `u`) → 파라미터 창(`p`) → CLOSER 탭 → **Reload the pages**.
- **해상도**: 이 맥의 TouchDesigner는 Non-Commercial이라 1280×1280까지만 나와. 그래서 CLOSER의 Width × Height = 1280 × 720 (프로젝터 16:9, 월드도 16:9).
  Educational / Commercial 키가 있으면 1920 × 1080(또는 1200)으로 올리면 돼.
- **World page**: 지금은 `world.html?relay=1&theme=light`(라이트). 다크는 `world.html?relay=1`.
- 서버가 꺼져 있으면 Web Render TOP에 "This site can't be reached"가 떠. 터미널에서 `python3 scripts/serve.py 8080`을 켜고 Reload.

## Claude가 TouchDesigner를 직접 만지게 하려면 (touchdesigner-mcp 플러그인)
1. `brew install oven-sh/bun/bun` (플러그인이 bun으로 돌아가)
2. `ln -s ~/.bun/bin/td /opt/homebrew/bin/td` (플러그인이 설치한 `td` 명령을 Claude 앱이 찾을 수 있게), Claude 앱을 ⌘Q로 껐다 켜기
3. TD의 Textport에서 한 번: `exec(open(__import__('os').path.expanduser('~/.td-cli/td-server.py')).read())` → `Listening on 127.0.0.1:9005`
4. 이 .toe에는 `/project1/td_cli_pump`(Execute DAT)가 들어 있어서 3번만 하면 연결돼. 새 프로젝트라면 이 DAT가 있어야 해 (없으면 요청이 처리되지 않아).
- 9005 포트는 인증 없이 Python을 실행해 줘. 전시 PC에서는 3번을 하지 않으면 꺼진 상태야.
