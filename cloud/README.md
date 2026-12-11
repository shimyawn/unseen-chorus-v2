# The record service — setting it up (for Hayeon)

This is the small online service that lets a visitor's photo and record appear on **the page they first got** (`me.html`), from
their own phone's internet, wherever they are. The exhibition computer sends each visitor's photo and record here; the visitor's
own QR holds the only key that opens theirs. The whole plan is `docs/FLOW.md` §3.

It runs on **Cloudflare**: a *Worker* (the little program, `worker.js`) and an *R2 bucket* (private storage). For an exhibition
of this size it costs nothing — see *Cost* below.

You do the account steps yourself. Nothing here signs you up for anything.

## What you need
- A Cloudflare account (free) — https://dash.cloudflare.com/sign-up
- Node.js on the Mac (you already have it if `node --version` answers in Terminal).
- About 20 minutes.

## Step by step

1. **Sign in to Cloudflare** in the browser.

2. **Turn on R2.** Left menu → *R2 Object Storage* → *Purchase R2 plan* (it is the free plan; Cloudflare asks for a card even
   for the free tier, and only charges beyond the free amounts).

3. **Make the bucket.** R2 → *Create bucket* → name it exactly `qi-record` → location *Automatic* → *Create*.
   Leave *Public access* **off** (it is off by default). Nobody can list or open the bucket; only the Worker can.

4. **Make the bucket forget by itself.** Open the bucket → *Settings* → *Object lifecycle rules* → *Add rule*:
   name `after the show`, apply to *all objects*, *Delete objects* after **31 days**. Why 31: the last day of the show is 18 Dec and
   the notice promises everything is gone on 18 Jan 2027, so an object made on the last day must not outlive that by more than
   a day. (The Worker also deletes everything itself once 18 Jan has passed — its hourly sweep, `[triggers]` in `wrangler.toml` —
   and photos of visitors who never scanned their QR after 30 minutes. This rule is the belt to those braces.)

5. **Get the tools and log in.** In Terminal:
   ```
   cd ~/Downloads/CLOSER/01_code_version-new/cloud
   npx wrangler login
   ```
   A browser window asks you to allow Wrangler. Allow it.

6. **Make the write token** — a long random password only the exhibition computer knows:
   ```
   python3 -c "import secrets; print(secrets.token_urlsafe(32))"
   ```
   Copy what it prints. Then:
   ```
   npx wrangler secret put QI_CLOUD_TOKEN
   ```
   and paste it when asked. Keep the token in your password manager; it never goes into any file in the repo.

7. **Check the page address.** Open `wrangler.toml`. `QI_ORIGIN` must be where `me.html` is hosted, e.g.
   `https://shimhayeon.com` (no path, no slash at the end). For more than one, separate with commas.

8. **Deploy:**
   ```
   npx wrangler deploy
   ```
   It prints the address, like `https://qi-record.<your-account>.workers.dev`. Copy it.

9. **Tell the exhibition computer.** Start the server with the two values (put this in the start script so it is never forgotten):
   ```
   QI_CLOUD_URL=https://qi-record.<your-account>.workers.dev QI_CLOUD_TOKEN=<the token> python3 scripts/serve.py 8080
   ```
   The address must start with `https://`: the server refuses to send the token anywhere else.
   The server says *Visitors' records go to the record service (…)*. If it says *kept on this computer*, the URL was not set.

10. **Tell the phones.** In `admin.html` → *CLOUD RECORD*: put the visitor page (`https://shimyawn.github.io/unseen-chorus-v2/me.html`) and the record
    service address, press *Save*, reload the two screens. Also put the service address in `js/qi-config.js` (`cloud: '…'`) before
    you upload `me.html`, so phones that never saw admin.html know it too.

11. **Try it once.** Make a pass on your phone, show it at the Aurascope, walk away, and open your page: the photo should appear
    within a minute. Then press *Delete* on the page and check it is gone.

## A real rate limit (optional — mind the venue's Wi-Fi)
The Worker keeps two limits per address and minute, inside each Cloudflare machine (8 Dec, after QA): **120** for what no page ever
sends (unknown paths, malformed keys, writes without the token, Deletes of keys never written) and **3000** for reads of a key that
has no record yet — a phone waiting for its photo asks every 8 s, and the venue's Wi-Fi puts hundreds of phones behind **one**
address. Neither limit ever stands in front of a record that exists, or in front of the exhibition computer's token.
A Cloudflare WAF rate-limiting rule would count every phone in the venue as one visitor, so if you add one, keep it far above
that: URI path starts with `/r/`, method GET or DELETE, more than **1000 requests per 10 seconds** from one IP → Block 1 minute.
It must never match PUT. Without a rule the Worker's own limits are enough for the show.

## Cost
Free tier (Dec 2026, check the Cloudflare pricing page): Workers 100,000 requests a day; R2 10 GB stored, 1 million writes and
10 million reads a month, and no charge for downloads. A visitor is two writes and a few dozen reads; a photo is about 150 KB.
2,000 visitors ≈ 300 MB. You will not leave the free tier.

## Updating the Worker (8 Dec)
`cloud/worker.js` changed on 8 Dec: `GET /health` (for `scripts/qi-status.py`), a failure inside the Worker answers `503` in JSON
with the page's CORS header (the phone says *trying again*, the exhibition computer keeps the upload and retries), and a Delete of a
key that was never written costs one HEAD and counts toward the address's limit; phones waiting behind the venue's one address are
no longer locked out (see *A real rate limit*). Nothing the page or serve.py sends changes.
Put it live from this folder, on Hayeon's Mac (already logged in to Cloudflare):

    cd cloud && npx wrangler deploy

Then `curl -s https://qi-record.shimyeon.workers.dev/health` → `{"ok":true,…,"writable":true}`. `writable:false` means the
secret is missing: `npx wrangler secret put QI_CLOUD_TOKEN` (the same value as in `~/.qi-cloud.env`).
Until it is deployed everything works as before; the status command then shows the service as reached with *404* on /health.

## During the show
- `python3 scripts/qi-status.py 8000` (or `--watch`) prints the whole state in plain words; docs/OPERATIONS-NEW.md *On site*.
- `admin.html` → *CLOUD RECORD* shows how many are waiting to be sent and the last problem. When the venue's internet drops,
  records wait on the exhibition computer (`data/cloud-queue/`) and go out by themselves when it is back.
- **To stop everything at once:** untick *Send each visitor's photo and record* in admin.html. Nothing more is sent and whatever
  was waiting is thrown away. (Or start the server with `QI_CLOUD_OFF=1`.)

## When a visitor presses Delete — the exhibition computer's copy goes too
The page's Delete removes the photo and record from the service and leaves a tombstone. The exhibition computer (`scripts/serve.py`)
asks the service every 10 minutes (`QI_DELETED_POLL`, seconds) with its token — `GET /deleted?since=…` answers only 12 characters of
each deleted record's hash, never a key — and deletes its own copy of those visitors' photos in `data/<day>/photos/` and in the backup
copy (`UC_BACKUP_DIR`). The day file keeps the anonymous row, marked `photo-deleted`. Without a service (the stand-in), it happens at once.
admin.html shows how many were deleted and when the service was last asked (`localDeleted`, `lastDeletedPoll`).

**After 18 Jan 2027 the computer deletes its photos by itself.** At start and every six hours, once `QI_UNTIL` (Hong Kong date) has
passed, every `data/*/photos/` folder and its backup copy are deleted, and one line says so. The anonymous counts stay. To keep the photos
anyway (only if the visitor notice says so): start `serve.py` with `QI_KEEP_LOCAL_PHOTOS=1`.

## After the show — wiping everything
Records close by themselves on `QI_UNTIL` (18 Jan 2027) and the lifecycle rule deletes the files. To wipe earlier:
1. Cloudflare → R2 → `qi-record` → select all objects → *Delete*. (Or delete the whole bucket.)
2. Workers & Pages → `qi-record` → *Settings* → *Delete* the Worker.
3. On the exhibition computer: delete `data/cloud/` and `data/cloud-queue/` if they exist.
The exhibition's own record in `data/<day>/` keeps only 12 characters of each key's hash — it cannot open anything online.

## What protects a record (2 Dec, after the security review)
- **Held until scanned.** A visitor who came without their own QR (standing still, or the keypad) is uploaded *on hold*. Their
  photo becomes theirs only when their phone opens the QR shown on screen within **30 minutes** (`QI_HOLD_MIN`); otherwise it is
  deleted. Nobody can be left online without knowing it.
- **Deleted stays deleted.** *Delete* leaves a marker; an upload still waiting on the exhibition computer can no longer bring the
  record back.
- **No rewriting later.** A visit older than 30 minutes cannot be overwritten, so a photographed QR cannot be used at the
  Aurascope to replace the photo on another person's page. Showing the same QR again later adds a new visit beside it (6 Dec),
  up to 12 visits a QR.
- **Delete always works**, even after 18 Jan 2027.
- **No birth date.** Only a clothes pass (`QI0`, a stem and a name) is stored. A birthday pass (`QI1`) holds the birth pillars,
  which point back to one date, so it is never sent; the visitor's own link already has it.

## What is kept, exactly
For each visitor, under a name made from a hash of their key (not the key), and for each visit made with that QR (`<hash>/<visit>`):
- one photo (at most 1080 px, re-saved so it has no camera or location metadata, ≤ 600 KB);
- the record: day stem, the name they chose, a clothes pass if they had no birthday pass, whether it came from clothes, who they
  were read with and how their elements meet, whether they entered the world, the time, and the last day it is kept.
Never a birthday, a birthday pass or the pillars in it, a face colour, video or voice.

## Privacy notes for the notice
- The key is 128 random bits, in the part of the link after `#`, which browsers never send to a web server. The Worker still sees
  it in the request address when the page asks for the photo, so **Workers Logs stay off** (`wrangler.toml`) — do not turn them
  on during the show.
- Anyone who has a visitor's QR (a photo of their phone screen) can open their page. That is why the Aurascope shows a new QR only
  for a few seconds, and the page has *Delete*.

## The plaza (11 Dec, `plaza.html`)
The plaza needs one more thing in the Worker: a *Durable Object* (`PlazaRoom` in `worker.js`), already named in `wrangler.toml`
(binding `PLAZA`, migration `v2-plaza`). It is the SQLite-backed kind, which the free plan allows. The next `npx wrangler deploy`
from this folder applies the migration and the plaza is on; until then the hosted page's plaza says it cannot be reached and
shows only the three spirits. Nothing is stored: a room keeps the people who spoke in the last 20 s, in memory. docs/PLAZA.md.
