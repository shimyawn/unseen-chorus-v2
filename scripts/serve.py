#!/usr/bin/env python3
"""Local server for the piece: like `python3 -m http.server`, but the browser never keeps an old copy,
so an update always shows after a reload. Usage: python3 scripts/serve.py [port] [bind address]"""
import functools
import http.server
import os
import sys


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args):
        pass


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
bind = sys.argv[2] if len(sys.argv) > 2 else "127.0.0.1"
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
handler = functools.partial(NoCache, directory=root)
print(f"Unseen Chorus: http://localhost:{port}/world.html  ·  http://localhost:{port}/aura.html")
http.server.ThreadingHTTPServer((bind, port), handler).serve_forever()
