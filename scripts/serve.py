#!/usr/bin/env python3
"""Local server for the piece. Usage: python3 scripts/serve.py [port] [bind address]

Like `python3 -m http.server`, with two additions:
- the browser never keeps an old copy, so an update always shows after a reload
- a visitor who scans the QR code gets a page on their phone: their photo, their name, enter the world, dance,
  and who their character is meeting

Phones (anything that is not this computer) reach only that page and the few calls it makes, and only with the
code from a QR that a screen has issued. The rest of the folder answers this computer only.
A photo stays in memory for PHOTO_SEC for the phone, shown to whoever holds its code, which is long enough not to be guessed.

The exhibition's record goes to data/<day>/ as it happens, so a crash loses nothing: visitors.jsonl, visitors.csv, summary.json
and photos/. Set UC_DATA to keep it elsewhere and UC_BACKUP_DIR for a second copy (a USB drive, a cloud-synced folder).
It holds the spirit, whether it came from a birthday, the name, how they moved, and counts; in Version NEW also the solar term of birth and the
element balance (the three pillars only with UC_KEEP_PILLARS=1). Never a birth date, a message or a voice.
Version NEW: the world's operator backup is POSTed to /api/backup (or /backup) and lands in data/<day>/backups/; GET returns the latest.
A visitor's delete button removes their kept photo too.
Pass 127.0.0.1 as the bind address to turn all phone features off: the QR code then does not appear.

2 Dec (docs/FLOW.md §3): the visitor's record goes to the page they first got. The Aurascope posts the photo and the record here
(/api/cloud/photo, /api/cloud/record, this computer only); they are queued in data/cloud-queue/ and forwarded to QI_CLOUD_URL
(cloud/worker.js) with QI_CLOUD_TOKEN, retrying while the venue's internet is down. Without QI_CLOUD_URL this server is the cloud's
stand-in: the same /cloud/r/<key> calls, kept in data/cloud/ under sha256(key). Phones reach /cloud/r/<key> GET and DELETE only.
The key itself is never in a file name or a log line. admin.html switches it off (QI_CLOUD_OFF=1 does too).
"""
import csv
import functools
import glob
import hashlib
import hmac
import http.client
import http.server
import io
import json
import os
import queue
import re
import shutil
import socket
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request

PHONE_FILES = {"/plaza.html", "/js/plaza-rules.js",   # (11 Dec) the plaza
               "/name.html", "/me.html", "/js/pass.js", "/js/qi-config.js", "/js/me-qr.js", "/vendor/qrcode-generator.js", "/js/qr.js", "/js/roles.js",
               "/vendor/fonts/me-fonts.css", "/vendor/fonts/eb-garamond-latin-400-normal.woff2", "/vendor/fonts/eb-garamond-latin-400-italic.woff2", "/vendor/fonts/eb-garamond-latin-500-normal.woff2", "/vendor/fonts/eb-garamond-latin-500-italic.woff2", "/vendor/fonts/courier-prime-latin-400-normal.woff2", "/vendor/fonts/courier-prime-latin-700-normal.woff2", "/vendor/fonts/gowun-batang-korean-400-normal.woff2", "/vendor/fonts/gowun-batang-korean-700-normal.woff2", "/vendor/fonts/gowun-batang-latin-400-normal.woff2", "/vendor/fonts/gowun-batang-latin-700-normal.woff2",   # 9 Dec: the voice
               "/vendor/fonts/qi-hk-400.woff2", "/vendor/fonts/qi-hk-700.woff2", "/vendor/fonts/qi-sc-400.woff2", "/vendor/fonts/qi-sc-700.woff2",   # 27 Nov: the page that makes a pass (docs/QR-FIRST.md)
                "/js/names.js", "/js/elements.js", "/js/stories.js",
               # Version NEW: the avatar and the reading are drawn on the phone, in the poster's type
               "/js/saju.js", "/js/reading.js", "/js/avatar.js", "/vendor/fonts/fonts.css",
               # 13 Nov: the gallery of plates (and card.js / keep.js, which the page already needed)
               "/gallery.css", "/js/gallery.js", "/js/aura-art.js", "/js/poems.js", "/js/story.js", "/js/words.js", "/js/camera-aura.js", "/js/camera-face.js", "/js/card.js", "/js/keep.js", "/js/quest.js", "/js/chemistry.js", "/js/gifts.js", "/js/figure.js", "/js/figure-story.js",
               "/vendor/fonts/Inter-400-latin.woff2", "/vendor/fonts/Inter-400-latin-ext.woff2", "/vendor/fonts/Inter-600-latin.woff2", "/vendor/fonts/Inter-600-latin-ext.woff2",
               "/vendor/fonts/ibm-plex-mono-latin-400-normal.woff2", "/vendor/fonts/ibm-plex-mono-latin-500-normal.woff2",
               "/vendor/fonts/instrument-serif-latin-400-normal.woff2", "/vendor/fonts/instrument-serif-latin-400-italic.woff2", "/vendor/fonts/qi-title.woff2",
               # 8 Dec: me.html (the QR's page) served by this computer to a phone on the venue Wi-Fi — the offline fallback — needs these too
               "/js/copy.js", "/js/me-field.js", "/js/me-stage.js",
               "/vendor/fonts/familjen-grotesk-latin-500-normal.woff2", "/vendor/fonts/familjen-grotesk-latin-700-normal.woff2",
               "/vendor/fonts/Gaegu-400-latin.woff2", "/vendor/fonts/Gaegu-700-latin.woff2", "/vendor/fonts/Inter-300-latin.woff2", "/vendor/fonts/Inter-300-latin-ext.woff2",
               "/vendor/fonts/Inter-700-latin.woff2", "/vendor/fonts/Inter-700-latin-ext.woff2", "/vendor/fonts/NotoSerifKR-600-hanja.woff2", "/vendor/fonts/NotoSerifKR-900-hanja.woff2"}
MAX_BODY = 2048
MAX_PHOTO = 4 * 1024 * 1024
MAX_NAME = 40          # rough limit here; js/names.js applies the real rules
MAX_KEPT = 500
MAX_PER_CODE = 5       # a visitor can change their mind, not flood the wall
MIN_GAP_SEC = 1.5      # between two sends from one phone
DANCE_GAP_SEC = 9      # one dance at a time for each character
SAY_GAP_SEC = 6        # one message at a time
ALL_GAP_SEC = 3        # messages to everyone, from anyone: the wall can't take more
PHOTO_SEC = 900        # a photo lives 15 minutes in memory
MAX_PHOTOS = 200       # about 50 MB. Kept photos are safe on disk whatever happens here
STATE_SEC = 3600       # what a phone is told about a visitor, for one hour
MAX_STATES = 800
WATCH_SEC = 12         # a phone that asked this recently is watching: only those get live reports from the world
MAX_STATE_BODY = 512 * 1024   # the screens send many phones' news at once
MAX_ACTIVE = 500       # connections at once, one per phone. Beyond this a phone is turned away, waits and asks again, rather than slowing everyone
MIN_FREE_BYTES = 2 * 1024 ** 3   # stop keeping photos before the disk fills
MAX_BACKUP = 8 * 1024 * 1024     # the world's operator backup (Version NEW), screens only
# Version NEW: the record keeps the day stem, the element balance and the solar term of birth. Not the birth date (never), and
# not the three pillars unless asked: together they point back to one date. Turn on with UC_KEEP_PILLARS=1 or the admin setting.
KEEP_PILLARS = os.environ.get("UC_KEEP_PILLARS") == "1"
STEMS, BRANCHES = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
TERMS = ["立春", "雨水", "驚蟄", "春分", "清明", "穀雨", "立夏", "小滿", "芒種", "夏至", "小暑", "大暑",
         "立秋", "處暑", "白露", "秋分", "寒露", "霜降", "立冬", "小雪", "大雪", "冬至", "小寒", "大寒"]
ELEMENT_KEYS = ("wood", "fire", "earth", "metal", "water")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

lock = threading.Lock()
names = []             # [{ seq, kind, code, name? }]: what phones asked for, read by both screens
seq = 0
per_code = {}
last_from = {}
last_dance = {}
photos = {}            # code -> { at, data }
states = {}            # code -> { at, data }: what the screens say about this visitor
# 19 Nov (TouchDesigner): the two windows talk by BroadcastChannel, which only works inside one Chrome. When the world runs elsewhere —
# TouchDesigner's Web Render TOP is its own browser — aura.html's messages also come through here. Memory only, never written, this computer only.
relay = []             # [{ seq, msg }]
relay_seq = 0
MAX_RELAY = 400
watching = {}          # code -> when a phone last asked


# ───────── the visitor's record in the cloud (2 Dec, docs/FLOW.md §3; the same rules as cloud/worker.js) ─────────
KEY_RE = re.compile(r"^[A-Za-z0-9_-]{22}$")
REC_RE = re.compile(r"^[0-9a-f]{12}$")
# only a clothes pass (QI0: a stem and a name) is kept. A QI1 pass holds the year, month and day pillars and the solar term, which
# point back to one birth date (security review, 2 Dec); the visitor's own link already has it.
PASS_RE = re.compile(r"^QI0-[0-9A-Za-z%._~-]{1,180}$")
MAX_CLOUD_PHOTO = 600 * 1024      # what goes out (the worker's own limit)
MAX_CLOUD_RECORD = 8 * 1024
QI_UNTIL = os.environ.get("QI_UNTIL", "2027-01-18")
QI_ARCHIVE_UNTIL = os.environ.get("QI_ARCHIVE_UNTIL", "2027-12-10")   # (Hayeon, 9 Dec 12:05) the photos of visitors who entered a birthday stay this long
RELATIONS = {"feeds", "fed", "sharpens", "sharpened", "twin", "union", "wake", "signature"}
CLOUD_RATE = 120                  # phone calls to the stand-in that find nothing, per address per minute
HOLD_MIN = float(os.environ.get("QI_HOLD_MIN", "30"))     # a visitor without their own QR: minutes their upload waits to be scanned
REWRITE_MIN = 30                  # a visit older than this cannot be overwritten (a leaked key cannot replace a photo there)
MAX_VISITS = 12                   # visits one QR can hold (6 Dec): a later visit with the same QR is added beside the first
VID_RE = re.compile(r"^[0-9]{1,16}$")
RETRY_CODES = {401, 403, 408, 425, 429}      # and every 5xx: kept and tried again (a wrong token or a WAF rule must not lose a day)
DROP_CODES = {400, 409, 410, 413, 415}       # refused for good: dropped and counted
DELETED_POLL = float(os.environ.get("QI_DELETED_POLL", "600"))   # seconds between asks: which visitors deleted their record (to delete our copy too)
STARTED = time.time()
QUEUE_GIVEUP_DAYS = float(os.environ.get("QI_QUEUE_DAYS", "7"))   # a job still unsent after this many days is given up (logged; the local copy stays)
QUEUE_WARN_SEC = 600              # a job older than this in the queue: the status says the record service is not being reached


def stamp():
    return time.strftime("%H:%M:%S")


def safe_loop(name, body, pause=5):
    """8 Dec: run body() for ever. One unexpected error (a malformed answer, http.client.IncompleteRead, a full disk) used to end a
    background thread for the rest of the day without a word; now it is printed once per kind and the loop goes on."""
    seen = set()
    while True:
        try:
            body()
        except Exception as err:          # noqa: BLE001 — the exhibition must keep running
            kind = f"{type(err).__name__}: {err}"[:160]
            if kind not in seen:
                seen.add(kind)
                print(f"[{stamp()}] {name}: unexpected error ({kind}). Carrying on.", flush=True)
            time.sleep(pause)


def hk_today(now=None):
    """the day in Hong Kong (UTC+8): the last day ends at midnight there, as the service's does"""
    return time.strftime("%Y-%m-%d", time.gmtime((now or time.time()) + 8 * 3600))
try:
    from PIL import Image          # optional: with Pillow the photo loses its metadata and is cut to 1080 px before it leaves
except ImportError:
    Image = None


def key_hash(key):
    return hashlib.sha256(key.encode("ascii")).hexdigest()


def rec_of(key):
    """What the local record may keep of a key: 12 characters of its hash, enough to match, useless to open anything."""
    return key_hash(key)[:12]


def _text(v, n):
    if not isinstance(v, str):
        return ""
    v = re.sub(r"[\x00-\x1f\x7f<>\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]", "", v).strip()   # QA 2 Dec: no bidi controls (U+202E reversed names)
    return v[:n]


def clean_record(d, until=None):
    """The v1 record, known fields only (cloud/worker.js cleanRecord does the same)."""
    until = until or QI_UNTIL
    if not isinstance(d, dict):
        return None
    out = {"v": 1}
    at = _text(d.get("at"), 40)
    if at and re.match(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}", at):
        out["at"] = at
    if isinstance(d.get("stem"), str) and len(d["stem"]) == 1 and d["stem"] in STEMS:
        out["stem"] = d["stem"]
    name = _text(d.get("name"), 24)
    if name:
        out["name"] = name
    if isinstance(d.get("pass"), str) and PASS_RE.fullmatch(d["pass"]):
        out["pass"] = d["pass"]
    if isinstance(d.get("byClothes"), bool):
        out["byClothes"] = d["byClothes"]
    if isinstance(d.get("with"), list):
        w = []
        for x in d["with"][:3]:
            if not isinstance(x, dict):
                continue
            o = {}
            n = _text(x.get("name"), 24)
            if n:
                o["name"] = n
            if isinstance(x.get("stem"), str) and len(x["stem"]) == 1 and x["stem"] in STEMS:
                o["stem"] = x["stem"]
            r = _text(x.get("relation"), 24)
            if r in RELATIONS:
                o["relation"] = r
            if o:
                w.append(o)
        if w:
            out["with"] = w
    if isinstance(d.get("entered"), bool):
        out["entered"] = d["entered"]
    u = d.get("until")
    out["until"] = u if isinstance(u, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", u) and u < until else until
    return out


def clean_photo(data):
    """→ JPEG bytes ready to leave this computer, or None. With Pillow: no metadata, at most 1080 px, under the size limit."""
    if not data.startswith(b"\xff\xd8\xff"):
        return None
    if Image is None:
        return data if len(data) <= MAX_CLOUD_PHOTO else None
    try:
        im = Image.open(io.BytesIO(data))
        im.load()
        im = im.convert("RGB")
        im.thumbnail((1080, 1080))
        for quality in (86, 78, 68, 58):
            out = io.BytesIO()
            im.save(out, "JPEG", quality=quality, optimize=True)     # a fresh file: no EXIF, no GPS, no camera name
            if out.tell() <= MAX_CLOUD_PHOTO:
                return out.getvalue()
    except (OSError, ValueError):
        return None
    return None



# ───────────────────────── the Plaza (11 Dec) ─────────────────────────
# Phones in the plaza (plaza.html) tell this computer where they stand and whom they gave a gift to, two or three times a second,
# and get everyone else back. Nothing is kept on disk and nothing is a key: a plaza id is a random 12-character label the phone
# made for itself. The same rules run in the cloud (cloud/worker.js PlazaRoom) when the page is hosted; js/plaza-rules.js
# explains the gift's power (the two day stems' relation).
PLAZA_ID_RE = re.compile(r"^[A-Za-z0-9_-]{12}$")
PLAZA_ROOM_RE = re.compile(r"^[a-z0-9-]{1,16}$")
PLAZA_TTL = 20          # seconds without a word before a phone has left
PLAZA_COOL = 6          # seconds between two gifts from one phone
PLAZA_KEEP = 120        # seconds an event is handed out
PLAZA_MAX = 300         # people a room holds
_EL = {s: i // 2 for i, s in enumerate(STEMS)}         # wood fire earth metal water


def gift_power(a, b):
    """what a gift from stem a does to stem b: 合 3 · 生 a→b 3 · 生 b→a 2 · same element 2 · 剋 1 · 沖 1 (js/plaza-rules.js healPower)"""
    i, j = STEMS.index(a), STEMS.index(b)
    if (i + 5) % 10 == j:
        return 3
    if i % 2 == j % 2 and abs(i - j) == 6:
        return 1
    ea, eb = _EL[a], _EL[b]
    if ea == eb:
        return 2
    if (ea + 1) % 5 == eb:
        return 3
    if (eb + 1) % 5 == ea:
        return 2
    return 1


def _clean_name(v):
    return "".join(ch for ch in _text(v, 12) if ch not in "~#")


class Plaza:
    def __init__(self):
        self.rooms = {}
        self.lock = threading.Lock()

    def _room(self, name):
        r = self.rooms.get(name)
        if r is None:
            r = self.rooms[name] = {"people": {}, "events": [], "n": 0, "cool": {}}
        return r

    def step(self, room, d, now=None):
        """one phone's word → (status, the room as it answers)"""
        now = time.time() if now is None else now
        if not PLAZA_ROOM_RE.fullmatch(room or ""):
            return 404, {"error": "no such plaza"}
        if not isinstance(d, dict):
            d = {}
        pid = d.get("id")
        with self.lock:
            r = self._room(room)
            people, events = r["people"], r["events"]
            for k in [k for k, p in people.items() if now - p["at"] > PLAZA_TTL]:
                del people[k]
            del events[:len([e for e in events if now - e["t"] > PLAZA_KEEP])]
            if pid is not None:
                if not isinstance(pid, str) or not PLAZA_ID_RE.fullmatch(pid):
                    return 400, {"error": "bad id"}
                stem = d.get("stem")
                if not isinstance(stem, str) or stem not in STEMS:
                    return 400, {"error": "bad stem"}
                if pid not in people and len(people) >= PLAZA_MAX:
                    return 503, {"error": "the plaza is full"}
                p = people.get(pid) or {"id": pid, "qi": 0}
                try:
                    x, z = float(d.get("x", .5)), float(d.get("z", .5))
                except (TypeError, ValueError):
                    x, z = .5, .5
                if x != x or z != z:
                    x, z = .5, .5
                p.update(stem=stem, name=_clean_name(d.get("name")), x=min(1.0, max(0.0, x)), z=min(1.0, max(0.0, z)),
                         face=-1 if d.get("face") == -1 else 1, at=now)
                people[pid] = p
                act = d.get("act")
                if isinstance(act, dict) and act.get("kind") == "heal":
                    to = act.get("to")
                    q = people.get(to) if isinstance(to, str) else None
                    if q is not None and to != pid and now - r["cool"].get(pid, 0) >= PLAZA_COOL:
                        r["cool"][pid] = now
                        r["n"] += 1
                        power = gift_power(stem, q["stem"])
                        q["qi"] += power
                        events.append({"n": r["n"], "t": now, "kind": "heal", "from": pid, "to": to, "stem": stem, "power": power})
            try:
                since = int(d.get("since", 0))
            except (TypeError, ValueError):
                since = 0
            out = [{"id": p["id"], "stem": p["stem"], "name": p["name"], "x": p["x"], "z": p["z"], "face": p["face"], "qi": p["qi"]} for p in people.values()]
            return 200, {"t": now, "n": r["n"], "people": out, "events": [e for e in events if e["n"] > since]}

class Cloud:
    """Sends each visitor's photo and record to the record service, or keeps them here as its stand-in.

    The queue lives on disk (data/cloud-queue/) so a restart or a dropped connection loses nothing; one thread sends it, oldest
    first, backing off while offline. File names carry only 12 characters of the key's hash. A queued job holds the key in its
    content until it is sent (it must name the record), then the file is removed. Switching off empties the queue."""

    def __init__(self, root, url=None, token=None):
        self.root = root
        self.url = (url if url is not None else os.environ.get("QI_CLOUD_URL", "")).rstrip("/")
        self.token = token if token is not None else os.environ.get("QI_CLOUD_TOKEN", "")
        self.env_off = os.environ.get("QI_CLOUD_OFF") == "1"
        self.qdir = os.path.join(root, "cloud-queue")
        self.sdir = os.path.join(root, "cloud")
        self.switch_path = os.path.join(root, "cloud-switch.json")
        self.lock = threading.Lock()
        self.wake = threading.Event()
        self.seq = 0
        self.last_error = None
        self.last_sent = None
        self.sent = 0
        self.dropped = 0
        self.gone = set()                      # 12 hex of keys the service reported deleted / answered 410 (QA 10 Dec)
        try:
            with open(os.path.join(self.qdir, "deleted-recs"), encoding="ascii") as f:
                self.gone = {r.strip() for r in f if REC_RE.fullmatch(r.strip())}
        except OSError:
            pass
        self.on = self._load_switch()
        self.hits = {}
        self.url_error = None
        self.dropped_codes = {}
        self.on_deleted = None          # set by main(): archive.forget_rec — a visitor's Delete also removes this computer's copy
        self.local_deleted = 0
        self.last_deleted_poll = None
        self.delay = 0
        self.job_retry = {}              # job path → (tries, not before): a job the service answered busy waits on its own
        self.last_contact = None         # the last time the service answered at all (a send, a refusal, the deleted list)
        self.reachable = None            # None until the first try
        if hk_today() > QI_UNTIL:          # after the last day nothing of a visitor's record stays on this computer either
            for d in (self.sdir, self.qdir):
                shutil.rmtree(d, ignore_errors=True)
        if self.url:
            u = urllib.parse.urlparse(self.url)
            test_http = os.environ.get("QI_CLOUD_ALLOW_HTTP") == "1" and u.scheme == "http" and u.hostname in ("127.0.0.1", "localhost")
            if u.scheme != "https" and not test_http:
                self.url_error = "QI_CLOUD_URL must start with https:// — nothing is sent (the token and keys would travel in the clear)"
                self.last_error = self.url_error
                print("The record service address does not start with https://. Nothing will be sent until it does; "
                      "records wait in data/cloud-queue/.", flush=True)
            else:
                threading.Thread(target=self._run, daemon=True).start()
                threading.Thread(target=self._deleted_poller, daemon=True).start()
        else:
            threading.Thread(target=self._sweeper, daemon=True).start()

    # ── the switch ──
    def _load_switch(self):
        try:
            with open(self.switch_path, encoding="utf-8") as f:
                return json.load(f).get("on", True) is not False
        except (OSError, ValueError, AttributeError):
            return True

    def enabled(self):
        return self.on and not self.env_off

    def set_on(self, on):
        with self.lock:
            self.on = bool(on)
            os.makedirs(self.root, exist_ok=True)
            with open(self.switch_path + ".part", "w", encoding="utf-8") as f:
                json.dump({"on": self.on, "at": time.time()}, f)
            os.replace(self.switch_path + ".part", self.switch_path)
            if not self.on:
                for path in glob.glob(os.path.join(self.qdir, "*.job")):
                    try:
                        os.remove(path)
                    except OSError:
                        pass
        self.wake.set()

    def probe(self):
        """ask the service once, now (GET /health; an older Worker without it answers 404, which still proves it is reached)
        → { ok, status, ms, error }. Sends no key and no token."""
        if not self.url or self.url_error:
            return {"ok": False, "error": self.url_error or "no record service configured (stand-in)"}
        t0 = time.time()
        try:
            req = urllib.request.Request(f"{self.url}/health", headers={"User-Agent": "qi-record-pc/1"})
            with urllib.request.urlopen(req, timeout=8) as res:
                info = json.loads(res.read().decode("utf-8") or "{}")
                status = res.status
        except urllib.error.HTTPError as err:
            info, status = {}, err.code
        except (urllib.error.URLError, OSError, ValueError, http.client.HTTPException) as err:
            self._reached(False, type(getattr(err, "reason", err)).__name__)
            return {"ok": False, "error": f"not reached ({type(getattr(err, 'reason', err)).__name__})", "ms": int((time.time() - t0) * 1000)}
        ok = status < 500
        self._reached(ok, f"it answered {status}")
        out = {"ok": ok, "status": status, "ms": int((time.time() - t0) * 1000)}
        if isinstance(info, dict):
            out.update({k: info[k] for k in ("until", "closed", "holdMin", "writable") if k in info})
        return out

    def queue_age(self):
        """seconds the oldest queued job has waited (0 when the queue is empty)"""
        jobs = sorted(glob.glob(os.path.join(self.qdir, "*.job")))
        if not jobs:
            return 0
        try:
            return max(0, int(time.time() - os.path.getmtime(jobs[0])))
        except OSError:
            return 0

    def health(self):
        """one word for the operator: ok · queued (waiting, normal) · offline (the service is not reached; records wait) ·
        error (a wrong address or token) · off (switched off) · stand-in (no service configured: kept on this computer)"""
        if not self.enabled():
            return "off"
        if not self.url:
            return "stand-in"
        if self.url_error or "401" in (self.last_error or "") or "403" in (self.last_error or ""):
            return "error"
        if self.reachable is False or self.queue_age() > QUEUE_WARN_SEC:
            return "offline"
        return "queued" if self.queue_age() else "ok"

    def status(self):
        return {"health": self.health(), "queueOldestSec": self.queue_age(), "lastContact": self.last_contact, "reachable": self.reachable,
                "configured": bool(self.url), "mode": "cloud" if self.url else "stand-in", "on": self.on, "envOff": self.env_off,
                "enabled": self.enabled(), "queue": len(glob.glob(os.path.join(self.qdir, "*.job"))), "lastError": self.last_error,
                "lastSent": self.last_sent, "sent": self.sent, "dropped": self.dropped, "droppedCodes": self.dropped_codes,
                "urlError": self.url_error, "until": QI_UNTIL, "holdMin": HOLD_MIN, "pillow": Image is not None,
                "localDeleted": self.local_deleted, "lastDeletedPoll": self.last_deleted_poll,
                "standIn": len(glob.glob(os.path.join(self.sdir, "*", "*", "[0-9]*.json"))) - len(glob.glob(os.path.join(self.sdir, "*", "*", "*.hold.json"))) if not self.url else None}

    # ── from the screens ──
    def put(self, key, kind, payload, hold=False, vid="0"):
        """kind 'photo' (bytes) or 'record' (dict, already clean). hold: a visitor without their own QR (kept on hold until their
        phone opens it). → 'queued' | 'stored' | 'held' | 'deleted' | 'kept' | 'off'"""
        if not self.enabled():
            return "off"
        if not self.url:
            return {200: "stored", 202: "held", 409: "kept", 410: "deleted"}.get(self.stand_put(key, kind, payload, hold, vid), "stored")
        body = payload if kind == "photo" else json.dumps(payload, ensure_ascii=False).encode("utf-8")
        h = key_hash(key)[:12]
        with self.lock:
            os.makedirs(self.qdir, exist_ok=True)
            if kind == "record":       # only the latest record of a visitor needs to go
                for old in glob.glob(os.path.join(self.qdir, f"*-{h}-{vid}-record*.job")):
                    try:
                        os.remove(old)
                    except OSError:
                        pass
            self.seq = (self.seq + 1) % 10000
            name = f"{int(time.time() * 1000):013d}-{self.seq:04d}-{h}-{vid}-{kind}{'-hold' if hold else ''}.job"
            path = os.path.join(self.qdir, name)
            with open(path + ".part", "wb") as f:
                f.write(json.dumps({"k": key, "kind": kind, "hold": bool(hold), "v": vid}).encode("ascii") + b"\n" + body)
            os.replace(path + ".part", path)
        self.wake.set()
        return "queued"

    # ── the sender ──
    def _run(self):
        safe_loop("record sender", self._send_next)

    def _send_next(self):
        """one job from the queue, oldest first. 8 Dec (QA): the service unreachable (or refusing the token) → wait for everything
        (2 s doubling to 5 min) and try the same job again; one job answered busy (5xx, 429) → that job alone waits (its own
        backoff) and the others go ahead, so one stuck job cannot hold back every later visitor; a job unsent for
        QUEUE_GIVEUP_DAYS is given up with a log line."""
        jobs = sorted(glob.glob(os.path.join(self.qdir, "*.job")))
        if not jobs or not self.enabled():
            self.wake.wait(30)
            self.wake.clear()
            return
        now = time.time()
        self.job_retry = {p: v for p, v in self.job_retry.items() if p in jobs}
        due = [p for p in jobs if self.job_retry.get(p, (0, 0))[1] <= now]
        if not due:
            self.wake.wait(max(1, min(30, min(v[1] for v in self.job_retry.values()) - now)))
            self.wake.clear()
            return
        path = due[0]
        try:
            if now - os.path.getmtime(path) > QUEUE_GIVEUP_DAYS * 86400:
                self._remove(path)
                self.dropped += 1
                self.dropped_codes["expired"] = self.dropped_codes.get("expired", 0) + 1
                print(f"[{stamp()}] A queued upload waited more than {QUEUE_GIVEUP_DAYS:g} days and was given up "
                      "(the photo stays in this computer's record).", flush=True)
                return
            with open(path, "rb") as f:
                head, _, body = f.read().partition(b"\n")
            meta = json.loads(head.decode("ascii"))
            key, kind, hold, vid = meta["k"], meta["kind"], bool(meta.get("hold")), str(meta.get("v", "0"))
            if not KEY_RE.fullmatch(key) or kind not in ("photo", "record") or not VID_RE.fullmatch(vid):
                raise ValueError("bad job")
        except (OSError, ValueError, KeyError, UnicodeDecodeError):
            self._remove(path)
            return
        outcome = self._send(key, kind, body, hold, vid)
        if outcome in ("sent", "drop"):
            self._remove(path)
            self.job_retry.pop(path, None)
            self.delay = 0
            return
        if outcome == "busy":                  # this job only: it waits, the next one is tried at once
            tries = self.job_retry.get(path, (0, 0))[0] + 1
            self.job_retry[path] = (tries, now + min(300, 2 ** min(tries, 9)))
            return
        self.delay = min(300, max(2, self.delay * 2))
        self.wake.wait(self.delay)
        self.wake.clear()

    def _reached(self, ok, why=None):
        """remember whether the service answered; print one line when that changes, so the log tells the operator when the
        venue's internet dropped and when it came back"""
        if ok:
            self.last_contact = time.time()
        if ok != self.reachable:
            if ok and self.reachable is False:
                print(f"[{stamp()}] The record service is reachable again; queued records are going out.", flush=True)
            elif not ok:
                print(f"[{stamp()}] The record service cannot be reached ({why}). Records wait in the queue and are sent "
                      "when it is back. The exhibition carries on.", flush=True)
            self.reachable = ok

    def _remove(self, path):
        try:
            os.remove(path)
        except OSError:
            pass

    def _send(self, key, kind, body, hold=False, vid="0"):
        url = f"{self.url}/r/{key}" + ("/photo" if kind == "photo" else "") + f"?v={vid}"
        headers = {"Authorization": "Bearer " + self.token, "Content-Type": "image/jpeg" if kind == "photo" else "application/json",
                   "User-Agent": "qi-record-pc/1"}
        if hold:
            headers["X-Qi-Hold"] = "1"
        req = urllib.request.Request(url, data=body, method="PUT", headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=20) as res:
                res.read()
            self.sent += 1
            self.last_sent = time.time()
            self.last_error = None
            self._reached(True)
            return "sent"
        except urllib.error.HTTPError as err:
            self.last_error = f"{kind}: the service answered {err.code}"
            self._reached(err.code < 500, f"it answered {err.code}")
            if err.code in DROP_CODES:
                # refused for good (bad record, too large, deleted by the visitor, kept and not to be rewritten, closed): do not loop
                if err.code == 410:
                    self._gone(key_hash(key)[:12])    # (QA 10 Dec) the camera's face memory still seats this visitor under the deleted key
                self.dropped += 1
                self.dropped_codes[str(err.code)] = self.dropped_codes.get(str(err.code), 0) + 1
                print(f"The record service refused a {kind} ({err.code}). It will not be retried.", flush=True)
                return "drop"
            if err.code in (401, 403):
                self.last_error += " — check QI_CLOUD_TOKEN and any Cloudflare rule; kept and tried again"
            return "offline" if err.code in (401, 403) else "busy"     # 401/403 hold everything back; 408, 425, 429, 5xx: this job waits
        except (urllib.error.URLError, OSError, ValueError) as err:
            reason = getattr(err, "reason", err)
            self.last_error = f"{kind}: offline ({type(reason).__name__})"
            self._reached(False, type(reason).__name__)
            return "offline"
        except http.client.HTTPException as err:          # a connection cut half-way through an answer
            self.last_error = f"{kind}: the answer was cut off ({type(err).__name__})"
            self._reached(False, type(err).__name__)
            return "offline"

    # ── a visitor deleted their record: our own copy goes too (2 Dec: the Delete button reaches this computer) ──
    def deleted(self, rec):
        """rec = 12 hex of the key's hash. Drops anything still queued for it and asks the archive to delete the local photo."""
        if not REC_RE.fullmatch(rec or ""):
            return
        with self.lock:
            for old in glob.glob(os.path.join(self.qdir, f"*-{rec}-*.job")):
                self._remove(old)
        self.local_deleted += 1
        self._gone(rec)
        if self.on_deleted:
            self.on_deleted(rec)

    def _gone(self, rec):
        """remember a key the service will never take again (deleted by the visitor, 410), so the camera can forget that face"""
        if rec in self.gone:
            return
        self.gone.add(rec)
        try:
            os.makedirs(self.qdir, exist_ok=True)
            with open(os.path.join(self.qdir, "deleted-recs"), "a", encoding="ascii") as f:
                f.write(rec + "\n")
        except OSError:
            pass

    def _since_path(self):
        return os.path.join(self.qdir, "deleted-since")

    def poll_deleted(self):
        """one look at the service's GET /deleted: → number of records it reported, or None when it could not be reached"""
        try:
            with open(self._since_path(), encoding="ascii") as f:
                since = int(f.read().strip() or 0)
        except (OSError, ValueError):
            since = 0
        req = urllib.request.Request(f"{self.url}/deleted?since={since}", method="GET",
                                     headers={"Authorization": "Bearer " + self.token, "User-Agent": "qi-record-pc/1"})
        try:
            with urllib.request.urlopen(req, timeout=20) as res:
                data = json.loads(res.read().decode("utf-8"))
        except (urllib.error.URLError, OSError, ValueError, http.client.HTTPException) as err:
            why = f"it answered {err.code}" if isinstance(err, urllib.error.HTTPError) else type(getattr(err, "reason", err)).__name__
            self.last_error = f"deleted: could not ask the service ({why})"
            if not isinstance(err, urllib.error.HTTPError) or err.code >= 500:
                self._reached(False, type(getattr(err, "reason", err)).__name__)
            return None
        self._reached(True)
        if (self.last_error or "").startswith("deleted:"):
            self.last_error = None
        recs = [r for r in (data.get("recs") or []) if isinstance(r, str) and REC_RE.fullmatch(r)]
        for rec in recs:
            self.deleted(rec)
        now = data.get("now")
        if isinstance(now, (int, float)):
            os.makedirs(self.qdir, exist_ok=True)
            with open(self._since_path() + ".part", "w", encoding="ascii") as f:
                f.write(str(int(now)))
            os.replace(self._since_path() + ".part", self._since_path())
        self.last_deleted_poll = time.time()
        return len(recs)

    def _deleted_poller(self):
        def once():
            if self.token and hk_today() <= QI_UNTIL:
                self.poll_deleted()
            time.sleep(DELETED_POLL)
        safe_loop("deleted-records poller", once, DELETED_POLL)

    # ── the stand-in (no QI_CLOUD_URL): the same record, kept on this computer, with the service's rules (cloud/worker.js) ──
    # 6 Dec (Hayeon: "추후 촬영 사진까지 같은 QR에"): one key holds every visit made with that QR, as the service does:
    #   data/cloud/<h[:2]>/<h>/<visit>.json + <visit>.jpg (held: <visit>.hold.json / .hold.jpg), the tombstone <h[:2]>/<h>.tomb
    def _folder(self, key):
        h = key_hash(key)
        return os.path.join(self.sdir, h[:2], h)

    def _tombpath(self, key):
        return self._folder(key) + ".tomb"

    @staticmethod
    def _held(path):
        return path[:-len(os.path.splitext(path)[1])] + ".hold" + os.path.splitext(path)[1]

    @staticmethod
    def _vid(name):
        m = re.fullmatch(r"([0-9]{1,16})\.(json|jpg)", name)
        return m.group(1) if m else None

    def _lives(self, folder):
        try:
            return [n for n in os.listdir(folder) if self._vid(n)]
        except OSError:
            return []

    def stand_put(self, key, kind, payload, hold=False, vid="0"):
        """→ 200 kept live · 202 kept on hold · 409 an old visit is not rewritten, or the QR is full · 410 the visitor deleted it"""
        folder = self._folder(key)
        live = os.path.join(folder, f"{vid}.{'jpg' if kind == 'photo' else 'json'}")
        with self.lock:
            if os.path.exists(self._tombpath(key)):
                return 410
            try:
                if time.time() - os.path.getmtime(live) > REWRITE_MIN * 60:
                    return 409
            except OSError:
                pass
            lives = self._lives(folder)
            if vid not in {self._vid(n) for n in lives} and len({self._vid(n) for n in lives}) >= MAX_VISITS:
                return 409
            target = self._held(live) if hold and not lives else live
            os.makedirs(folder, exist_ok=True)
            data = payload if kind == "photo" else json.dumps(payload, ensure_ascii=False).encode("utf-8")
            with open(target + ".part", "wb") as f:
                f.write(data)
            os.replace(target + ".part", target)
            return 202 if target != live else 200

    def _claim(self, key):
        """the first read of a held upload within HOLD_MIN makes it live; an older hold is deleted"""
        folder = self._folder(key)
        with self.lock:
            for held in glob.glob(os.path.join(folder, "*.hold.*")):
                try:
                    if time.time() - os.path.getmtime(held) > HOLD_MIN * 60:
                        os.remove(held)
                    else:
                        live = held.replace(".hold.", ".")
                        os.replace(held, live)
                        os.utime(live)          # its age as a live visit starts now
                except OSError:
                    pass

    def sweep(self):
        """unclaimed holds older than HOLD_MIN go; after the last day, everything goes"""
        if hk_today() > QI_UNTIL:
            shutil.rmtree(self.sdir, ignore_errors=True)
            return
        now = time.time()
        for held in glob.glob(os.path.join(self.sdir, "*", "*", "*.hold.*")):
            try:
                if now - os.path.getmtime(held) > HOLD_MIN * 60:
                    os.remove(held)
            except OSError:
                pass

    def _sweeper(self):
        def once():
            self.sweep()
            time.sleep(180)
        safe_loop("stand-in sweeper", once, 180)

    def stand_get(self, key):
        """→ (status, { visits: [record + vid + photo, oldest first], ...the newest } or None)"""
        self._claim(key)
        folder = self._folder(key)
        names = self._lives(folder)
        if not names:
            return 404, None
        vids = sorted({self._vid(n) for n in names}, key=lambda v: (int(v), v))
        visits = []
        for v in vids:
            try:
                with open(os.path.join(folder, v + ".json"), encoding="utf-8") as f:
                    rec = json.load(f)
            except (OSError, ValueError):
                rec = None
            rec = rec if isinstance(rec, dict) else {"v": 1}
            if min(rec.get("until") or QI_UNTIL, QI_UNTIL) < hk_today():
                self.stand_delete(key, tomb=False)
                return 410, None
            visits.append({**rec, "vid": v, "photo": os.path.exists(os.path.join(folder, v + ".jpg"))})
        return 200, {**visits[-1], "v": 2, "visits": visits}

    def stand_photo(self, key, vid=None):
        self._claim(key)
        folder = self._folder(key)
        if vid is None:
            shots = sorted((self._vid(n) for n in self._lives(folder) if n.endswith(".jpg")), key=lambda v: (int(v), v))
            if not shots:
                return None
            vid = shots[-1]
        try:
            with open(os.path.join(folder, vid + ".jpg"), "rb") as f:
                return f.read()
        except OSError:
            return None

    def stand_delete(self, key, tomb=True):
        """removes every visit, held or live, and leaves a marker so that nothing waiting can bring them back"""
        folder = self._folder(key)
        with self.lock:
            shutil.rmtree(folder, ignore_errors=True)
            if tomb and hk_today() <= QI_UNTIL:
                os.makedirs(os.path.dirname(folder), exist_ok=True)
                with open(self._tombpath(key), "w") as f:
                    f.write("deleted by the visitor\n")
        if tomb:
            self.deleted(key_hash(key)[:12])      # and this computer's own copy of the photo, at once

    def limited(self, ip):
        """over the limit? Only answers of 'not found' are counted (miss), so a phone reading its own page is never slowed."""
        now = time.time()
        with self.lock:
            start, n = self.hits.get(ip, (now, 0))
            return now - start <= 60 and n > CLOUD_RATE

    def miss(self, ip):
        now = time.time()
        with self.lock:
            start, n = self.hits.get(ip, (now, 0))
            if now - start > 60:
                start, n = now, 0
            if len(self.hits) > 5000:
                self.hits.clear()
            self.hits[ip] = (start, n + 1)


cloud = None
plaza = Plaza()          # (11 Dec) the plaza's room(s), in memory only


class Archive:
    """The record of the exhibition, written by one thread so that no request ever waits for the disk."""

    FIELDS = ["time", "no", "stem", "hanja", "element", "yin", "from", "term", "balance", "pillars", "name", "movement", "clothes", "entered", "scanned", "photo", "rec"]

    def __init__(self, root=None, mirror=None):
        self.root = root or os.environ.get("UC_DATA") or os.path.join(ROOT, "data")
        self.mirror = mirror if mirror is not None else os.environ.get("UC_BACKUP_DIR")
        self.q = queue.Queue(maxsize=5000)
        self.dropped = 0
        self.seen_scan = set()
        self.last_summary = {}
        self.checked = set()
        threading.Thread(target=self._run, daemon=True).start()
        threading.Thread(target=self._purger, daemon=True).start()     # at start, then every six hours

    # ── called from requests: never touches the disk ──
    def log(self, **event):
        event["at"] = time.time()
        self._put(("event", event))

    def photo(self, code, stem, data):
        self._put(("photo", time.time(), code, stem, data))

    def backup(self, data):
        """Version NEW: the world's operator backup, written by the same thread as everything else. Returns the file name."""
        at = time.time()
        name = "backup-" + time.strftime("%H%M%S", time.localtime(at)) + f"-{int(at * 1000) % 1000:03d}.json"
        self._put(("backup", at, name, data))
        return name

    def latest_backup(self):
        found = sorted(glob.glob(os.path.join(self.root, "*", "backups", "backup-*.json")))
        # (QA 10 Dec) after Shift+Option+R the day starts from nobody: a backup from before that (yesterday's folder) is not offered back
        try:
            aside = os.path.getmtime(os.path.join(self.root, self.SET_ASIDE, ".last"))
            found = [f for f in found if os.path.getmtime(f) > aside]
        except OSError:
            pass
        if not found:
            return None
        with open(found[-1], encoding="utf-8") as f:
            return json.load(f)

    def forget(self, code):
        self._put(("forget", code))
        self.log(event="photo-deleted", code=code)

    def forget_rec(self, rec):
        """A visitor deleted their record (on their page): delete this computer's photos of them, here and in the backup copy.
        rec → code: the day files keep, for each visitor, their code and rec (12 hex of the key's hash), so the code is looked up there;
        the photo files are named by code."""
        if REC_RE.fullmatch(rec or ""):
            self._put(("forget-rec", rec))

    def codes_of(self, rec):
        codes = set()
        for place in self._places():
            for path in self._all_days(place, "visitors.jsonl"):
                try:
                    with open(path, encoding="utf-8") as f:
                        for line in f:
                            if rec not in line:
                                continue
                            try:
                                e = json.loads(line)
                            except ValueError:
                                continue
                            if e.get("rec") == rec and e.get("code"):
                                codes.add(e["code"])
                except OSError:
                    pass
        return codes

    def born_codes(self):
        """The codes of visitors who entered a birthday (born: true in any day's record, set-aside ones too)."""
        codes = set()
        for place in self._places():
            for path in self._all_days(place, "visitors.jsonl"):
                try:
                    with open(path, encoding="utf-8") as f:
                        for line in f:
                            if '"born": true' not in line and '"born":true' not in line:
                                continue
                            try:
                                e = json.loads(line)
                            except ValueError:
                                continue
                            if e.get("born") is True and e.get("code"):
                                codes.add(e["code"])
                except OSError:
                    pass
        return codes

    def purge_photos(self):
        """(Hayeon, 9 Dec 12:05, told on the phone page) After the show's record closes (QI_UNTIL, Hong Kong date) the only photos
        left on this computer are those of visitors who entered a birthday, kept for the artist's research and the exhibition's
        promotion until QI_ARCHIVE_UNTIL; then none. A visitor's Delete removes theirs at any time. QI_KEEP_LOCAL_PHOTOS=1 keeps all."""
        today = hk_today()
        if today <= QI_UNTIL or os.environ.get("QI_KEEP_LOCAL_PHOTOS") == "1":
            return 0
        keep = self.born_codes() if today <= QI_ARCHIVE_UNTIL else set()
        n = 0
        for place in self._places():
            for folder in self._all_days(place, "photos"):
                for f in glob.glob(os.path.join(folder, "*.jpg")):
                    code = os.path.basename(f)[:-4].rsplit("-", 1)[-1]
                    if code not in keep:
                        os.remove(f)
                        n += 1
                if not os.listdir(folder):
                    shutil.rmtree(folder, ignore_errors=True)
        photos.clear()
        if n:
            print(f"{n} photos deleted from this computer (and the backup copy), as the notice promises" + (f"; birthday visitors' photos are kept until {QI_ARCHIVE_UNTIL}." if keep else "."), flush=True)
        return n

    def _purger(self):
        while True:
            self._put(("purge",))
            time.sleep(6 * 3600)

    def scan(self, code):
        if code not in self.seen_scan:
            self.seen_scan.add(code)
            self.log(event="scan", code=code)

    def _put(self, job):
        try:
            self.q.put_nowait(job)
        except queue.Full:
            self.dropped += 1

    def wait(self):
        self.q.join()

    # ── the writer ──
    def _run(self):
        while True:
            job = self.q.get()
            try:
                self._do(job)
            except Exception as err:     # (QA 10 Dec) any error, not only OSError: the writer thread used to die and the day's record stopped silently
                print("Could not write the record:", repr(err), flush=True)
            finally:
                self.q.task_done()

    def _places(self):
        return [self.root] + ([self.mirror] if self.mirror else [])

    SET_ASIDE = "_set-aside"

    def _all_days(self, place, *rest):
        """Day folders and the set-aside ones: a visitor's Delete and the end-of-show purge reach both."""
        return glob.glob(os.path.join(place, "*", *rest)) + glob.glob(os.path.join(place, self.SET_ASIDE, "*", *rest))

    def set_aside(self):
        """(Hayeon, 9 Dec 11:57: "관객 데이터 초기화 — 완전 초기화가 아니라 안 쓰는 폴더로 백업하고 오늘은 빈 폴더로 시작")
        Today's folder (visitors, photos, backups) moves to data/_set-aside/<day>-<time>/, in order after anything already queued;
        the next visitor starts an empty one. Nothing is deleted. Returns the folder name."""
        at = time.time()
        name = self._day(at) + "-" + time.strftime("%H%M%S", time.localtime(at))
        self._put(("set-aside", at, name))
        return name

    @staticmethod
    def _day(at):
        return time.strftime("%Y-%m-%d", time.localtime(at))

    def _do(self, job):
        if job[0] == "event":
            event = job[1]
            for place in self._places():
                folder = os.path.join(place, self._day(event["at"]))
                os.makedirs(folder, exist_ok=True)
                path = os.path.join(folder, "visitors.jsonl")
                # after a power failure the last line may be cut off: start clean, or the next visitor is lost with it
                lead = ""
                if path not in self.checked:
                    self.checked.add(path)
                    if os.path.exists(path) and os.path.getsize(path):
                        with open(path, "rb") as old:
                            old.seek(-1, 2)
                            lead = "" if old.read(1) == b"\n" else "\n"
                with open(path, "a", encoding="utf-8") as f:
                    f.write(lead + json.dumps(event, ensure_ascii=False) + "\n")
            self._maybe_summary(self._day(event["at"]))
        elif job[0] == "photo":
            _, at, code, stem, data = job
            if shutil.disk_usage(self.root if os.path.isdir(self.root) else ROOT).free < MIN_FREE_BYTES:
                print("Disk nearly full: photos are no longer being kept.", flush=True)
                return
            for place in self._places():
                folder = os.path.join(place, self._day(at), "photos")
                os.makedirs(folder, exist_ok=True)
                for old in glob.glob(os.path.join(folder, f"*-{code}.jpg")):
                    os.remove(old)     # a retake replaces the earlier one
                name = time.strftime("%H%M%S", time.localtime(at)) + f"-{stem or 'x'}-{code}.jpg"
                with open(os.path.join(folder, name + ".part"), "wb") as f:
                    f.write(data)
                os.replace(os.path.join(folder, name + ".part"), os.path.join(folder, name))
        elif job[0] == "backup":
            _, at, name, data = job
            for place in self._places():
                folder = os.path.join(place, self._day(at), "backups")
                os.makedirs(folder, exist_ok=True)
                with open(os.path.join(folder, name + ".part"), "w", encoding="utf-8") as f:
                    json.dump(data, f, ensure_ascii=False)
                os.replace(os.path.join(folder, name + ".part"), os.path.join(folder, name))
        elif job[0] == "set-aside":
            _, at, name = job
            for place in self._places():
                src = os.path.join(place, self._day(at))
                if os.path.isdir(src):
                    dst = os.path.join(place, self.SET_ASIDE, name)
                    os.makedirs(os.path.dirname(dst), exist_ok=True)
                    shutil.move(src, dst)
            try:
                os.makedirs(os.path.join(self.root, self.SET_ASIDE), exist_ok=True)
                with open(os.path.join(self.root, self.SET_ASIDE, ".last"), "w", encoding="ascii") as f:
                    f.write(name + "\n")
            except OSError:
                pass
            self.checked.clear()
            self.seen_scan.clear()
            self.last_summary = {}
            print(f"Today's record set aside in {self.SET_ASIDE}/{name}; starting an empty day.", flush=True)
        elif job[0] == "forget":
            for place in self._places():
                for old in self._all_days(place, "photos", f"*-{job[1]}.jpg"):
                    os.remove(old)
        elif job[0] == "forget-rec":
            for code in self.codes_of(job[1]):
                photos.pop(code, None)
                for place in self._places():
                    for old in self._all_days(place, "photos", f"*-{code}.jpg"):
                        os.remove(old)
                self.log(event="photo-deleted", code=code)
        elif job[0] == "purge":
            self.purge_photos()

    def _maybe_summary(self, day, force=False):
        now = time.time()
        if not force and now - self.last_summary.get(day, 0) < 20:
            return
        self.last_summary[day] = now
        stats = self.stats(day)
        text = io.StringIO()
        self.write_csv(day, text)
        for place in self._places():
            folder = os.path.join(place, day)
            if os.path.isdir(folder):
                with open(os.path.join(folder, "summary.json"), "w", encoding="utf-8") as f:
                    json.dump(stats, f, ensure_ascii=False, indent=1)
                with open(os.path.join(folder, "visitors.csv"), "w", encoding="utf-8-sig", newline="") as f:
                    f.write(text.getvalue())

    # ── reading back ──
    def days(self):
        return sorted(d for d in os.listdir(self.root) if re.fullmatch(r"\d{4}-\d{2}-\d{2}", d)) if os.path.isdir(self.root) else []

    def visitors(self, day):
        """One row per visitor, whatever order things happened in."""
        rows, counts = {}, {"dance": 0, "say": 0}
        path = os.path.join(self.root, day, "visitors.jsonl")
        if not os.path.exists(path):
            return rows, counts
        with open(path, encoding="utf-8") as f:
            for line in f:
                try:
                    e = json.loads(line)
                except ValueError:
                    continue         # a line cut off by a power failure
                kind, code = e.get("event"), e.get("code")
                if kind in counts:
                    counts[kind] += 1
                if not code:
                    continue
                r = rows.setdefault(code, {"code": code, "at": e.get("at"), "entered": False, "scanned": False, "photoDeleted": False})
                if kind == "shot" or kind == "entered":
                    r.update({k: e[k] for k in ("no", "stem", "hanja", "element", "yin", "born", "name", "persona", "clothes", "term", "balance", "pillars", "rec") if e.get(k) is not None})
                if kind == "entered":
                    r["entered"] = True
                if kind == "scan":
                    r["scanned"] = True
                if kind == "name":
                    r["name"] = e.get("name")
                if kind == "photo-deleted":
                    r["photoDeleted"] = True
        return {c: r for c, r in rows.items() if r.get("stem")}, counts

    def stats(self, day):
        rows, counts = self.visitors(day)
        vals = list(rows.values())
        by = lambda key: {k: sum(1 for r in vals if r.get(key) == k) for k in sorted({r.get(key) for r in vals if r.get(key)})}
        hours = {}
        for r in vals:
            h = time.strftime("%H", time.localtime(r["at"]))
            hours[h] = hours.get(h, 0) + 1
        folder = os.path.join(self.root, day, "photos")
        return {
            "day": day, "visitors": len(vals), "entered": sum(r["entered"] for r in vals), "fromBirthday": sum(1 for r in vals if r.get("born")),
            "scanned": sum(r["scanned"] for r in vals), "elements": by("element"), "stems": by("hanja"), "terms": by("term"), "hours": dict(sorted(hours.items())),
            "dances": counts["dance"], "messages": counts["say"], "photos": len(glob.glob(os.path.join(folder, "*.jpg"))),
        }

    def write_csv(self, day, out):
        rows, _ = self.visitors(day)
        w = csv.writer(out)
        w.writerow(self.FIELDS)
        folder = os.path.join(self.root, day, "photos")
        safe = lambda v: "'" + v if isinstance(v, str) and v[:1] in "=+-@" else v    # a typed name stays text in a spreadsheet
        for r in sorted(rows.values(), key=lambda x: x["at"]):
            found = glob.glob(os.path.join(folder, f"*-{r['code']}.jpg"))
            w.writerow([time.strftime("%H:%M:%S", time.localtime(r["at"])), r.get("no", ""), r.get("stem", ""), r.get("hanja", ""), r.get("element", ""), "yin" if r.get("yin") else "yang",
                        "birthday" if r.get("born") else "clothes", r.get("term", ""), " ".join(f"{k}:{v}" for k, v in (r.get("balance") or {}).items()), r.get("pillars", ""),
                        safe(r.get("name", "")), r.get("persona", ""), r.get("clothes", ""),
                        "yes" if r["entered"] else "no", "yes" if r["scanned"] else "no", os.path.basename(found[0]) if found else "", r.get("rec", "")])


archive = None


def chart_fields(data):
    """Version NEW: what of a chart the record may keep. Never a birth date; the three pillars only when asked."""
    out = {}
    chart = data.get("chart") if isinstance(data.get("chart"), dict) else {}
    term = data.get("term", chart.get("term"))
    if isinstance(term, dict):
        term = term.get("hz")
    if isinstance(term, str) and term in TERMS:
        out["term"] = term
    balance = data.get("balance", chart.get("balance"))
    if isinstance(balance, dict):
        clean = {k: round(float(v), 2) for k, v in balance.items() if k in ELEMENT_KEYS and isinstance(v, (int, float)) and 0 <= v <= 30}
        if clean:
            out["balance"] = clean
    if KEEP_PILLARS or data.get("keepPillars") is True:
        pills = []
        for key in ("year", "month", "day"):
            given = data.get("pillars") if isinstance(data.get("pillars"), dict) else {}
            v = chart.get(key) or given.get(key)
            if isinstance(v, (list, tuple)) and len(v) == 2 and v[0] in STEMS and v[1] in BRANCHES:
                pills.append(v[0] + v[1])
        if len(pills) == 3:
            out["pillars"] = " ".join(pills)
    return out


def valid_code(code):
    return isinstance(code, str) and 4 <= len(code) <= 16 and code.isascii() and code.isalnum()


def sweep(now):
    """Keeps memory flat for an eight-hour day. Call with the lock held."""
    for code in [c for c, p in photos.items() if now - p["at"] > PHOTO_SEC]:
        del photos[code]
    for code in [c for c, v in states.items() if now - v["at"] > STATE_SEC]:
        del states[code]
    for code in [c for c, at in watching.items() if now - at > WATCH_SEC]:
        del watching[code]
    for who in [w for w, at in last_from.items() if now - at > 60]:
        del last_from[who]
    for code in [c for c, at in last_dance.items() if now - at > 60]:
        del last_dance[code]
    while len(photos) > MAX_PHOTOS:
        del photos[min(photos, key=lambda c: photos[c]["at"])]
    while len(states) > MAX_STATES:
        del states[min(states, key=lambda c: states[c]["at"])]


def private(ip):
    parts = ip.split(".")
    return ip.startswith(("192.168.", "10.")) or (parts[0] == "172" and parts[1].isdigit() and 16 <= int(parts[1]) <= 31)


def wifi_ips():
    """Addresses of real network cards. A VPN's address is useless to a phone, so tunnels are skipped."""
    skip = ("lo", "utun", "tun", "tap", "ppp", "ipsec", "awdl", "llw", "bridge", "vmnet", "vboxnet", "docker", "gif", "stf", "anpi", "ap1")
    found = []
    try:
        if os.name == "nt":
            text = subprocess.run(["ipconfig"], capture_output=True, text=True, timeout=3, errors="ignore").stdout
            block_ok = True
            for line in text.splitlines():
                if line and not line[0].isspace():
                    block_ok = not re.search(r"vpn|tunnel|virtual|vethernet|tap", line, re.I)
                match = re.search(r"IPv4[^:]*:\s*([\d.]+)", line)
                if match and block_ok and private(match.group(1)):
                    found.append(match.group(1))
        else:
            text = subprocess.run(["ifconfig"], capture_output=True, text=True, timeout=3, errors="ignore").stdout
            for block in re.split(r"\n(?=\S)", text):
                name = block.split(":", 1)[0]
                if name.startswith(skip) or "status: inactive" in block:
                    continue
                found += [ip for ip in re.findall(r"inet ([\d.]+)", block) if private(ip)]
    except (OSError, subprocess.SubprocessError):
        pass
    return found


def lan_ip():
    """Where a phone on the same Wi-Fi reaches this computer. UC_PHONE_IP overrides it. Nothing is sent anywhere."""
    if os.environ.get("UC_PHONE_IP"):
        return os.environ["UC_PHONE_IP"]
    ips = wifi_ips()
    if ips:
        return ips[0]
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("10.255.255.255", 1))
            ip = s.getsockname()[0]
        return None if ip.startswith("127.") else ip
    except OSError:
        return None


_own = {"at": 0, "hosts": set()}


def own_hosts():
    """localhost and every address of this computer that a phone could use (refreshed each minute: the Wi-Fi may change)"""
    now = time.time()
    if now - _own["at"] > 60:
        hosts = {"localhost", "127.0.0.1", "::1"}
        try:
            hosts.update(wifi_ips())
        except Exception:
            pass
        for ip in (lan_ip(), os.environ.get("UC_PHONE_IP")):
            if ip:
                hosts.add(ip.lower())
        try:
            with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
                s.connect(("10.255.255.255", 1))
                hosts.add(s.getsockname()[0])
        except OSError:
            pass
        try:
            name = socket.gethostname().lower()
            hosts.update({name, name if name.endswith(".local") else name + ".local"})
        except OSError:
            pass
        _own.update(at=now, hosts=hosts)
    return _own["hosts"]


class Handler(http.server.SimpleHTTPRequestHandler):
    # A phone keeps one connection and reuses it for every poll, instead of making a new one each time over the air.
    protocol_version = "HTTP/1.1"
    timeout = 15       # a phone that walks out of Wi-Fi or goes quiet gives its connection and thread back

    def end_headers(self):
        # phones may keep the page's few files for a minute: a crowd reloading should not mean a crowd downloading
        cache = "max-age=60" if not self.is_local() and urllib.parse.urlparse(self.path).path in PHONE_FILES else "no-store"
        self.send_header("Cache-Control", cache)
        super().end_headers()

    def log_message(self, *args):
        pass

    def is_local(self):
        return self.client_address[0] in ("127.0.0.1", "::1", "::ffff:127.0.0.1")

    def host_ok(self):
        """The Host must be this computer (localhost or one of its own addresses) on this port: a page elsewhere that points a
        name of its own at 127.0.0.1 (DNS rebinding) cannot reach the local-only routes (security review, 2 Dec)."""
        h = (self.headers.get("Host") or "").strip().lower()
        m = re.fullmatch(r"(\[[0-9a-f:.]+\]|[a-z0-9.-]+)(?::(\d{1,5}))?", h)
        if not m:
            return False
        name, port = m.group(1).strip("[]"), m.group(2)
        if int(port or 80) != self.server.server_address[1]:
            return False
        return name in own_hosts()

    def origin_ok(self):
        """A write (POST, PUT, DELETE) that says where it comes from must come from this server's own pages."""
        origin = self.headers.get("Origin")
        if origin is None:
            return True
        return origin.strip().lower() == "http://" + (self.headers.get("Host") or "").strip().lower()

    def guard(self, write):
        if self.host_ok() and (not write or self.origin_ok()):
            return True
        try:                       # read a small body first, so the refused client gets the answer instead of a broken pipe
            n = int(self.headers.get("Content-Length", "0"))
            if 0 < n <= 65536:
                self.rfile.read(n)
        except (ValueError, OSError):
            pass
        self.close_connection = True
        self.reply(403, {"error": "not available"})
        return False

    def reply(self, status, data):
        if status >= 400 and self.command == "POST":
            self.close_connection = True      # its body may be unread: this connection can't be reused
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_json(self, limit=MAX_BODY):
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = -1
        if length <= 0 or length > limit:
            self.reply(413, {"error": "too long"})
            return None
        try:
            data = json.loads(self.rfile.read(length).decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            data = None
        if not isinstance(data, dict):
            self.reply(400, {"error": "bad request"})
            return None
        return data

    def do_GET(self):
        if not self.guard(False):
            return None
        url = urllib.parse.urlparse(self.path)
        query = urllib.parse.parse_qs(url.query)
        code = query.get("c", [""])[0]
        if url.path == "/api/me":
            return self.get_me(code)
        if url.path == "/api/photo":
            return self.get_photo(code, "dl" in query)
        if url.path.startswith("/cloud/plaza/"):
            return self.post_plaza(url.path, look=True)
        if url.path.startswith("/cloud/"):
            return self.cloud_get(url.path)
        if not self.is_local() and url.path not in PHONE_FILES:
            return self.reply(403, {"error": "not available"})
        if not self.is_local() and url.path == "/name.html":
            print("A phone opened the visitor page.", flush=True)
        if url.path == "/api/stats":
            days = archive.days()
            day = query.get("day", [time.strftime("%Y-%m-%d")])[0]
            return self.reply(200, {"days": days, "folder": archive.root, "mirror": archive.mirror, "dropped": archive.dropped, "connections": Server.active, "maxConnections": MAX_ACTIVE, "turnedAway": Server.turned_away, "phonesWatching": len(watching), **archive.stats(day)})
        if url.path == "/api/export":
            day = query.get("day", [time.strftime("%Y-%m-%d")])[0]
            if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", day):
                return self.reply(400, {"error": "bad request"})
            text = io.StringIO()
            archive.write_csv(day, text)
            body = ("\ufeff" + text.getvalue()).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/csv; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Content-Disposition", f'attachment; filename="unseen-chorus-{day}.csv"')
            self.end_headers()
            self.wfile.write(body)
            return None
        if url.path == "/api/cloud/status":
            return self.reply(200, cloud.status())
        if url.path == "/api/health":
            return self.reply(200, health("probe" in query))
        if url.path == "/api/deleted":        # the records that are gone for good (12 hex of their key's hash): the camera forgets those faces
            return self.reply(200, {"recs": sorted(cloud.gone)})
        if url.path == "/api/lan":
            open_to_phones = self.server.server_address[0] != "127.0.0.1"
            return self.reply(200, {"ip": lan_ip() if open_to_phones else None, "port": self.server.server_address[1]})
        if url.path in ("/api/backup", "/backup"):
            try:
                data = archive.latest_backup()
            except (OSError, ValueError):
                data = None
            return self.reply(200, data) if data is not None else self.reply(404, {"error": "no backup"})
        if url.path == "/api/relay":
            since = query.get("since", ["-1"])[0]
            since = int(since) if re.fullmatch(r"-?\d+", since) else -1
            with lock:
                if since < 0:
                    return self.reply(200, {"seq": relay_seq, "msgs": []})   # start listening from now, not from the backlog
                return self.reply(200, {"seq": relay_seq, "msgs": [r["msg"] for r in relay if r["seq"] > since]})
        if url.path == "/api/names":
            since = query.get("since", ["0"])[0]
            since = int(since) if since.isdigit() else 0
            now = time.time()
            with lock:
                sweep(now)
                return self.reply(200, {"seq": seq, "names": [n for n in names if n["seq"] > since], "watching": list(watching)})
        return super().do_GET()

    def get_me(self, code):
        if not valid_code(code):
            return self.reply(400, {"error": "bad request"})
        now = time.time()
        with lock:
            entry = states.get(code)
            if entry is None:
                return self.reply(404, {"error": "unknown"})
            watching[code] = now
            archive.scan(code) if not self.is_local() else None
            data = dict(entry["data"])
            data["photo"] = code in photos
            data["liveLeft"] = max(0, int(data.get("liveUntil", 0) - now))
            if code in photos:
                data["photoLeft"] = max(0, int(PHOTO_SEC - (now - photos[code]["at"])))
                data["photoAt"] = int(photos[code]["at"])
        return self.reply(200, data)

    def get_photo(self, code, download):
        with lock:
            entry = photos.get(code) if valid_code(code) else None
            data = entry["data"] if entry else None
        if data is None:
            return self.reply(404, {"error": "gone"})
        self.send_response(200)
        self.send_header("Content-Type", "image/jpeg")
        self.send_header("Content-Length", str(len(data)))
        if download:
            self.send_header("Content-Disposition", 'attachment; filename="unseen-chorus.jpg"')
        self.end_headers()
        self.wfile.write(data)

    def do_HEAD(self):
        if not self.host_ok():
            return self.reply(403, {"error": "not available"})
        if not self.is_local() and urllib.parse.urlparse(self.path).path not in PHONE_FILES:
            return self.reply(403, {"error": "not available"})
        return super().do_HEAD()

    def do_POST(self):
        if not self.guard(True):
            return None
        path = urllib.parse.urlparse(self.path)
        if path.path == "/api/phone":
            return self.post_phone()
        if path.path.startswith("/cloud/plaza/"):
            return self.post_plaza(path.path)
        if not self.is_local():
            return self.reply(403, {"error": "not available"})
        if path.path == "/api/photo":
            query = urllib.parse.parse_qs(path.query)
            return self.post_photo(query.get("c", [""])[0], query.get("stem", [""])[0], "keep" in query)
        if path.path in ("/api/cloud/photo", "/api/cloud/record"):
            q = urllib.parse.parse_qs(path.query)
            return self.post_cloud(path.path.rsplit("/", 1)[1], q.get("k", [""])[0], q.get("hold", [""])[0] == "1", q.get("v", ["0"])[0])
        if path.path == "/api/cloud/switch":
            data = self.read_json()
            if data is None:
                return None
            if not isinstance(data.get("on"), bool):
                return self.reply(400, {"error": "bad request"})
            cloud.set_on(data["on"])
            print("The cloud record is " + ("on." if data["on"] else "off: nothing is sent, and the queue was emptied."), flush=True)
            return self.reply(200, cloud.status())
        if path.path == "/api/record":
            data = self.read_json()
            if data is None:
                return None
            if data.get("event") in ("shot", "entered") and valid_code(data.get("code")):
                fields = {k: data.get(k) for k in ("event", "code", "no", "stem", "hanja", "element", "yin", "born", "name", "persona", "clothes")}
                # 2 Dec: the link to the visitor's cloud record, as 12 characters of the key's hash; never the key
                if isinstance(data.get("key"), str) and KEY_RE.fullmatch(data["key"]):
                    fields["rec"] = rec_of(data["key"])
                elif isinstance(data.get("rec"), str) and REC_RE.fullmatch(data["rec"]):
                    fields["rec"] = data["rec"]
                fields.update(chart_fields(data))
                archive.log(**{k: v for k, v in fields.items() if v is not None})
            return self.reply(200, {"ok": True})
        if path.path == "/api/set-aside":
            return self.reply(200, {"ok": True, "folder": archive.set_aside()})
        if path.path in ("/api/backup", "/backup"):
            data = self.read_json(MAX_BACKUP)
            if data is None:
                return None
            return self.reply(200, {"ok": True, "file": archive.backup(data)})
        if path.path == "/api/state":
            return self.post_state()
        if path.path == "/api/relay":
            data = self.read_json()
            if data is None:
                return None
            global relay_seq
            with lock:
                relay_seq += 1
                relay.append({"seq": relay_seq, "msg": data})
                del relay[:-MAX_RELAY]
            return self.reply(200, {"seq": relay_seq})
        return self.reply(404, {"error": "not found"})

    # ── the visitor's record (2 Dec, docs/FLOW.md §3) ──
    def cloud_reply(self, status, data=None, body=None, ctype="application/json; charset=utf-8"):
        if status >= 400 and self.command in ("POST", "PUT"):
            self.close_connection = True
        if body is None:
            body = json.dumps(data if data is not None else {}, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-Robots-Tag", "noindex, nofollow, noarchive")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def cloud_target(self, path, deleting=False):
        """/cloud/r/<key>[/photo] → (key, is_photo) or replies and returns None"""
        m = re.fullmatch(r"/cloud/r/([^/]+)(/photo)?", path)
        if not m:
            self.cloud_reply(404, {"error": "not found"})
            return None
        if cloud.url:
            # (QA 10 Dec) a phone that opened the page from this computer (the LAN address) used to be told 404 for good — "Not here
            # yet" forever; its GET / DELETE is passed on to the service instead (no token: these are the phone's own calls)
            self.cloud_forward()
            return None
        if not KEY_RE.fullmatch(m.group(1)):
            self.cloud_reply(400, {"error": "bad key"})
            return None
        # (QA 10 Dec, as the worker since 8 Dec) the limit never stands in front of a record that exists: behind a venue router every
        # phone shares one address, and the waiting phones' misses used to lock out the ones whose photo was there
        if not self.is_local() and not os.path.isdir(cloud._folder(m.group(1))) and cloud.limited(self.client_address[0]):
            self.cloud_reply(429, {"error": "too many requests"})
            return None
        if QI_UNTIL < hk_today() and not deleting:          # deleting is always allowed (it removes whatever is left)
            self.cloud_reply(410, {"error": "the record has been closed after the show"})
            return None
        vid = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query).get("v", [None])[0]
        if vid is not None and not VID_RE.fullmatch(vid):
            self.cloud_reply(400, {"error": "bad visit"})
            return None
        self.vid = vid
        return m.group(1), bool(m.group(2))

    def cloud_miss(self, body):
        """a 404 from the stand-in; only these count toward a phone's limit"""
        if not self.is_local():
            cloud.miss(self.client_address[0])
        return self.cloud_reply(404, body)

    def cloud_forward(self, body=None):
        """pass a phone's own GET / DELETE of /cloud/r/<key>[/photo][?v=], or its POST to /cloud/plaza/<room>, on to the record service, as it is"""
        if self.command not in ("GET", "DELETE") and not (self.command == "POST" and body is not None):
            return self.cloud_reply(405, {"error": "not available"})
        u = urllib.parse.urlparse(self.path)
        req = urllib.request.Request(f"{cloud.url}{u.path[len('/cloud'):]}" + (f"?{u.query}" if u.query else ""), method=self.command, data=body,
                                     headers={"User-Agent": "qi-record-pc/1", **({"Content-Type": "application/json"} if body is not None else {})})
        try:
            with urllib.request.urlopen(req, timeout=20) as res:
                return self.cloud_reply(res.status, body=res.read(), ctype=res.headers.get("Content-Type") or "application/json")
        except urllib.error.HTTPError as err:
            return self.cloud_reply(err.code, body=err.read() or b"{}", ctype=err.headers.get("Content-Type") or "application/json")
        except (urllib.error.URLError, OSError, http.client.HTTPException):
            # the service is out of reach (the venue is offline): the phone sees "not here yet", which is true — the record waits in the queue
            return self.cloud_reply(404, {"error": "not here yet; the record service could not be reached"})

    def post_plaza(self, path, look=False):
        """/cloud/plaza/<room>: a phone in the plaza says where it is (POST, json) or only looks (GET); the room answers"""
        room = path[len("/cloud/plaza/"):]
        if cloud.url:                                   # hosted: the service's own plaza, so phones here and elsewhere share one
            self.cloud_forward(body=None if look else self.read_body(2048))
            return None
        d = {} if look else self.read_json(2048)
        if d is None:
            return None
        status, body = plaza.step(room, d)
        return self.cloud_reply(status, body)

    def cloud_get(self, path):
        t = self.cloud_target(path)
        if t is None:
            return None
        key, is_photo = t
        status, rec = cloud.stand_get(key)
        if status == 404:
            return self.cloud_miss({"error": "none"})
        if status != 200:
            return self.cloud_reply(status, {"error": "deleted after the show"})
        if not is_photo:
            return self.cloud_reply(200, rec)
        data = cloud.stand_photo(key, self.vid)
        if data is None:
            return self.cloud_miss({"error": "none"})
        return self.cloud_reply(200, body=data, ctype="image/jpeg")

    def do_DELETE(self):
        if not self.guard(True):
            return None
        path = urllib.parse.urlparse(self.path).path
        if not path.startswith("/cloud/"):
            return self.reply(403 if not self.is_local() else 405, {"error": "not available"})
        t = self.cloud_target(path, deleting=True)
        if t is None:
            return None
        cloud.stand_delete(t[0])
        if not self.is_local():
            print("A visitor deleted their record from their phone.", flush=True)
        return self.cloud_reply(200, {"ok": True})

    def do_PUT(self):
        """The stand-in, written the way cloud/worker.js is: this computer only, with the token when one is set."""
        if not self.guard(True):
            return None
        path = urllib.parse.urlparse(self.path).path
        if not self.is_local() or not path.startswith("/cloud/"):
            return self.cloud_reply(403, {"error": "not available"})
        token = os.environ.get("QI_CLOUD_TOKEN", "")
        auth = self.headers.get("Authorization", "")
        if token and not (auth.startswith("Bearer ") and hmac.compare_digest(auth[7:].encode("utf-8"), token.encode("utf-8"))):
            return self.cloud_reply(401, {"error": "not allowed"})
        t = self.cloud_target(path)
        if t is None:
            return None
        key, is_photo = t
        if not cloud.enabled():
            return self.cloud_reply(403, {"error": "the cloud record is switched off"})
        body = self.read_body(MAX_CLOUD_PHOTO if is_photo else MAX_CLOUD_RECORD)
        if body is None:
            return None
        hold = self.headers.get("X-Qi-Hold") == "1"
        if is_photo:
            if not body.startswith(b"\xff\xd8\xff"):
                return self.cloud_reply(415, {"error": "not a jpeg"})
            st = cloud.stand_put(key, "photo", body, hold, self.vid or "0")
        else:
            try:
                rec = clean_record(json.loads(body.decode("utf-8")))
            except (ValueError, UnicodeDecodeError):
                rec = None
            if rec is None:
                return self.cloud_reply(400, {"error": "bad record"})
            st = cloud.stand_put(key, "record", rec, hold, self.vid or "0")
        if st == 410:
            return self.cloud_reply(410, {"error": "deleted by the visitor"})
        if st == 409:
            return self.cloud_reply(409, {"error": "already kept; not rewritten"})
        return self.cloud_reply(200, {"ok": True, "held": st == 202})

    def read_body(self, limit):
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = -1
        if length <= 0 or length > limit:
            # (QA 10 Dec) drain a bounded part of the body before answering: a phone or screen still sending an oversize body
            # otherwise hits a closed socket (broken pipe) and never sees the 413
            left = min(max(length, 0), 4 * MAX_PHOTO)
            try:
                while left > 0:
                    chunk = self.rfile.read(min(left, 65536))
                    if not chunk:
                        break
                    left -= len(chunk)
            except OSError:
                pass
            self.cloud_reply(413, {"error": "too large"})
            return None
        return self.rfile.read(length)

    def post_cloud(self, kind, key, hold=False, vid="0"):
        """Screens only: the Aurascope's photo or record for one visitor, queued for the cloud (or kept by the stand-in)."""
        if not KEY_RE.fullmatch(key or "") or not VID_RE.fullmatch(vid or ""):
            return self.cloud_reply(400, {"error": "bad key"})
        if kind == "photo":
            body = self.read_body(MAX_PHOTO)
            if body is None:
                return None
            data = clean_photo(body)
            if data is None:
                return self.cloud_reply(415 if not body.startswith(b"\xff\xd8\xff") else 413, {"error": "not a usable jpeg"})
            return self.cloud_reply(200, {"ok": True, "result": cloud.put(key, "photo", data, hold, vid)})
        body = self.read_body(MAX_CLOUD_RECORD)
        if body is None:
            return None
        try:
            rec = clean_record(json.loads(body.decode("utf-8")))
        except (ValueError, UnicodeDecodeError):
            rec = None
        if rec is None:
            return self.cloud_reply(400, {"error": "bad record"})
        return self.cloud_reply(200, {"ok": True, "result": cloud.put(key, "record", rec, hold, vid)})

    def post_photo(self, code, stem, keep):
        """Screens only: the picture taken at the shutter."""
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = -1
        if not valid_code(code) or length <= 0 or length > MAX_PHOTO:
            return self.reply(413, {"error": "too long"})
        data = self.rfile.read(length)
        if not data.startswith(b"\xff\xd8"):
            return self.reply(400, {"error": "not a photo"})
        now = time.time()
        with lock:
            photos[code] = {"at": now, "data": data}
            sweep(now)
        if keep and len(stem) == 1 and stem in "甲乙丙丁戊己庚辛壬癸":   # (QA 10 Dec) "" is in every string: an empty stem saved a photo
            archive.photo(code, stem, data)
        return self.reply(200, {"ok": True})

    def post_state(self):
        """Screens only: { items: [{ code, ...fields }] } merged into what each visitor's phone sees."""
        data = self.read_json(MAX_STATE_BODY)
        if data is None:
            return None
        items = data.get("items") if isinstance(data.get("items"), list) else [data]
        now = time.time()
        with lock:
            for item in items:
                code = item.pop("code", None) if isinstance(item, dict) else None
                if not valid_code(code):
                    continue
                entry = states.get(code) or {"at": now, "data": {}}
                entry["data"].update(item)
                entry["at"] = now
                states[code] = entry
            sweep(now)
        return self.reply(200, {"ok": True})

    def post_phone(self):
        """A phone: { code, kind: name | enter | dance | say | forget, name?, text?, to? }. Only for a code a screen has issued."""
        global seq
        data = self.read_json()
        if data is None:
            return None
        code, kind, name, text, to = data.get("code"), data.get("kind"), data.get("name"), data.get("text"), data.get("to")
        if not valid_code(code) or kind not in ("name", "enter", "dance", "say", "forget"):
            return self.reply(400, {"error": "bad request"})
        if kind == "say" and (not isinstance(text, str) or not text.strip() or len(text) > MAX_NAME or not (isinstance(to, int) or to == "all")):
            return self.reply(400, {"error": "bad request"})
        if kind == "name" and (not isinstance(name, str) or not name.strip() or len(name) > MAX_NAME):
            return self.reply(400, {"error": "bad request"})
        now, who = time.time(), self.client_address[0]
        with lock:
            if code not in states:
                return self.reply(404, {"error": "unknown"})
            if kind == "forget":
                photos.pop(code, None)
                archive.forget(code)
                return self.reply(200, {"ok": True})
            if kind in ("dance", "say"):
                key, gap = (code, DANCE_GAP_SEC) if kind == "dance" else (code + "say", SAY_GAP_SEC)
                if kind == "say" and to == "all":
                    if now - last_dance.get("#all", 0) < ALL_GAP_SEC:
                        return self.reply(429, {"error": "too fast"})
                if now - last_dance.get(key, 0) < gap:
                    return self.reply(429, {"error": "too fast"})
                if states[code]["data"].get("state") != "world" or now > states[code]["data"].get("liveUntil", 0):
                    return self.reply(409, {"error": "not in the world"})
                last_dance[key] = now
                if kind == "say" and to == "all":
                    last_dance["#all"] = now
            else:
                if now - last_from.get(who, 0) < MIN_GAP_SEC:
                    return self.reply(429, {"error": "too fast"})
                if kind == "name":
                    if per_code.get(code, 0) >= MAX_PER_CODE:
                        return self.reply(429, {"error": "too many"})
                    per_code[code] = per_code.get(code, 0) + 1
                last_from[who] = now
            seq += 1
            item = {"seq": seq, "kind": kind, "code": code}
            if kind == "name":
                item["name"] = name
            if kind == "say":
                item["text"], item["to"] = text, to
            names.append(item)
            del names[:-MAX_KEPT]
            while len(per_code) > MAX_STATES:
                del per_code[next(iter(per_code))]
        if kind == "name":
            archive.log(event="name", code=code, name=name)
            print("A name arrived." if not self.is_local() else "A name arrived from this computer.", flush=True)
        if kind in ("dance", "say"):
            archive.log(event=kind)      # how many, not what: a message's words are never kept
        return self.reply(200, {"ok": True})


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 256   # the standard 5 refuses connections when many phones ask at the same moment
    daemon_threads = True
    slots = threading.BoundedSemaphore(MAX_ACTIVE)
    active = 0
    turned_away = 0
    told_at = 0

    def process_request(self, request, client_address):
        if not self.slots.acquire(blocking=False):      # too many at once: this one tries again shortly
            Server.turned_away += 1
            if time.time() - Server.told_at > 30:
                Server.told_at = time.time()
                print(f"Too many connections at once: {Server.turned_away} turned away so far. They will try again by themselves.", flush=True)
            self.shutdown_request(request)
            return
        Server.active += 1
        super().process_request(request, client_address)

    def process_request_thread(self, request, client_address):
        try:
            super().process_request_thread(request, client_address)
        finally:
            Server.active -= 1
            self.slots.release()

    def handle_error(self, request, client_address):
        # a phone leaving, or a browser closing a connection it kept open, is ordinary. Only real faults belong in the log
        if isinstance(sys.exc_info()[1], (ConnectionError, TimeoutError)):
            return
        super().handle_error(request, client_address)


def disk_free(path):
    try:
        return shutil.disk_usage(path if os.path.isdir(path) else ROOT).free
    except OSError:
        return None


def writable(path):
    """can this server write there now? (a USB drive pulled out, a folder made read-only)"""
    try:
        os.makedirs(path, exist_ok=True)
        probe = os.path.join(path, ".write-test")
        with open(probe, "w") as f:
            f.write("ok")
        os.remove(probe)
        return True
    except OSError:
        return False


def health(probe=False):
    """8 Dec: one answer for the operator (scripts/qi-status.py, admin.html): is everything that keeps the record working?
    problems = what needs a person; the exhibition itself keeps running whatever this says."""
    c = cloud.status()
    free = disk_free(archive.root)
    out = {"ok": True, "problems": [], "uptimeSec": int(time.time() - STARTED), "now": time.time(),
           "data": {"folder": archive.root, "writable": writable(archive.root), "freeBytes": free,
                    "mirror": archive.mirror, "mirrorWritable": writable(archive.mirror) if archive.mirror else None,
                    "queuedEvents": archive.q.qsize(), "dropped": archive.dropped},
           "phones": {"connections": Server.active, "turnedAway": Server.turned_away, "watching": len(watching)},
           "cloud": c}
    p = out["problems"]
    if not out["data"]["writable"]:
        p.append(f"the record folder cannot be written: {archive.root}")
    if free is not None and free < MIN_FREE_BYTES:
        p.append(f"less than {MIN_FREE_BYTES // 1024 ** 3} GB free on the record's disk: photos are no longer kept")
    if archive.mirror and not out["data"]["mirrorWritable"]:
        p.append(f"the second copy (UC_BACKUP_DIR) cannot be written: {archive.mirror}")
    if c["health"] == "error":
        p.append("the record service refuses this computer (address or token): " + str(c.get("urlError") or c.get("lastError")))
    elif c["health"] == "offline":
        p.append(f"the record service is not reached; {c['queue']} item(s) waiting, the oldest {c['queueOldestSec'] // 60} min. "
                 "Visitors' photos reach their phones once the internet is back")
    if c["dropped"]:
        out["notes"] = [f"{c['dropped']} upload(s) refused for good by the service: {c['droppedCodes']} "
                        "(410 = the visitor had deleted it, 409 = an old visit not rewritten; these are normal)"]
    if probe:
        out["probe"] = cloud.probe()
        if cloud.url and not out["probe"].get("ok"):
            p.append("the record service did not answer just now: " + str(out["probe"].get("error") or out["probe"].get("status")))
    out["ok"] = not p
    return out


def vpn_on():
    """All traffic through a tunnel? Then phones usually can't reach this computer."""
    try:
        out = subprocess.run(["route", "-n", "get", "default"], capture_output=True, text=True, timeout=3).stdout
        return bool(re.search(r"interface:\s*(utun|tun|ppp|ipsec)", out))
    except (OSError, subprocess.SubprocessError):
        return False


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    bind = sys.argv[2] if len(sys.argv) > 2 else "0.0.0.0"
    global archive
    archive = Archive()
    global cloud
    cloud = Cloud(archive.root)
    cloud.on_deleted = archive.forget_rec
    sys.setswitchinterval(.001)   # with many requests running, the thread accepting new ones must not wait its turn for long
    handler = functools.partial(Handler, directory=ROOT)
    print(f"The record of the exhibition is kept in {archive.root}" + (f" and {archive.mirror}" if archive.mirror else ""), flush=True)
    print(f"Unseen Chorus: http://localhost:{port}/world.html  ·  http://localhost:{port}/aura.html")
    print(("Visitors' records go to the record service (" + urllib.parse.urlparse(cloud.url).netloc + ")" if cloud.url else
           "Visitors' records are kept on this computer (stand-in for the record service: set QI_CLOUD_URL and QI_CLOUD_TOKEN to send them)")
          + ("" if cloud.enabled() else " — switched OFF") + ".", flush=True)
    ip = lan_ip() if bind != "127.0.0.1" else None
    print(f"Phones on the same Wi-Fi can reach only the visitor page: http://{ip}:{port}/name.html" if ip else "The phone page is off.")
    if ip and vpn_on():
        print("A VPN is on. It will probably stop phones from connecting: turn it off, or allow local network access in it.", flush=True)
    if not writable(archive.root):
        print(f"WARNING: the record folder {archive.root} cannot be written. Set UC_DATA to a folder that can.", flush=True)
    if archive.mirror and not writable(archive.mirror):
        print(f"WARNING: the second copy {archive.mirror} (UC_BACKUP_DIR) cannot be written; only the first copy is kept.", flush=True)
    print(f"Status at any time: python3 scripts/qi-status.py {port}   (or http://localhost:{port}/api/health)", flush=True)
    try:
        httpd = Server((bind, port), handler)
    except OSError as err:
        print(f"Port {port} cannot be used ({err.strerror or err}). Is the server already running? "
              f"Check with: python3 scripts/qi-status.py {port} — or start on another port: python3 scripts/serve.py {port + 1}", flush=True)
        sys.exit(2)
    httpd.serve_forever()


if __name__ == "__main__":
    main()
