# The words — one sheet, straight into the code (7 Dec)

Hayeon: "대사 수정 좀 하게 전체 대사 리스트" · "이 시트에서 글 수정해서 주면 바로 반영 가능한 그런 걸로".

Every visitor-facing line is in the Claude Sheet **氣色 대사 전체 목록 — 수정용** (https://claude.ai/artifact/6eF68GwWPMN1uPgUTpb1GW):
the character lines (roles), the ten aura names and their keywords, the Aurascope's blessing (voice + captions), the camera screen's words,
the phone page's words and the pair sentences — 292 lines, with a column per language (한국어 · English · 繁體中文 · 简体中文).

Hayeon's working copy is a Google Sheet with the same columns (7 Dec): download it (or paste its values) as CSV and apply it the same way.
The first rewrite (7 Dec, 301 lines across all four languages) is in `js/copy.js`; the blessing's voice was re-recorded for it (Kokoro v1.0, bf_emma).

## Rewriting
- Rewrite a line in its language cell. A blank cell changes nothing.
- `{n}` is a name, `{a}` `{b}` an element word, `{a:이/가}` the Korean particle that fits `{a}`. A rewrite must keep exactly the same blanks.
- The hero sentence is split by ` / ` (its words rise one by one); the keywords by ` · `.
- The camera's words and the blessing are English only. A rewritten blessing shows in the captions at once; the voice says it after `scripts/bless-voice.py` runs again.
- `코드 ID` names the line in the code: never edit it.

## Putting the sheet into the code
1. Ask Claude "시트 반영해줘" (it reads the sheet with the Claude Docs connector), or download the sheet as CSV.
2. `python3 scripts/copy-apply.py <sheet.csv | sheet.xlsx | rows.json>` (`--dry` first to see the changes). It writes the rewrites into `js/copy.js`
   (which `me.html`, `js/roles.js` and `js/bless.js` read first) and replaces the camera's words where they stand in `js/camera-*.js`.
   A rewrite that drops or invents a blank is refused and listed; nothing of it lands.
3. `node scripts/copy-dump.mjs` lists every line as the code shows it now. A camera line keeps its key after a rewrite (`scripts/copy-cam-keys.json`), so the sheet stays valid.
4. Run the tests (`node tests/*.test.mjs`, `tests/me-render.py`) and push.

`js/copy.js` is written by the script only. The drafts stay in their files, so emptying `COPY` brings every first draft back.
