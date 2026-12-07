# 氣色 The Colour of Qi — the visitor's phone page (me.html)

Product truth for design work (impeccable init, 7 Dec 2026, confirmed by Hayeon). Visual decisions live in DESIGN.md, not here.

## What it is
An interactive installation by Shim Yeon (심연), CMC, CityU, 10–18 Dec 2026. Everyone has their own aura: the Aurascope (a camera
screen) reads it from a birthday or the colours you wear and photographs it; the World of Auravatars (a projection) is a crowd of
grey figures that take colour as visitors arrive. The phone page is the visitor's own: make an Auravatar from a birthday, carry
one QR, show it to the Aurascope, then find every photo taken with it.

## Who and where
- Visitors to a student exhibition in Hong Kong: students, staff, families; reading English, 繁體, 简体 or Korean.
- Opened mostly **at the exhibition, in a bright lobby**: one hand, standing, holding the QR up to a camera about 30 cm away.
  Also before the visit (poster/social QR) and after it (saving and sharing the photo).

## Mechanism
Grey → colour: you start as one of the world's grey figures; your birthday (or your clothes) gives you your colour. The chart is
three pillars (year, month, day) and the solar term (js/saju.js). Meeting someone at the camera adds them to your Auradex.

## Binding commitments (Hayeon, 7 Dec)
- Keep the grey → colour concept, the world's figures and the camera's balls of light.
- The 氣色 title mark exactly as on the poster.
- No cream or beige background. No italic serif display type.
- Every design decision comes from the installed design skills (impeccable, frontend-design-deslop, ui-ux-pro-max, …).
- Only the phone page changes; the camera screen stays as it is.

## Constraints
- The QR must read on the camera at 30 cm (tests/qr-e2e.py); it stays the largest thing on the "At the show" screen.
- The birthday never leaves the phone; the key is never shown as text; words come from the copy sheet (docs/COPY.md).
- Static page on GitHub Pages; four languages; works at 360 px wide; one-handed.

## Platform
web (mobile-first).
