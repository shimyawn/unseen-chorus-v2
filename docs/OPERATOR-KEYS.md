# CLOSER — 운영 키 설명서 · Operator keys

카메라 화면(`aura.html`)과 월드(`world.html`)에서 **똑같은 키**가 작동해요.
모든 키는 **Shift + Option(⌥) + 글자**예요. Windows에서는 Option 대신 **Alt**를 눌러요.
관람객이 이름을 치거나 키패드로 생일을 눌러도 이 키와 겹치지 않아요.

키를 누르면 화면 아래에 짧은 확인 문구가 떠요. 키를 잊었을 때는 **Shift+Option+H**를 누르면 화면에 키 목록이 나와요.

| 키 | 하는 일 | 어디에 적용되나 |
|---|---|---|
| **Shift+Option+T** | 티저 재생 | 두 화면 모두 (어느 창에서 눌러도 돼요) |
| **Shift+Option+L** | 최신 데이터 불러오기 — 관리자 설정을 다시 읽고, 월드는 가장 최근에 저장된 상태(이 브라우저에 저장된 것과 서버 백업 중 더 새것)를 불러와요 | 두 화면 모두 |
| **Shift+Option+R** | 관객 데이터 새로 시작 — **3초 안에 두 번**. 월드 관객 0명, 얼굴 기억 비움, 오늘 기록 폴더(`data/<날짜>/`: 관객 목록·사진·백업)는 `data/_set-aside/<날짜>-<시각>/`로 옮기고 오늘은 빈 폴더로 시작. 아무것도 지우지 않아요 (9 Dec) | 두 화면 모두 |
| **Shift+Option+Z** | 영점 — 카메라 앞에 아무도 없을 때 누르면 지금의 빈 방을 배경으로 기억해요. 그 자리의 무늬는 QR로 보지 않아요. 브라우저에 저장, C로 캐시를 지워도 남아요 (10 Dec) | 두 화면 모두 (카메라가 실행) |
| **Shift+Option+U** | 웹캠을 거꾸로 달았을 때 180° 뒤집기(한 번 더 누르면 원래대로). 저장돼요 | 카메라 |
| **Shift+Option+V** | 서 있기 감지 조정 화면 켜기/끄기 (운영자용) | 카메라 |
| **Shift+Option+F** | 전체화면 (브라우저 상단바와 탭이 보이지 않아요) | 누른 창만 |
| **Shift+Option+X** | 전체화면 끄기 (Esc도 돼요) | 누른 창만 |
| **Shift+Option+A** | 관리자 페이지 열기 (새 탭) | — |
| **Shift+Option+N** | 랜덤 테스트 — 월드: 무작위 관람객 한 명이 들어와요. 카메라: 지금 질문받는 사람이 있으면 그 사람에게 무작위 생일을 넣고, 없으면 무작위 관람객을 월드로 보내요 | 누른 창만 |
| **Shift+Option+C** | 캐시 지우고 처음 상태로 재시작 — **3초 안에 두 번**. 오류가 나서 아예 안 될 때 쓰는 키예요. 브라우저에 남은 저장값을 지우고 새로고침해요. **관리자 설정, 오늘의 관람객 번호, 서버 기록과 백업은 그대로** 남아요. 월드는 먼저 백업을 보낸 뒤 비운 상태로 시작해요 | 누른 창만 |
| **Shift+Option+H** | 이 키 목록 보이기 / 숨기기 | 누른 창만 |

월드에만 있는 키:
- **Shift+Option+O** (또는 ` 키를 3초 누르기): 운영 메뉴 — 상태 보기, 0명에서 다시 시작, 백업 파일 내려받기, 티저.
- **D**: 디버그 정보 · **S**: 소리 켜기/끄기

카메라에만 있는 키:
- **Option+1 … Option+0**: 생일이 없을 때 쓸 정령 고정 (甲木 … 癸水) · **Option+Backspace**: 고정 풀기
- **Option+D**: 디버그 · **Option+M**: 소리 끄기/켜기

## 꼭 알아둘 것
- **전체화면은 키를 눌러야 켜져요.** 브라우저가 키 입력 없이 자동으로 켜는 걸 막기 때문이에요. 창마다 한 번씩 클릭한 다음 Shift+Option+F를 눌러요.
- 아예 브라우저 테두리 없이 켜고 싶으면 Chrome을 **키오스크 모드**로 실행해요: `scripts/start-mac.command` / `start-windows.bat`가 이미 그렇게 열어요. 키오스크 모드에서 나가려면 Cmd+Q(Windows: Alt+F4)를 눌러요.
- **R은 기록을 옮기기만 해요.** 오늘 기록은 `data/_set-aside/`에 그대로 있고(관객의 삭제 버튼과 전시 종료 후 사진 삭제는 거기까지 닿아요), 얼굴 기억은 브라우저의 `qi-face-mem-aside`에 마지막 한 번분이 남아요. **C는 서버 기록을 건드리지 않아요.**
- 티저는 세 컷이에요: ① 모두에게 아우라가 켜짐(빈 사람은 무작위 색) + CLOSER ② 모든 아우라가 꺼짐 + 한 줄 ③ 다시 켜지며 관객 이름이 뜸. 끝에는 안내 문장 / 전시 기간 / SHIM YEON ⏎ 심연이 차례로 나와요. 티저가 도는 동안 도착한 사람은 끝난 뒤에 들어와요.

---
English, briefly: every key is Shift+Option/Alt+letter, on both screens. T teaser (both), L load the latest data (both), R start the visitor data fresh (press twice; both; 0 visitors, face memory emptied, today's data/<day>/ moved to data/_set-aside/<day>-<time>/, nothing deleted), F fullscreen, X leave fullscreen, A admin page, N random test visitor, C clear the cache and restart (press twice; keeps settings, the day's visitor number, and every server record and backup), H the list of keys. Code: `js/operator-keys.js`.
