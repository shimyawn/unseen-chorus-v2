#!/usr/bin/env python3
"""Local server for the piece. Usage: python3 scripts/serve.py [port] [bind address]

Like `python3 -m http.server`, with two additions:
- the browser never keeps an old copy, so an update always shows after a reload
- visitors can name their character from their phone on the same Wi-Fi

Phones (anything that is not this computer) can only open the name page and send a name. The rest of the
folder and the list of names answer this computer only. Names stay in memory here until the world has read them.
Pass 127.0.0.1 as the bind address to turn phone naming off: the QR code then does not appear.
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

PHONE_FILES = {"/name.html", "/js/names.js"}
MAX_BODY = 1024
MAX_NAME = 40          # rough limit here; js/names.js applies the real rules
MAX_KEPT = 500
MAX_PER_CODE = 5       # a visitor can change their mind, not flood the wall
MIN_GAP_SEC = 1.5      # between two sends from one phone

lock = threading.Lock()
names = []             # [{ seq, code, name }]
seq = 0
per_code = {}
last_from = {}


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

    def do_GET(self):
        url = urllib.parse.urlparse(self.path)
        if not self.is_local() and url.path not in PHONE_FILES:
            return self.reply(403, {"error": "not available"})
        if not self.is_local() and url.path == "/name.html":
            print("A phone opened the name page.", flush=True)
        if url.path == "/api/lan":
            open_to_phones = self.server.server_address[0] != "127.0.0.1"
            return self.reply(200, {"ip": lan_ip() if open_to_phones else None, "port": self.server.server_address[1]})
        if url.path == "/api/names":
            since = urllib.parse.parse_qs(url.query).get("since", ["0"])[0]
            since = int(since) if since.isdigit() else 0
            with lock:
                return self.reply(200, {"seq": seq, "names": [n for n in names if n["seq"] > since]})
        return super().do_GET()

    def do_HEAD(self):
        if not self.is_local() and urllib.parse.urlparse(self.path).path not in PHONE_FILES:
            return self.reply(403, {"error": "not available"})
        return super().do_HEAD()

    def do_POST(self):
        global seq
        if urllib.parse.urlparse(self.path).path != "/api/name":
            return self.reply(404, {"error": "not found"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = -1
        if length <= 0 or length > MAX_BODY:
            return self.reply(413, {"error": "too long"})
        try:
            data = json.loads(self.rfile.read(length).decode("utf-8"))
            code, name = data["code"], data["name"]
        except (ValueError, KeyError, TypeError, UnicodeDecodeError):
            return self.reply(400, {"error": "bad request"})
        valid_code = isinstance(code, str) and 4 <= len(code) <= 10 and code.isascii() and code.isalnum()
        if not valid_code or not isinstance(name, str) or not name.strip() or len(name) > MAX_NAME:
            return self.reply(400, {"error": "bad request"})
        now, who = time.time(), self.client_address[0]
        with lock:
            if now - last_from.get(who, 0) < MIN_GAP_SEC:
                return self.reply(429, {"error": "too fast"})
            if per_code.get(code, 0) >= MAX_PER_CODE:
                return self.reply(429, {"error": "too many"})
            last_from[who] = now
            per_code[code] = per_code.get(code, 0) + 1
            seq += 1
            names.append({"seq": seq, "code": code, "name": name})
            del names[:-MAX_KEPT]
        print("A name arrived." if not self.is_local() else "A name arrived from this computer.", flush=True)
        return self.reply(200, {"ok": True})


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
    print(f"Phones on the same Wi-Fi can reach only the name page: http://{ip}:{port}/name.html" if ip else "Phone naming is off.")
    if ip and vpn_on():
        print("A VPN is on. It will probably stop phones from connecting: turn it off, or allow local network access in it.", flush=True)
    http.server.ThreadingHTTPServer((bind, port), handler).serve_forever()


if __name__ == "__main__":
    main()
