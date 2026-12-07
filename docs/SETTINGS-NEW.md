# Version NEW settings

All operator settings live in one object, `loadSettings()` in `js/settings.js`. They are saved in the browser's localStorage under `uc-settings-b3`. admin.html changes them live and sends `{ type: 'config', settings }` on the admin channel. Version NEW adds one block, `settings.vnew`. Missing keys always fall back to the defaults, so an old saved object keeps working.

| Key | Default | Read by | Meaning |
| --- | --- | --- | --- |
| `vnew.auraCap` | 60 | world | Aura-holders on the wall at once. Past it, the oldest who is wandering walks out of the nearest edge. Never someone on the stage, waiting, or lighting up. |
| `vnew.lifetimeMin` | 25 | world | An aura-holder walks out after this many minutes. Their record stays. |
| `vnew.greyMin` / `vnew.greyMax` | 34 / 62 | world | The grey crowd (people without an aura yet): its count is held between these. |
| `vnew.totalCap` | 120 | world | Everyone on the wall, grey and aura together, at most. |
| `vnew.meetSec` | 12 | world | A newcomer's meeting at the centre. |
| `vnew.meetBusySec` | 8 | world | The same, when two or more newcomers are waiting. |
| `vnew.crowdMeetSec` | 10 | world | Two aura-holders meeting when nobody new is waiting. It gives way to a newcomer after 2 s. |
| `vnew.queueCap` | 6 | world | Above this many waiting, the next newcomer gets a short solo moment instead of a meeting, so the queue can't run away. |
| `vnew.idleWaitSec` | 3 | world | How long the stage stays empty before the two aura-holders nearest the centre are called. |
| `vnew.teaserEveryMin` | 5 | world | The world's teaser plays at most this often, and only in a quiet moment: queue empty, stage idle, nobody arriving. |
| `vnew.teaserQuietSec` | 20 | world | … and only when nothing has arrived for this long. |
| `vnew.camTeaserIdleSec` | 20 | camera | The camera's instruction loop starts after nobody has been there for this long. It cuts at once when someone comes. |
| `vnew.soundVolume` | 0.7 | both | Volume of the Version NEW sound engine (`js/aura-sound.js`). |
| `vnew.keepPillars` | false | camera → server | When on, the camera sends `keepPillars: true` with its record line and the record keeps the three pillars. Off: day stem, element balance and solar term only (see privacy). |

The world prototype's `CFG` uses the same quantities. When it is ported, map them as `CFG.auraCap = S.vnew.auraCap`, `CFG.lifetime = S.vnew.lifetimeMin * 60`, `CFG.meet = S.vnew.meetSec`, and so on. Apply a `config` message at once, without reloading.

## Phone fields (what the screens tell a phone)

The screens call `tellPhone(code, fields)` (js/names.js). scripts/serve.py merges the fields into what `/api/me` returns, kept in memory for one hour and never written to disk. name.html reads:

| Field | From | Meaning |
| --- | --- | --- |
| `stem`, `name`, `typedName`, `born`, `reason` | camera | as in Version B |
| `chart` | camera | The `chart` of the `enter` message (`js/channel.js enterMessage`): year / month / day pairs, `term`, `useful`, `balance`. No date. It draws the avatar and the reading. |
| `state: 'world'`, `liveUntil`, `arriving`, `dancing`, `now`, `feed` | world | as in Version B |
| `waiting` | world | true while the visitor's avatar waits below the stage |
| `met` | world | the newest first: `[{ name, stem, chart?, outer, inner?, extra?, me: 'A'\|'B', at }]`. `outer` and `extra` are `SAJU.meet()` output; `me` says which side the visitor was on. The phone shows a small picture of the two characters and one line (`js/reading.js meetLine`). Send at most 6. |
| `teaser` | world | true while the teaser plays. "Find me" waits. |


## The quiet-moment screen (7 Dec)
After `?idle=3` minutes with nobody in front of the camera and nothing arriving (default 3; `?idle=0` off; `?idle=now` for a test), the World plays its teaser once, then both the Aurascope and the World TV fade to the layered auras and stay there, moving, until someone comes (no more teasers meanwhile) (`js/idle-screen.js`, preview `idle.html`). Each aura is one Auravatar now in the world: heart = day stem, ring = month stem; the longest here are widest. It goes within half a second when someone steps in front of the camera or arrives in the world. Put the same `?idle=` on both pages.
