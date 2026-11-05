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
print(f"\n{passed} passed")
