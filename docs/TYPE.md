# 氣色 — type on the phone page (me.html)

## 7 Dec: the camera's and the world's language (supersedes look B below)
Hayeon: "카메라/월드 컨셉이랑 맞춰야지". Design canvas "氣色 폰 페이지 — 시안", pages v1 and v2.
- Paper: the camera's warm grey (#E7E3DD → #F2F0EB). Ink #141824. Colour only where an aura is: the bloom of soft balls, the Auravatar, one pill, the QR's ink and its eyes.
- You start as one of the world's grey figures on its ring (js/me-stage.js, js/figure.js); reading turns it into your Auravatar. The Auradex is the world's crowd: met auras in colour, the rest grey.
- Labels: IBM Plex Mono capitals, as on the camera, in every language. The voice: Instrument Serif italic (en) · Gowun Batang (ko) · Qi HK (繁) · Qi SC (简); Latin inside CJK sentences stays Instrument Serif.
- The QR: the aura's own ink, round eyes, pupils in the colours of the year, month and day stems, in the camera's pale tile (js/me-qr.js). Square modules: round ones did not read at every size.
- Visits are the camera's polaroids; "Save" makes a 9:16 picture (polaroid or Auravatar on the bloom).
- No cards, no shadows but the polaroid's. Buttons: one ink bar (mono label, →), one outlined. Spacing 8 · 16 · 24 · 40 · 64.

## Before 7 Dec — look B "almanac card"

Chosen by Hayeon on 27 Nov from three directions (A gradient poster · **B almanac card** · C character test): "B가 좋네 기본 디자인은. 필요하면 컬러 요소나 버튼,
텍스트 박스를 더 얹으면 되니까." Then: the same care for English and Chinese, down to tracking and leading.

## Faces — one serif per language, one typewriter for captions

| | Face | Why | File |
|---|---|---|---|
| English | EB Garamond 400, 400 italic, 500 | A book face: reads as a printed almanac beside the hanja, has a true italic for the sentences | vendor/fonts/eb-garamond-latin-*.woff2 (about 25 KB each) |
| 한국어 | Gowun Batang 400, 700 | A warm myeongjo; holds the title's 氣色 (Noto Serif KR) without fighting it | vendor/fonts/gowun-batang-korean-*.woff2 (about 470 KB each) |
| 中文 | Noto Serif CJK **HK** 400, 700, cut to the page's 447 characters ("Qi HK") | Hong Kong glyph forms, not Taiwan's or the mainland's | vendor/fonts/qi-hk-*.woff2 (about 265 KB each) · scripts/me-fonts.py |
| Captions | Courier Prime 400 | The typewriter labels of the zodiac cards on the Pinterest board | vendor/fonts/courier-prime-latin-*.woff2 |
| Title mark, stems | Qi Title (Noto Serif KR 700, 氣色기색 only) | As on the poster | already in vendor/fonts |

Each face loads only when its script is on the page (unicode-range), so an English reader downloads about 120 KB.
A name typed in Chinese characters outside the 447 falls back to the phone's own Song face. Run scripts/me-fonts.py again when the Chinese text changes.

## Sizes, leading, tracking

| Role | English | 한국어 | 中文 |
|---|---|---|---|
| Display (h1) | 500 · 44 / 1.08 · −0.012em | 700 · 36 / 1.28 · −0.03em | 700 · 34 / 1.32 · +0.04em |
| Hero only | italic 400 · 52 / 1.08 · −0.015em | as display | as display |
| Sentence ("You are Wood…", the role) | italic 400 · 26 / 1.3 | 700 · 22 / 1.5 · −0.02em | 700 · 21 / 1.6 · +0.04em |
| Text | 400 · 18 / 1.42 | 400 · 15.5 / 1.75 · −0.01em · keep-all | 400 · 15.5 / 1.8 · +0.03em · line-break strict |
| Captions | Courier 11 / 1.5 · +0.12em · capitals | 11.5 / 1.6 · +0.06em | 11.5 / 1.6 · +0.14em |
| Numerals | old-style in text, lining in captions and the date | lining | lining |

Reasons, briefly:
- English: capitals are opened up and big type is tightened; body leading sits inside 120–145 % of the size; no line runs past about 45 characters on a phone.
- Korean: words are never split (keep-all); myeongjo needs more leading than Latin at the same size, and a slightly negative tracking at display sizes.
- Chinese: characters sit on a square grid, so tracking is positive and even, leading is the widest of the three, text is justified so both edges are straight; no italics; full-width punctuation and 「」 for quotation.
- Vertical steps everywhere: 8 · 16 · 24 · 40 · 64.

## Furniture
Thin single rules for bands, a double rule between sections, a framed plate with a figure caption, a ruled table for the five elements, a list with hairlines for "who to look for",
a stamp-album grid for the Auradex, a dashed ticket for the pass. Colour comes only from the two lights behind the paper, the element dots, and the Auravatar itself.
Buttons: one ink pill, one outlined pill. Text boxes: a rule under the field, no box.

## To check on real phones
Hangul and hanzi in the Courier captions fall back to the serif (intended); Android's default Song fallback for names; the weight of 0.5 px hairlines on low-density screens; the Korean and Chinese wording.
