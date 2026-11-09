# Running CLOSER (Version NEW) on an exhibition day

## Before the doors open
1. Start everything: `scripts/start-mac.command` (or `start-windows.bat`). It is the same as in Version B: one server, both windows in kiosk mode, in one Chrome profile.
2. Check the camera screen: someone steps in, gets *Come closer*, and the face stays clear.
3. Check the world: the grey crowd walks, and the line crosses the wall.
4. Check a phone on the gallery Wi-Fi: scan a QR. The phone page shows the name, photo, avatar and reading.
5. Sound: press **S** once in the world window and press a key in the camera window. Browsers only start sound after a key press. Set the volume in admin.html (*Sound, both screens*).
6. First day only: run the benchmark (below).

## Operator keys (both windows)
Shift+Option(Alt)+T teaser · L latest data · R restart from 0 (twice) · F / X fullscreen on/off · A admin · N random test · C clear the cache and restart (twice) · H the list. The full manual, in Korean: [OPERATOR-KEYS.md](OPERATOR-KEYS.md).

## During the day: the operator menu (world window)
**Shift + Alt + O**, or hold **`** for 3 s, opens the menu. It is never shown to visitors.

| Key | What it does |
| --- | --- |
| 1 | **Reset to 0 visitors.** Press twice within 3 s. It clears the world and its saved state. Use it after an error that doesn't recover by itself. The exhibition record (data/) is not touched. |
| 2 | **Back up now.** Saves the people on the wall to `data/<day>/backups/` through scripts/serve.py, and also downloads a JSON copy: names, the three pillars and the solar term, enough to draw them again. No birthdays. |
| 3 | **Play the teaser.** About 10 s: everyone wears a random aura, like the poster, then all the auras fade, then everything returns, with a short description, the slogan and an invitation. Arrivals during it are held and walk in after it. |
| Esc | Close the menu. |

The menu also shows the status: fps, frame time, grey and aura counts, the queue, held arrivals, the stage, the teaser and errors.

Other keys: **D** shows the debug panel, **N** sends a test newcomer, **S** turns sound on or off.

## The permanent page (Keep forever)
- `keep.html` is a static page: each visitor's link carries its own state in the `#hash` (js/keep.js). It needs no server and never expires.
- Publish or update it: `sh scripts/publish-keep.sh ../closer-pages`, then commit and push that folder (GitHub Pages: shimyawn/closer, main, root). Check one link on a phone off the gallery Wi-Fi before the doors open.
- The address is `KEEP_BASE` in `js/keep.js`. A test deployment: open the phone page with `?keep=https://…/keep.html`.

## When something goes wrong
- **The world freezes or looks wrong.** It recovers by itself: each frame is guarded, and an error restores the last snapshot (saved every 3 s). Three errors within 10 s reset only the stage. If it still looks wrong, use menu **1** (reset), then reload the window (Cmd/Ctrl+R).
- **The camera screen freezes.** Reload it (Cmd/Ctrl+R). As in Version B, it reloads itself if the camera disconnects or the GPU resets.
- **Phones can't connect.** See the README's *Phones* section: same Wi-Fi, VPN off, `UC_PHONE_IP`.
- **Visitors pile up.** The world queues them first come, first served. The meetings shorten when two or more wait, and above the queue cap the next one gets a short solo moment. Nobody is lost. Arrivals are de-duplicated and kept in the snapshot.
- **Restore after a crash.** Reloading the world restores the people from the last snapshot. The last backup can also be read back from `GET /api/backup` (this computer only).

## End of the day
- Menu **2** (back up now).
- `data/<day>/` holds `visitors.csv`, `summary.json`, `photos/` and `backups/`. Copy it, or start the server with `UC_BACKUP_DIR` for a second copy as it happens.

## Benchmark and the web vs TouchDesigner rule (first day, or after a hardware change)
- Open `aura.html?bench=1&debug` and `world.html?debug=1` together, on the exhibition PC, with the real camera.
- **Camera screen:** the drawing must stay at or under about **8 ms** per frame (13 ms in total with the pose model, which runs at most 15 times a second).
- **World:** the target is 60 fps at about 120 people. The level of detail drops by itself above 13 ms per frame.
- **Rule (BRIEF B8):** stay on the web. If the camera screen can't hold its budget on the exhibition PC, move only the camera screen's drawing to TouchDesigner. It sends the same `enter` message (`js/channel.js enterMessage`) to the web world over a WebSocket/OSC → BroadcastChannel bridge. The world, the phones and the record stay web. Decide this by about 23 Nov.

## Privacy
- The birth date is used in the camera window's memory only, to work out the chart. It is never sent to the world, never sent to a phone and never written to disk.
- The record keeps the day stem (spirit), the element balance and the solar term of birth. It does **not** keep the three pillars unless *The record keeps the three pillars too* is turned on in admin.html, or the server is started with `UC_KEEP_PILLARS=1`. Together, the three pillars point back to one date.
- The world's snapshot (in the browser) and the backup keep the visitors' pillars so the drawing can be restored. They stay on this computer. Reset clears the snapshot.
- Photos: as in Version B. A copy goes to the record while *Keep a copy of every photo* is on, and a visitor's *Delete my photo* removes it.
