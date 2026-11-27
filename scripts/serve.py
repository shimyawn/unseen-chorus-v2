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
"""
import csv
import functools
import glob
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
import urllib.parse

PHONE_FILES = {"/name.html", "/me.html", "/js/pass.js", "/js/qr.js", "/js/roles.js",
               "/vendor/fonts/me-fonts.css", "/vendor/fonts/eb-garamond-latin-400-normal.woff2", "/vendor/fonts/eb-garamond-latin-400-italic.woff2", "/vendor/fonts/eb-garamond-latin-500-normal.woff2", "/vendor/fonts/eb-garamond-latin-500-italic.woff2", "/vendor/fonts/courier-prime-latin-400-normal.woff2", "/vendor/fonts/courier-prime-latin-700-normal.woff2", "/vendor/fonts/gowun-batang-korean-400-normal.woff2", "/vendor/fonts/gowun-batang-korean-700-normal.woff2", "/vendor/fonts/qi-hk-400.woff2", "/vendor/fonts/qi-hk-700.woff2", "/vendor/fonts/qi-sc-400.woff2", "/vendor/fonts/qi-sc-700.woff2",   # 27 Nov: the page that makes a pass (docs/QR-FIRST.md)
                "/js/names.js", "/js/elements.js", "/js/stories.js",
               # Version NEW: the avatar and the reading are drawn on the phone, in the poster's type
               "/js/saju.js", "/js/reading.js", "/js/avatar.js", "/vendor/fonts/fonts.css",
               # 13 Nov: the gallery of plates (and card.js / keep.js, which the page already needed)
               "/gallery.css", "/js/gallery.js", "/js/aura-art.js", "/js/poems.js", "/js/story.js", "/js/words.js", "/js/camera-aura.js", "/js/camera-face.js", "/js/card.js", "/js/keep.js", "/js/quest.js", "/js/chemistry.js", "/js/gifts.js", "/js/figure.js", "/js/figure-story.js",
               "/vendor/fonts/Inter-400-latin.woff2", "/vendor/fonts/Inter-400-latin-ext.woff2", "/vendor/fonts/Inter-600-latin.woff2", "/vendor/fonts/Inter-600-latin-ext.woff2",
               "/vendor/fonts/ibm-plex-mono-latin-400-normal.woff2", "/vendor/fonts/ibm-plex-mono-latin-500-normal.woff2",
               "/vendor/fonts/instrument-serif-latin-400-normal.woff2", "/vendor/fonts/instrument-serif-latin-400-italic.woff2", "/vendor/fonts/qi-title.woff2"}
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


class Archive:
    """The record of the exhibition, written by one thread so that no request ever waits for the disk."""

    FIELDS = ["time", "no", "stem", "hanja", "element", "yin", "from", "term", "balance", "pillars", "name", "movement", "clothes", "entered", "scanned", "photo"]

    def __init__(self, root=None, mirror=None):
        self.root = root or os.environ.get("UC_DATA") or os.path.join(ROOT, "data")
        self.mirror = mirror if mirror is not None else os.environ.get("UC_BACKUP_DIR")
        self.q = queue.Queue(maxsize=5000)
        self.dropped = 0
        self.seen_scan = set()
        self.last_summary = {}
        self.checked = set()
        threading.Thread(target=self._run, daemon=True).start()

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
        if not found:
            return None
        with open(found[-1], encoding="utf-8") as f:
            return json.load(f)

    def forget(self, code):
        self._put(("forget", code))
        self.log(event="photo-deleted", code=code)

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
            except OSError as err:
                print("Could not write the record:", err, flush=True)
            finally:
                self.q.task_done()

    def _places(self):
        return [self.root] + ([self.mirror] if self.mirror else [])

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
        elif job[0] == "forget":
            for place in self._places():
                for old in glob.glob(os.path.join(place, "*", "photos", f"*-{job[1]}.jpg")):
                    os.remove(old)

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
                    r.update({k: e[k] for k in ("no", "stem", "hanja", "element", "yin", "born", "name", "persona", "clothes", "term", "balance", "pillars") if e.get(k) is not None})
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
                        "yes" if r["entered"] else "no", "yes" if r["scanned"] else "no", os.path.basename(found[0]) if found else ""])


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
        url = urllib.parse.urlparse(self.path)
        query = urllib.parse.parse_qs(url.query)
        code = query.get("c", [""])[0]
        if url.path == "/api/me":
            return self.get_me(code)
        if url.path == "/api/photo":
            return self.get_photo(code, "dl" in query)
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
        if not self.is_local() and urllib.parse.urlparse(self.path).path not in PHONE_FILES:
            return self.reply(403, {"error": "not available"})
        return super().do_HEAD()

    def do_POST(self):
        path = urllib.parse.urlparse(self.path)
        if path.path == "/api/phone":
            return self.post_phone()
        if not self.is_local():
            return self.reply(403, {"error": "not available"})
        if path.path == "/api/photo":
            query = urllib.parse.parse_qs(path.query)
            return self.post_photo(query.get("c", [""])[0], query.get("stem", [""])[0], "keep" in query)
        if path.path == "/api/record":
            data = self.read_json()
            if data is None:
                return None
            if data.get("event") in ("shot", "entered") and valid_code(data.get("code")):
                fields = {k: data.get(k) for k in ("event", "code", "no", "stem", "hanja", "element", "yin", "born", "name", "persona", "clothes")}
                fields.update(chart_fields(data))
                archive.log(**{k: v for k, v in fields.items() if v is not None})
            return self.reply(200, {"ok": True})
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
        if keep and stem in "甲乙丙丁戊己庚辛壬癸":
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
    sys.setswitchinterval(.001)   # with many requests running, the thread accepting new ones must not wait its turn for long
    handler = functools.partial(Handler, directory=ROOT)
    print(f"The record of the exhibition is kept in {archive.root}" + (f" and {archive.mirror}" if archive.mirror else ""), flush=True)
    print(f"Unseen Chorus: http://localhost:{port}/world.html  ·  http://localhost:{port}/aura.html")
    ip = lan_ip() if bind != "127.0.0.1" else None
    print(f"Phones on the same Wi-Fi can reach only the visitor page: http://{ip}:{port}/name.html" if ip else "The phone page is off.")
    if ip and vpn_on():
        print("A VPN is on. It will probably stop phones from connecting: turn it off, or allow local network access in it.", flush=True)
    Server((bind, port), handler).serve_forever()


if __name__ == "__main__":
    main()
