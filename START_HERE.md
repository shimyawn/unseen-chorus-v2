# 시작하기 — Version NEW

지금 브랜치는 `version-new`예요. Version B에서 출발했어요.

1. 실행은 Version B와 같아요: `scripts/start-mac.command`, 또는 `python3 scripts/serve.py 8080` 뒤에 `world.html`과 `aura.html`을 같은 크롬에서 열어요.
2. 먼저 읽을 것 (Claude Code에도 첫 메시지로 이렇게 부탁해요):
   - `CLAUDE.md`: 작업 규칙. Version NEW 규칙이 맨 위에 있어요.
   - `design/version-new/BRIEF-2026-11-09.md`: 하연 님이 시킨 것과 그때 내린 결정 전부.
   - `design/version-new/PLAN-VERSION-NEW.md`: 단계(N0–N7)와 화면별 규칙.
   - `docs/OPERATIONS-NEW.md`: 전시 당일 체크리스트(관리자 메뉴 Shift+Alt+O, 초기화, 백업, 티저).
3. 확인 주소:
   - 월드: `world.html?debug=1`. N은 새 관객, D는 디버그, S는 소리.
   - 카메라: `aura.html?sim=2`
   - 휴대폰: QR 스캔 → `name.html`
4. 프로젝터 매핑: 월드 창에서 Shift+Option+M (docs/WEB-MAPPING.md). TouchDesigner(td/)는 기록용이에요.
5. Version B로 돌아가려면 `git checkout version-b`. 자세한 건 VERSIONS.md에 있어요.

---

*아래는 Version B 이전, 처음 시작할 때의 안내예요 (기록용).*

# 시작하기 (Claude Code)

1. 이 폴더(unseen-chorus-v2)를 열고 터미널에서 `claude`를 실행해요.
2. 첫 메시지로 아래를 그대로 붙여넣어요.

```
PLAN.md와 CLAUDE.md를 끝까지 읽고, reference 폴더의 세 파일 구조를 파악해줘.
그다음 PLAN.md 8-3의 C0만 진행해줘:
- reference/v03-world-index.html을 world.html로 옮기고 그리기·사진·클릭 기능을 빼기
- PLAN.md 3장의 표를 js/elements.js 데이터로 옮기기
- relation(a, b) 함수와, 55가지 조합이 모두 하나의 관계로 판정되는지 확인하는 테스트
끝나면 무엇을 만들었는지 요약하고 멈춰줘. 다음 단계는 내가 말할게.
```

3. 이후에는 "C1 진행해줘", "C2 진행해줘"처럼 한 단계씩 요청하고, 단계마다 직접 열어서 확인해요.
   - 확인: `python3 -m http.server 8000` → http://localhost:8000/aura.html?sim=2&a=丙&b=甲
4. 화풍이나 이펙트가 마음에 안 들면 스크린샷을 첨부해서 "이 부분이 터치디자이너 느낌이 아니야"처럼 구체적으로 말해요.

폴더 구성
- PLAN.md — 기획안 전체 (원본: Claude Docs의 Unseen Chorus v2 — Aura & World 기획안)
- CLAUDE.md — Claude Code가 매번 읽는 작업 규칙
- reference/ — CLOSER.html, v0.3 월드·조인 파일 (참고용, 수정하지 않음)
