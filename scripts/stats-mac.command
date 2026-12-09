#!/bin/bash
# 氣色 — visitor numbers so far (Hayeon, 9 Dec 20:03: "몇 명이 체험했고 사진까지 찍었는지 통계"). Double-click on the exhibition Mac.
# Reads data/<day>/visitors.jsonl (and data/_set-aside/, what Shift+Option+R moved aside) — nothing is changed.
cd "$(dirname "$0")/.." || exit 1
python3 - "${UC_DATA:-data}" <<'PY'
import json, os, sys, glob
root = sys.argv[1]
def read(path):
    rows = {}
    for line in open(path, encoding="utf-8"):
        try: e = json.loads(line)
        except ValueError: continue
        c = e.get("code")
        if not c: continue
        r = rows.setdefault(c, {"stem": None, "born": False, "scan": False, "entered": False, "photo": False})
        k = e.get("event")
        if k in ("shot", "entered"):
            r["stem"] = r["stem"] or e.get("stem"); r["born"] = r["born"] or bool(e.get("born"))
        if k == "shot": r["photo"] = True
        if k == "entered": r["entered"] = True
        if k == "scan": r["scan"] = True
    return [r for r in rows.values() if r["stem"]]
sets = sorted(glob.glob(os.path.join(root, "[0-9]*", "visitors.jsonl"))) + sorted(glob.glob(os.path.join(root, "_set-aside", "*", "visitors.jsonl")))
if not sets: print("No visitor record yet in", os.path.abspath(root)); sys.exit()
tot = {"v": 0, "b": 0, "p": 0, "s": 0, "e": 0}
print(f"{'':24} {'visits':>7} {'birthday':>9} {'clothes':>8} {'photo':>6} {'phone':>6} {'world':>6}")
for path in sets:
    rs = read(path); name = os.path.relpath(os.path.dirname(path), root)
    v, b, p, s, e = len(rs), sum(r["born"] for r in rs), sum(r["photo"] for r in rs), sum(r["scan"] for r in rs), sum(r["entered"] for r in rs)
    for k, x in zip("vbpse", (v, b, p, s, e)): tot[k] += x
    print(f"{name:24} {v:7} {b:9} {v-b:8} {p:6} {s:6} {e:6}")
print(f"{'TOTAL':24} {tot['v']:7} {tot['b']:9} {tot['v']-tot['b']:8} {tot['p']:6} {tot['s']:6} {tot['e']:6}")
print("\nvisits = people read by the Aurascope · photo = photo taken · phone = opened their page by QR · world = Auravatar walked into the world")
print("(_set-aside/… = what Shift+Option+R moved aside, e.g. test runs)")
PY
echo; read -n 1 -s -r -p "Press any key to close"
