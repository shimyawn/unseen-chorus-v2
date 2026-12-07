#!/usr/bin/env python3
"""氣色 — put the copy sheet's words into the code (7 Dec, Hayeon: "이 시트에서 글 수정해서 주면 바로 반영 가능한"). docs/COPY.md.

   python3 scripts/copy-apply.py <sheet.xlsx | sheet.csv | rows.json> [--dry]

Every cell that differs from what the code shows now is a rewrite:
  cam.*  (the camera screen's English words) is replaced where it stands in js/camera-*.js;
  every other key goes into js/copy.js, which the page, the roles and the blessing read first.
A template keeps its blanks: a rewrite that drops or invents a {…} is refused and reported, and nothing of it lands.
Blank cells change nothing (they never clear a line). Afterwards the code is read again and every rewrite is checked."""
import csv, json, os, re, subprocess, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
LANGS = {'ko': ['한국어', 'ko'], 'en': ['English', 'en'], 'zh': ['繁體中文', 'zh'], 'cn': ['简体中文', 'cn']}
KEYCOL = ['코드 ID', 'key']

def dump():
    out = subprocess.run(['node', os.path.join(ROOT, 'scripts', 'copy-dump.mjs')], capture_output=True, text=True, cwd=ROOT, check=True).stdout
    return {r['key']: r for r in json.loads(out)}

def col(header, names):
    for i, h in enumerate(header):
        if h and any(str(h).strip().startswith(n) for n in names): return i
    return None

def read_sheet(path):
    if path.endswith('.json'):
        rows = json.load(open(path, encoding='utf8')); return [{k: r.get(k) for k in ['key', *LANGS]} for r in rows]
    if path.endswith('.xlsx'):
        from openpyxl import load_workbook
        ws = load_workbook(path, read_only=True).worksheets[0]; data = [list(r) for r in ws.iter_rows(values_only=True)]
    else:
        data = list(csv.reader(open(path, encoding='utf-8-sig')))
    h = data[0]; ki = col(h, KEYCOL); li = {l: col(h, n) for l, n in LANGS.items()}
    if ki is None: sys.exit('no key column (코드 ID) in the sheet')
    return [{'key': r[ki], **{l: (r[i] if i is not None and i < len(r) else None) for l, i in li.items()}} for r in data[1:] if ki < len(r) and r[ki]]

BLANK = re.compile(r'\{\w(?::[^}]*)?\}')
def blanks(s): return sorted(set(BLANK.findall(s or '')))

def write_copy(copy):
    p = os.path.join(ROOT, 'js', 'copy.js'); s = open(p, encoding='utf8').read()
    body = ''.join(f'  {json.dumps(k, ensure_ascii=False)}: {json.dumps(dict(sorted(v.items())), ensure_ascii=False)},\n' for k, v in sorted(copy.items()) if v)
    s = re.sub(r'export const COPY = \{\n.*?\n?\};', 'export const COPY = {\n' + body + '};', s, count=1, flags=re.S)
    open(p, 'w', encoding='utf8').write(s)

def read_copy():
    out = subprocess.run(['node', '-e', "import('./js/copy.js').then(m => process.stdout.write(JSON.stringify(m.COPY)))"], capture_output=True, text=True, cwd=ROOT, check=True).stdout
    return json.loads(out)

def main():
    if len(sys.argv) < 2: sys.exit(__doc__)
    dry = '--dry' in sys.argv; now = dump(); copy = read_copy(); changes, refused, unknown = [], [], []
    files = {}
    ckp = os.path.join(ROOT, 'scripts', 'copy-cam-keys.json'); camkeys = json.load(open(ckp, encoding='utf8')) if os.path.exists(ckp) else {}
    for r in read_sheet(sys.argv[1]):
        key = str(r['key']).strip(); cur = now.get(key)
        if not cur: unknown.append(key); continue
        for l in LANGS:
            new = r.get(l)
            if new is None: continue
            new = str(new).strip()
            if not new or new == (cur[l] or '').strip() or (key.startswith('cam.') and new.replace("'", '’') == (cur[l] or '').strip()): continue
            if not cur[l] and key.startswith(('cam.', 'bless.')): refused.append((key, l, 'this line has English only')); continue
            if blanks(new) != blanks(cur[l]): refused.append((key, l, f'blanks {blanks(new)} ≠ {blanks(cur[l])}')); continue
            if key.startswith('cam.'):
                f = os.path.join(ROOT, 'js', cur['where'].split('· ')[-1]); s = files.get(f) or open(f, encoding='utf8').read()
                old = "'" + cur[l] + "'"
                if s.count(old) != 1: refused.append((key, l, f'found {s.count(old)} times in {os.path.basename(f)}')); continue
                files[f] = s.replace(old, "'" + new.replace("'", '’') + "'"); camkeys[new.replace("'", '’')] = key   # the line keeps its key in the sheet
            else:
                copy.setdefault(key, {})[l] = new
            changes.append((key, l, cur[l], new))
    for key, l, a, b in changes: print(f'  {key} [{l}]\n    - {a}\n    + {b}')
    for k, l, why in refused: print(f'  REFUSED {k} [{l}]: {why}')
    if unknown: print(f'  {len(unknown)} keys not in the code any more (left alone): {", ".join(unknown[:8])}{"…" if len(unknown) > 8 else ""}')
    if dry or not changes: print(f'{len(changes)} change(s){" (dry run)" if dry else ""}'); return
    write_copy(copy)
    for f, s in files.items(): open(f, 'w', encoding='utf8').write(s)
    if camkeys: json.dump(camkeys, open(ckp, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
    after = dump(); bad = [(k, l) for k, l, a, b in changes if not k.startswith('cam.') and (after[k][l] or '').strip() != b]
    if bad: sys.exit(f'did not land: {bad}')
    print(f'{len(changes)} change(s) applied.')
    if any(k.startswith('bless.') for k, *_ in changes): print('  The blessing captions changed: run scripts/bless-voice.py so the voice says the new words.')

if __name__ == '__main__': main()
