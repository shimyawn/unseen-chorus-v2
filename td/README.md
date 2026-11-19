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
   exec(open('/Users/simhayeon/Downloads/CLOSER/01_code_version-new/td/build_closer_td.py').read())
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
