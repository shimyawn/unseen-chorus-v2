#!/usr/bin/env python3
"""氣色 — is everything that keeps the record working? (8 Dec, docs/OPERATIONS-NEW.md)
   python3 scripts/qi-status.py [port]           one look (asks the record service once, too)
   python3 scripts/qi-status.py [port] --watch   every 30 s until Ctrl+C
Reads http://127.0.0.1:<port>/api/health from the running scripts/serve.py (this computer only). Prints no key, no token and no
visitor data. Exit code: 0 all well · 1 something needs a person · 2 the server is not running."""
import json
import sys
import time
import urllib.request

args = [a for a in sys.argv[1:] if not a.startswith("--")]
PORT = args[0] if args else "8000"
WATCH = "--watch" in sys.argv


def ago(t):
    if not t:
        return "never"
    s = int(time.time() - t)
    return f"{s} s ago" if s < 120 else f"{s // 60} min ago" if s < 7200 else f"{s // 3600} h ago"


def gb(n):
    return "?" if n is None else f"{n / 1024 ** 3:.1f} GB"


def look():
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/api/health?probe=1", timeout=15) as r:
            h = json.loads(r.read().decode("utf-8"))
    except Exception as err:        # noqa: BLE001
        print(f"[{time.strftime('%H:%M:%S')}] The server on port {PORT} does not answer ({type(err).__name__}).")
        print("  Start it: scripts/start-mac.command (or python3 scripts/serve.py " + PORT + "). Another port? python3 scripts/qi-status.py <port>")
        return 2
    c, d, ph = h["cloud"], h["data"], h["phones"]
    word = {"ok": "OK — sending", "queued": "OK — sending what is queued", "offline": "NOT REACHED — records wait in the queue",
            "error": "REFUSED — check the address and token", "off": "SWITCHED OFF (admin.html)", "stand-in": "kept on this computer (no record service set)"}
    print(f"[{time.strftime('%H:%M:%S')}] 氣色 server on port {PORT}, up {h['uptimeSec'] // 3600} h {h['uptimeSec'] // 60 % 60} min")
    print(f"  record service : {word.get(c['health'], c['health'])}")
    if c.get("configured"):
        pr = h.get("probe") or {}
        print(f"    asked now    : " + (f"answered in {pr.get('ms')} ms" + (" · the show's record is closed" if pr.get("closed") else "")
                                         if pr.get("ok") else f"no answer — {pr.get('error') or pr.get('status')}"))
        print(f"    queue        : {c['queue']} waiting" + (f", oldest {c['queueOldestSec'] // 60} min {c['queueOldestSec'] % 60} s" if c["queue"] else ""))
        print(f"    sent         : {c['sent']} since start · last {ago(c['lastSent'])} · last contact {ago(c['lastContact'])}")
        print(f"    deletions    : {c['localDeleted']} visitor deletes applied here · last check {ago(c['lastDeletedPoll'])}")
        if c["dropped"]:
            print(f"    refused      : {c['dropped']} {c['droppedCodes']} (410 visitor deleted · 409 old visit: normal)")
        if c.get("lastError"):
            print(f"    last error   : {c['lastError']}")
    else:
        print(f"    kept here    : {c.get('standIn') or 0} visit record(s) in the stand-in")
    print(f"  record folder  : {d['folder']} · {'writable' if d['writable'] else 'NOT WRITABLE'} · {gb(d['freeBytes'])} free")
    if d.get("mirror"):
        print(f"  second copy    : {d['mirror']} · {'writable' if d['mirrorWritable'] else 'NOT WRITABLE'}")
    print(f"  phones         : {ph['connections']} connected now · {ph['turnedAway']} turned away (they retry by themselves)")
    for n in h.get("notes", []):
        print("  note           : " + n)
    if h["problems"]:
        print("  NEEDS A PERSON :")
        for p in h["problems"]:
            print("    - " + p)
        print("  (The exhibition keeps running. docs/OPERATIONS-NEW.md, 'On site', says what to do.)")
        return 1
    print("  all well.")
    return 0


if WATCH:
    try:
        while True:
            look()
            print()
            time.sleep(30)
    except KeyboardInterrupt:
        pass
else:
    sys.exit(look())
