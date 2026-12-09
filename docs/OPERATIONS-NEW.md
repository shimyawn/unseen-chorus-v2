# Running CLOSER (Version NEW) on an exhibition day

## On site — the record and the phones (runbook, 8 Dec)

**Start.** `scripts/start-mac.command` (it reads `~/.qi-cloud.env` and restarts the server if it ever stops; port 8000).
The server log is `/tmp/unseen-chorus-server.log`.

**Check, every morning and whenever in doubt.** In Terminal, from the repo folder:

    python3 scripts/qi-status.py 8000          # one look        ·   add --watch to repeat every 30 s

| It says | Meaning | Do |
|---|---|---|
| `record service : OK — sending` and `all well.` | records reach the cloud | nothing |
| `OK — sending what is queued` | a few items on their way | nothing; it empties within a minute |
| `NOT REACHED — records wait in the queue` | the venue's internet is down, or Cloudflare is | see *Wi-Fi drops* |
| `REFUSED — check the address and token` | `~/.qi-cloud.env` is wrong or missing on this Mac | copy the file from Hayeon's Mac (AirDrop/USB), restart with start-mac.command |
| `kept on this computer (no record service set)` | the env file was not read: nothing goes to phones off the venue Wi-Fi | restart with start-mac.command, not `python3 scripts/serve.py` |
| `SWITCHED OFF` | admin.html → CLOUD RECORD is unticked | tick it again if that was not on purpose |
| `record folder … NOT WRITABLE` or `< 2 GB free` | the record cannot be written / photos stop being kept | free disk space, or restart with `UC_DATA=<another folder>` |
| `The server on port 8000 does not answer` | the server is not running | run start-mac.command again |

Exit code: 0 all well, 1 needs a person, 2 not running. The command never prints a key, a token or visitor data.
`refused: {'410': n}` (a visitor had deleted it) and `{'409': n}` (an old visit not rewritten) are normal.

**If the Wi-Fi drops.** Nothing to do: the screens, the reading and the photo do not need the internet. Photos and records
wait on this computer in `data/cloud-queue/` (a restart keeps them) and go out by themselves, oldest first, when the internet is back
(retries from 2 s up to every 5 min; one upload the service keeps refusing waits on its own and no longer holds back the rest; after 7 days unsent it is given up, `QI_QUEUE_DAYS`). The server log says *cannot be reached* when it drops and *reachable again* when it returns.
Visitors' phones show *Your photo is on its way* or *You are offline* and fill in by themselves when both ends are back online (a page left open keeps looking, once a minute when untouched).
One limit: a visitor **without their own QR** (read from their clothes) has 30 minutes from when the photo **reaches the cloud** to
open it — so a long outage does not cost them their photo, as long as they keep the page open or open it again later that day.
To speed things up after a long outage: `python3 scripts/qi-status.py 8000 --watch` until `queue : 0 waiting`.

**Verify that records arrive (once a day, ~2 min).**
1. On your own phone, **on mobile data** (not the venue Wi-Fi), open the hosted page and make a pass, or use a test birthday.
2. Show its QR to the Aurascope; let it take the photo.
3. `qi-status.py` → `sent` goes up by 2 (record + photo), `queue : 0`.
4. The phone opens *My visit* with the photo within a few seconds.
5. Press *Delete my photos and record*: the phone says *Deleted*; within ~10 min `deletions` in qi-status goes up by one.
Automated, against the real service (a throwaway key it deletes): `set -a; . ~/.qi-cloud.env; set +a; python3 tests/cloud-live.py`.

**The phone page.** `me.html` is hosted on GitHub Pages and reads the record service directly, so it works anywhere with internet.
States a visitor can see: *Looking for your photo…* → the photo (or *on its way*), *You are offline* (photos already seen stay),
*Unable to reach your record right now. Retrying…* (the service did not answer; it retries by itself), *Deleted*, and after
18 Jan 2027 *deleted after the show, as promised*. A visitor read from their clothes opens straight on their photo, with no QR to keep.

**After Delete.** The service refuses anything later sent for that key (a tombstone). A birthday visitor's phone then makes a fresh
key, so showing *My QR* again starts a new record; a printed or screenshotted old QR will not get new photos.

## Before the doors open
1. Start everything: `scripts/start-mac.command` (or `start-windows.bat`). It is the same as in Version B: one server, both windows in kiosk mode, in one Chrome profile.
2. Check the camera screen: someone steps in, gets *Come closer*, and the face stays clear.
3. Check the world: the grey crowd walks, and the line crosses the wall.
4. `python3 scripts/qi-status.py 8000` says *all well* (see *On site* above). Then one real visit with a phone (step *Verify* above).
5. Sound: press **S** once in the world window and press a key in the camera window. Browsers only start sound after a key press. Set the volume in admin.html (*Sound, both screens*).
6. First day only: run the benchmark (below).

## Operator keys (both windows)
Shift+Option(Alt)+T teaser · L latest data · R restart from 0 (twice) · F / X fullscreen on/off · A admin · N random test · C clear the cache and restart (twice) · H the list. The full manual, in Korean: [OPERATOR-KEYS.md](OPERATOR-KEYS.md).

## During the day: the operator menu (world window)
**Shift + Alt + O**, or hold **`** for 3 s, opens the menu. It is never shown to visitors.

| Key | What it does |
| --- | --- |
| 1 | **Reset to 0 visitors.** Press twice within 3 s. It clears the world and its saved state. Use it after an error that doesn't recover by itself. The exhibition record (data/) is not touched. To start the visitor data fresh (today's record set aside in data/_set-aside/), use Shift+Option+R instead. |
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
