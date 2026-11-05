#!/usr/bin/env python3
"""Local server for the piece. Usage: python3 scripts/serve.py [port] [bind address]

Like `python3 -m http.server`, with two additions:
- the browser never keeps an old copy, so an update always shows after a reload
- a visitor who scans the QR code gets a page on their phone: their photo, their name, enter the world, dance,
  and who their character is meeting

Phones (anything that is not this computer) reach only that page and the few calls it makes, and only with the
code from a QR that a screen has issued. The rest of the folder answers this computer only.
Everything is kept in memory and nothing is written to disk. A photo disappears after PHOTO_SEC, when the visitor
deletes it, or when the server stops. It is shown to whoever holds its code, which is long enough not to be guessed.
Pass 127.0.0.1 as the bind address to turn all of this off: the QR code then does not appear.
"""
import functools
import http.server
import json
import os
import re
import socket
import subprocess
import sys
import threading
import time
import urllib.parse

PHONE_FILES = {"/name.html", "/js/names.js", "/js/elements.js", "/js/stories.js"}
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
MAX_PHOTOS = 60
STATE_SEC = 3600       # what a phone is told about a visitor, for one hour
MAX_STATES = 800
WATCH_SEC = 12         # a phone that asked this recently is watching: only those get live reports from the world
MAX_STATE_BODY = 8192

lock = threading.Lock()
names = []             # [{ seq, kind, code, name? }]: what phones asked for, read by both screens
seq = 0
per_code = {}
last_from = {}
last_dance = {}
photos = {}            # code -> { at, data }
states = {}            # code -> { at, data }: what the screens say about this visitor
watching = {}          # code -> when a phone last asked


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
    timeout = 15       # a phone that walks out of Wi-Fi halfway through a request can't hold a thread

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args):
        pass

    def is_local(self):
        return self.client_address[0] in ("127.0.0.1", "::1", "::ffff:127.0.0.1")

    def reply(self, status, data):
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
        if url.path == "/api/lan":
            open_to_phones = self.server.server_address[0] != "127.0.0.1"
            return self.reply(200, {"ip": lan_ip() if open_to_phones else None, "port": self.server.server_address[1]})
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
            return self.post_photo(urllib.parse.parse_qs(path.query).get("c", [""])[0])
        if path.path == "/api/state":
            return self.post_state()
        return self.reply(404, {"error": "not found"})

    def post_photo(self, code):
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
        return self.reply(200, {"ok": True})

    def post_state(self):
        """Screens only: { code, ...fields } merged into what this visitor's phone sees."""
        data = self.read_json(MAX_STATE_BODY)
        if data is None:
            return None
        code = data.pop("code", None)
        if not valid_code(code):
            return self.reply(400, {"error": "bad request"})
        now = time.time()
        with lock:
            entry = states.get(code) or {"at": now, "data": {}}
            entry["data"].update(data)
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
            print("A name arrived." if not self.is_local() else "A name arrived from this computer.", flush=True)
        return self.reply(200, {"ok": True})


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 256   # the standard 5 refuses connections when many phones ask at the same moment
    daemon_threads = True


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
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    handler = functools.partial(Handler, directory=root)
    print(f"Unseen Chorus: http://localhost:{port}/world.html  ·  http://localhost:{port}/aura.html")
    ip = lan_ip() if bind != "127.0.0.1" else None
    print(f"Phones on the same Wi-Fi can reach only the visitor page: http://{ip}:{port}/name.html" if ip else "The phone page is off.")
    if ip and vpn_on():
        print("A VPN is on. It will probably stop phones from connecting: turn it off, or allow local network access in it.", flush=True)
    Server((bind, port), handler).serve_forever()


if __name__ == "__main__":
    main()
