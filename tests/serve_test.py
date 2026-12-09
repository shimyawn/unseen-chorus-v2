"""Run: python3 tests/serve_test.py
The exhibition's record: what it keeps, what it never keeps, and that a delete really deletes."""
import importlib.util
import io
import json
import os
import sys
import tempfile
import time

spec = importlib.util.spec_from_file_location("serve", os.path.join(os.path.dirname(__file__), "..", "scripts", "serve.py"))
serve = importlib.util.module_from_spec(spec)
sys.dont_write_bytecode = True
spec.loader.exec_module(serve)

passed = 0


def test(name, fn):
    global passed
    fn()
    passed += 1
    print("  ok  " + name)


def visitor(a, code, stem="壬", hanja="壬水", element="水", born=True, event="entered"):
    a.log(event=event, code=code, no=1, stem=stem, hanja=hanja, element=element, yin=False, born=born, name="Quiet River", persona="lively", clothes="hsl(1 2% 3%)")


print("serve.py")
root, mirror = tempfile.mkdtemp(), tempfile.mkdtemp()
day = time.strftime("%Y-%m-%d")


def counts():
    a = serve.Archive(root=root, mirror=mirror)
    visitor(a, "aaaa1111", event="shot")
    visitor(a, "aaaa1111")
    visitor(a, "bbbb2222", "甲", "甲木", "木", born=False)
    a.scan("aaaa1111")
    a.scan("aaaa1111")
    a.log(event="dance")
    a.log(event="say")
    a.log(event="name", code="aaaa1111", name="=Hayeon")
    a.wait()
    s = a.stats(day)
    assert s["visitors"] == 2, s
    assert s["entered"] == 2 and s["fromBirthday"] == 1 and s["scanned"] == 1, s
    assert s["elements"] == {"木": 1, "水": 1} and s["stems"] == {"壬水": 1, "甲木": 1}, s
    assert s["dances"] == 1 and s["messages"] == 1, s


test("visitors are counted once, by element and by stem", counts)


def nothing_private():
    text = open(os.path.join(root, day, "visitors.jsonl"), encoding="utf-8").read()
    for word in ("birth", "date", "1995", "text"):
        assert f'"{word}"' not in text, word


test("the record has no birth date and no message text", nothing_private)


def csv_rows():
    a = serve.Archive(root=root)
    out = io.StringIO()
    a.write_csv(day, out)
    v = out.getvalue()
    assert v.startswith("time,no,stem"), v
    assert "'=Hayeon" in v, "a typed name stays text in a spreadsheet"
    assert "birthday" in v and "clothes" in v


test("one spreadsheet row per visitor, safe from formulas", csv_rows)


def photos():
    a = serve.Archive(root=root, mirror=mirror)
    a.photo("aaaa1111", "壬", b"\xff\xd8first")
    a.photo("aaaa1111", "壬", b"\xff\xd8second")
    a.photo("bbbb2222", "甲", b"\xff\xd8other")
    a.wait()
    folder = os.path.join(root, day, "photos")
    names = sorted(os.listdir(folder))
    assert len(names) == 2, names
    assert sorted(os.listdir(os.path.join(mirror, day, "photos"))) == names, "the second copy matches"
    kept = [n for n in names if "aaaa1111" in n][0]
    assert open(os.path.join(folder, kept), "rb").read() == b"\xff\xd8second", "a retake replaces the first"
    a.forget("aaaa1111")
    a.wait()
    assert not [n for n in os.listdir(folder) if "aaaa1111" in n], "deleted"
    assert not [n for n in os.listdir(os.path.join(mirror, day, "photos")) if "aaaa1111" in n], "and from the second copy"
    assert [n for n in os.listdir(folder) if "bbbb2222" in n], "only that visitor's"


test("photos: a retake replaces, a delete removes both copies and no one else's", photos)


def damaged():
    with open(os.path.join(root, day, "visitors.jsonl"), "a", encoding="utf-8") as f:
        f.write('{"event": "shot", "code": "cut')
    a = serve.Archive(root=root)
    assert a.stats(day)["visitors"] == 2


test("a line cut off by a power failure doesn't lose the rest", damaged)


def folder_files():
    a = serve.Archive(root=root)
    visitor(a, "cccc3333")
    a.wait()
    a._maybe_summary(day, force=True)
    assert json.load(open(os.path.join(root, day, "summary.json"), encoding="utf-8"))["visitors"] == 3
    assert os.path.exists(os.path.join(root, day, "visitors.csv"))
    assert day in a.days()


test("the day's folder keeps a readable summary and spreadsheet", folder_files)
# ── Version NEW ──
CHART = {"year": ["己", "巳"], "month": ["辛", "未"], "day": ["甲", "申"], "term": {"i": 11, "hz": "大暑", "en": "Great heat"}, "useful": "癸",
         "balance": {"wood": 1.5, "fire": 1.3, "earth": 2.6, "metal": 2.5, "water": .5}}


def chart_privacy():
    f = serve.chart_fields({"chart": CHART, "birthday": "1989-07-23"})
    assert f == {"term": "大暑", "balance": CHART["balance"]}, f
    assert "pillars" not in f, "the three pillars point back to one date: off by default"
    f = serve.chart_fields({"chart": CHART, "keepPillars": True})
    assert f["pillars"] == "己巳 辛未 甲申", f
    assert serve.chart_fields({"chart": {"term": {"hz": "not a term"}, "balance": {"wood": "x", "evil": 3}}}) == {}, "only known terms and numbers"
    a = serve.Archive(root=root)
    fields = {"event": "entered", "code": "dddd4444", "no": 4, "stem": "甲", "hanja": "甲木", "element": "木", "yin": False, "born": True, "name": "Tree"}
    fields.update(serve.chart_fields({"chart": CHART}))
    a.log(**fields)
    a.wait()
    rows, _ = a.visitors(day)
    assert rows["dddd4444"]["term"] == "大暑" and "pillars" not in rows["dddd4444"], rows["dddd4444"]
    text = open(os.path.join(root, day, "visitors.jsonl"), encoding="utf-8").read()
    assert "1989" not in text and "己巳" not in text, "no birthday, no pillars"
    assert a.stats(day)["terms"].get("大暑") == 1
    out = io.StringIO()
    a.write_csv(day, out)
    assert "大暑" in out.getvalue() and "earth:2.6" in out.getvalue()


test("Version NEW: the record keeps the solar term and balance, never the date, pillars only when asked", chart_privacy)


def backups():
    a = serve.Archive(root=root, mirror=mirror)
    assert a.latest_backup() is None or isinstance(a.latest_backup(), dict)
    name = a.backup({"note": "first", "visitors": [{"id": "v1"}]})
    time.sleep(.01)
    name2 = a.backup({"note": "second", "visitors": [{"id": "v1"}, {"id": "v2"}]})
    a.wait()
    files = sorted(os.listdir(os.path.join(root, day, "backups")))
    assert name in files and name2 in files, files
    assert sorted(os.listdir(os.path.join(mirror, day, "backups"))) == files, "the second copy matches"
    assert a.latest_backup()["note"] == "second"


test("Version NEW: the world's backup is written to both places and the latest can be read back", backups)


def set_aside():
    r, m = tempfile.mkdtemp(), tempfile.mkdtemp()
    a = serve.Archive(root=r, mirror=m)
    visitor(a, "SETASIDE"); a.photo("SETASIDE", "壬", b"\xff\xd8jpg"); a.wait()
    name = a.set_aside(); a.wait()
    for place in (r, m):
        assert not os.path.exists(os.path.join(place, day)), "today starts empty"
        kept = os.path.join(place, "_set-aside", name)
        assert os.path.exists(os.path.join(kept, "visitors.jsonl")) and os.listdir(os.path.join(kept, "photos")), "nothing is deleted"
    visitor(a, "NEWDAY01"); a.wait()
    assert a.days() == [day] and len(open(os.path.join(r, day, "visitors.jsonl")).read().splitlines()) == 1, "a fresh day"
    a.forget("SETASIDE"); a.wait()
    assert not os.listdir(os.path.join(r, "_set-aside", name, "photos")), "a visitor's Delete reaches the set-aside copy"


def archive_photos():
    r = tempfile.mkdtemp()
    a = serve.Archive(root=r, mirror="")
    visitor(a, "BORN0001", born=True, event="shot"); visitor(a, "CLOTHES1", born=False, event="shot")
    a.photo("BORN0001", "壬", b"\xff\xd8a"); a.photo("CLOTHES1", "甲", b"\xff\xd8b"); a.wait()
    left = lambda: sorted(f.rsplit("-", 1)[-1][:-4] for f in os.listdir(os.path.join(r, day, "photos"))) if os.path.isdir(os.path.join(r, day, "photos")) else []
    real = serve.hk_today
    try:
        serve.hk_today = lambda now=None: "2026-12-12"; a.purge_photos(); assert left() == ["BORN0001", "CLOTHES1"], "during the show both stay"
        serve.hk_today = lambda now=None: "2027-02-01"; a.purge_photos(); assert left() == ["BORN0001"], "after 18 Jan only a birthday visitor's photo stays"
        serve.hk_today = lambda now=None: "2027-12-11"; a.purge_photos(); assert left() == [], "after a year, none"
    finally:
        serve.hk_today = real


test("9 Dec: a birthday visitor's photo is kept a year (QI_ARCHIVE_UNTIL), the others until 18 Jan, as the phone page says", archive_photos)


test("9 Dec: Shift+Option+R sets today's record aside (data/_set-aside/) and starts an empty day; Delete still reaches it", set_aside)


def phone_files():
    base = os.path.join(os.path.dirname(__file__), "..")
    missing = [f for f in serve.PHONE_FILES if not os.path.exists(os.path.join(base, f.lstrip("/")))]
    assert not missing, missing
    for f in ("/js/saju.js", "/js/reading.js", "/js/avatar.js"):
        assert f in serve.PHONE_FILES, f
    assert not [f for f in serve.PHONE_FILES if "data" in f or f.endswith(".py")], "phones never reach the record or the server"
    # everything name.html loads, followed through its imports, is reachable from a phone
    import re
    # 8 Dec: also me.html (the QR's page), with its scripts and the fonts its style sheets name — the venue-Wi-Fi fallback
    seen, todo = set(), ["/name.html", "/me.html"]
    while todo:
        f = todo.pop(); seen.add(f)
        text = open(os.path.join(base, f.lstrip("/")), encoding="utf-8").read()
        refs = re.findall(r"(?:from|import)\s*['\"](\.\.?/[^'\"]+)['\"]|href=\"([^\"#:]+\.css)\"|src=\"([^\"#:]+\.js)\"|url\(['\"]?([^'\")]+\.woff2)['\"]?\)", text)
        for a, b, c, d in refs:
            r = os.path.normpath(os.path.join(os.path.dirname(f), a or b or c or d)).replace(os.sep, "/")
            assert r in serve.PHONE_FILES, (f, r)
            if r not in seen and r.endswith((".js", ".html", ".css")):
                todo.append(r)


test("Version NEW: every file the phone page needs is reachable, and nothing else", phone_files)
print(f"\n{passed} passed")
