# 웹으로 프로젝션 매핑하기 (2026-11-20)

TouchDesigner + kantanMapper로 해 보고, 웹페이지만으로 하는 편이 낫다고 결정했어요.
- TD Non-Commercial은 1280px까지만 돼요. 웹은 프로젝터 해상도 그대로 나가요.
- 크롬 하나로 카메라와 월드를 같이 돌리니 BroadcastChannel이 그대로 통해요(relay 필요 없음).
TD 파일(td/)은 기록으로 남겨 둬요.

## 실행
1. 터미널: `cd ~/Downloads/CLOSER/01_code_version-new && python3 scripts/serve.py 8080`
2. 크롬 창 1 (맥 화면): http://localhost:8080/aura.html
3. 크롬 창 2 (같은 크롬, 새 창 Cmd+N): http://localhost:8080/world.html → 프로젝터 화면으로 끌어다 놓고 Shift+Option+F (전체화면)
   - 전시용 한 번에 켜기: `scripts/start-mac.command` (WORLD_X=프로젝터의 왼쪽 x 좌표, 예: `WORLD_X=1512 PORT=8080 scripts/start-mac.command`)

## 매핑 (월드 창에서)
| 키 | 하는 일 |
|---|---|
| Shift+Option+M | 매핑 켜기/끄기 (모서리 4개, 격자, 마우스 보임) |
| 모서리 드래그 | 그 꼭짓점을 옮김 |
| 1 2 3 4 | 꼭짓점 고르기 (1 왼쪽 위 · 2 오른쪽 위 · 3 오른쪽 아래 · 4 왼쪽 아래) |
| 방향키 | 1px (Shift 누르면 10px) |
| G | 격자 켜기/끄기 |
| B | 그림 바깥을 검게 가리기 켜기/끄기 |
| Z | 네 꼭짓점 처음으로 |
| Esc | 끝내기 (자동 저장) |

- 저장: 이 크롬의 localStorage `closer-map`, 화면 크기별로 따로 저장돼요. 다음에 열면 그대로 적용돼요.
- `world.html?map=0`: 저장된 매핑 무시(원래 그림).
- 그림의 픽셀은 그대로이고 CSS matrix3d로 GPU가 휘게만 해요(성능 영향 거의 없음). 코드: js/web-map.js
