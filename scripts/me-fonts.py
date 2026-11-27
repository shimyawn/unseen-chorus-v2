#!/usr/bin/env python3
"""The Chinese face of me.html (27 Nov): Noto Serif CJK HK (Hong Kong glyph forms), cut down to the characters the page actually
shows, so a phone downloads tens of kilobytes instead of megabytes. Run again whenever the Chinese text changes:
   python3 scripts/me-fonts.py      (needs fonttools and brotli; reads the system's NotoSerifCJK-*.ttc, face 4 = HK)
A name typed in characters outside the set falls back to the phone's own Song face."""
import re, os, subprocess, sys
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); src = '/usr/share/fonts/opentype/noto'
text = ''.join(open(os.path.join(root, f), encoding='utf-8').read() for f in ['me.html', 'js/roles.js', 'js/quest.js', 'js/saju.js', 'js/pass.js', 'docs/GLOSSARY.md'])
chars = sorted(set(re.findall(r'[⺀-鿿豈-﫿　-〿＀-￯—…·]', text)) | set('「」『』，。、；：？！（）—…·％０１２３４５６７８９'))
open('/tmp/me-zh.txt', 'w', encoding='utf-8').write(''.join(chars))
# Traditional uses the Hong Kong forms (face 4), Simplified the mainland forms (face 2); both are cut to every Han character the page holds
for face, tag in [(4, 'hk'), (2, 'sc')]:
    for w, name in [('Regular', 400), ('Bold', 700)]:
        out = os.path.join(root, 'vendor', 'fonts', f'qi-{tag}-{name}.woff2')
        subprocess.check_call([sys.executable, '-m', 'fontTools.subset', os.path.join(src, f'NotoSerifCJK-{w}.ttc'), f'--font-number={face}', '--text-file=/tmp/me-zh.txt', '--flavor=woff2', f'--output-file={out}'])
        print(os.path.basename(out), os.path.getsize(out) // 1024, 'KB', len(chars), 'characters')
