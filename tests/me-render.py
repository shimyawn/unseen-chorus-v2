#!/usr/bin/env python3
"""me.html (2 Dec): render every state in four languages and check what can be checked by machine.
   python3 tests/me-mock-cloud.py 8095 &  python3 tests/me-render.py 8095 /tmp/me-renders
Checks: the QR is fully inside the first screen of the result (390×844), it decodes to page#pass~key, no sideways scroll,
the key never appears as text, an old 'qi-pass' gets a key, every data-t label has text in every language."""
import sys, json, asyncio, os, re, urllib.request
from playwright.async_api import async_playwright
PORT, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
BASE = f'http://127.0.0.1:{PORT}'; JSQR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'vendor', 'jsqr.js')
PAGE = 'https://shimyawn.github.io/unseen-chorus-v2/me.html'
fails, notes = [], []
def mock(key, body):
    req = urllib.request.Request(f'{BASE}/mock/{key}', data=json.dumps(body).encode(), headers={'Content-Type': 'application/json'}, method='POST'); urllib.request.urlopen(req).read()
def bad(msg): fails.append(msg); print('FAIL', msg, flush=True)
REC = lambda: {'v': 1, 'at': '2026-12-10T14:03:00+08:00', 'stem': '壬', 'name': 'Hana', 'byClothes': False, 'with': [{'name': 'Jun', 'stem': '甲', 'relation': 'fed'}], 'entered': True, 'until': '2027-01-18'}

async def checks(p, tag, qr='#qr'):
    st = await p.evaluate('window.__me.state()'); key = (st.get('view') or {}).get('key')
    ow = await p.evaluate('[document.documentElement.scrollWidth, innerWidth]')
    if ow[0] > ow[1] + 1: bad(f'{tag}: sideways scroll {ow}')
    if key:
        txt = await p.evaluate('document.body.innerText')
        if key in txt: bad(f'{tag}: key visible as text')
    if qr:
        await p.add_script_tag(path=JSQR)
        r = await p.evaluate(f"""(() => {{ const c = document.querySelector('{qr}'); if (!c || !c.width) return null; const b = c.getBoundingClientRect();
            const d = c.getContext('2d').getImageData(0, 0, c.width, c.height); const q = jsQR(d.data, c.width, c.height); return {{ text: q && q.data, top: b.top, bottom: b.bottom, h: innerHeight, css: b.width }}; }})()""")
        if not r or not r['text']: bad(f'{tag}: QR does not decode')
        else:
            exp = PAGE + '#' + st['view']['pass'] + '~' + key
            if r['text'] != exp: bad(f'{tag}: QR text {r["text"][:60]} != expected')
            notes.append(f'{tag}: QR {round(r["css"])}px, bottom {round(r["bottom"])} / {r["h"]}')
            return r
    return None

async def run_lang(b, lang, vw, vh, suffix=''):
    ctx = await b.new_context(viewport={'width': vw, 'height': vh}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='en-US')
    await ctx.add_init_script(f"try{{ localStorage.setItem('qi-lang', '{lang}') }}catch(e){{}}; window.__fast = true;")
    p = await ctx.new_page(); errs = []
    p.on('pageerror', lambda e: errs.append(str(e))); p.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errs.append(m.text))
    p.on('response', lambda r: r.status >= 400 and '/cloud/' not in r.url and errs.append(f'{r.status} {r.url}'))
    n = lambda s: f'{OUT}/{lang}{suffix}_{s}.png'
    await p.goto(BASE + '/me.html'); await p.wait_for_timeout(2600); await p.screenshot(path=n('0_hero'))
    if not suffix:
        empty = await p.evaluate("[...document.querySelectorAll('[data-t]')].filter(e => !e.textContent.trim()).map(e => e.dataset.t)")
        if empty: bad(f'{lang}: empty labels {empty}')
    await p.click('#start'); await p.wait_for_timeout(500); await p.screenshot(path=n('1_consent'))
    if not suffix:
        await p.click('#s1 details summary'); await p.wait_for_timeout(200); await p.screenshot(path=n('1b_consent_more'), full_page=True)
    await p.click('#agree'); await p.wait_for_timeout(400)
    await p.fill('#y', '1995'); await p.select_option('#m', '3'); await p.select_option('#d', '12'); await p.fill('#nm', {'en': 'Hana', 'ko': '하나', 'zh': '小花', 'cn': '小花'}[lang])
    await p.screenshot(path=n('2_birthday'))
    await p.click('#read'); await p.wait_for_timeout(1500)
    await p.screenshot(path=n('4_result_first'))
    r = await checks(p, f'{lang}{suffix} result', '#qr')
    if r and r['bottom'] > r['h']: bad(f'{lang}{suffix}: QR not fully on the first screen (bottom {r["bottom"]} > {r["h"]})')
    if not suffix: await p.screenshot(path=n('4b_result_full'), full_page=True)
    st = await p.evaluate('window.__me.state()'); key = st['me']['key']
    await p.click('#tabs button[data-go="s6"]'); await p.wait_for_timeout(1200); await p.screenshot(path=n('6a_visit_none'))
    # reopen: the QR first
    await p.reload(); await p.wait_for_timeout(1800); await p.screenshot(path=n('5_show'))
    st = await p.evaluate('window.__me.state()')
    if st['screen'] != 's5': bad(f'{lang}{suffix}: reopening lands on {st["screen"]}, not the QR')
    await checks(p, f'{lang}{suffix} show', '#bigqr')
    if suffix: await ctx.close(); return errs
    # after the visit
    mock(key, {'record': REC(), 'photo': True}); await p.reload(); await p.wait_for_timeout(2500)
    st = await p.evaluate('window.__me.state()')
    if st['screen'] != 's6': bad(f'{lang}: with a record, landing is {st["screen"]}, not the visit')
    await p.screenshot(path=n('6b_visit'), full_page=True); await checks(p, f'{lang} visit', None)
    await p.click('#vdel'); await p.wait_for_timeout(200); await p.screenshot(path=n('6c_delete_confirm'), full_page=True)
    await p.click('#vyes'); await p.wait_for_timeout(800); await p.screenshot(path=n('6d_deleted'))
    st = await p.evaluate('window.__me.state()')
    if not st['deleted']: bad(f'{lang}: delete did not finish')
    # gone and offline
    mock(key, {'record': None, 'status': 410}); await p.reload(); await p.wait_for_timeout(1500); await p.click('#tabs button[data-go="s6"]'); await p.wait_for_timeout(300); await p.screenshot(path=n('6e_gone'))
    mock(key, {'record': REC(), 'photo': True}); await p.reload(); await p.wait_for_timeout(600); await ctx.set_offline(True)
    await p.evaluate("window.dispatchEvent(new Event('online'))"); await p.wait_for_timeout(800); await p.click('#tabs button[data-go="s6"]'); await p.wait_for_timeout(300)
    await p.screenshot(path=n('6f_offline')); await ctx.set_offline(False)
    await ctx.close(); return errs

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        allerrs = []
        for lang in ['en', 'zh', 'cn', 'ko']: allerrs += await run_lang(b, lang, 390, 844)
        for lang in ['en', 'ko', 'zh']: allerrs += await run_lang(b, lang, 360, 740, '_360')
        # a clothes reading opened from the Aurascope's QR, then "add your birthday" keeps the key
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True)
        await ctx.add_init_script("window.__fast = true;")
        p = await ctx.new_page(); p.on('pageerror', lambda e: allerrs.append(str(e)))
        key = 'Q0clothesKEYabcdefghij'; rec = REC(); rec.update(stem='丙', name='Mina', byClothes=True, **{'with': []})
        mock(key, {'record': rec, 'photo': True})
        await p.goto(BASE + f'/me.html#QI0-2-Mina~{key}'); await p.wait_for_timeout(2500)
        if '#' in p.url: bad('link: the address still carries the key')
        await p.screenshot(path=f'{OUT}/q0_visit.png', full_page=True)
        await p.click('#tabs button[data-go="s4"]'); await p.wait_for_timeout(800); await p.screenshot(path=f'{OUT}/q0_aura_first.png')
        await p.screenshot(path=f'{OUT}/q0_aura_full.png', full_page=True)
        await p.click('#addBirth'); await p.wait_for_timeout(300); await p.screenshot(path=f'{OUT}/q0_add_birthday.png')
        await p.fill('#y', '1990'); await p.select_option('#m', '7'); await p.select_option('#d', '1'); await p.click('#read'); await p.wait_for_timeout(1200)
        st = await p.evaluate('window.__me.state()')
        if st['me']['key'] != key: bad('add birthday: the key changed')
        if not st['me']['pass'].startswith('QI1-') or not st['me']['pass'].endswith('-Mina'): bad(f'add birthday: pass {st["me"]["pass"]}')
        await p.screenshot(path=f'{OUT}/q0_after_birthday.png')
        # someone else's QR opened on this phone: not saved over mine unless asked
        other = 'OtherPersonKEY12345678'
        await p.goto('about:blank'); await p.goto(BASE + f'/me.html#QI1-7773043-310320200512-Jun~{other}'); await p.wait_for_timeout(2000)
        st = await p.evaluate('window.__me.state()')
        if st['me']['key'] != key or st['view']['key'] != other: bad('other link: saved pass replaced or not shown')
        await p.screenshot(path=f'{OUT}/other_link.png')
        await ctx.close()
        # a pass made before 2 Dec
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}); p = await ctx.new_page()
        await ctx.add_init_script("if (!sessionStorage.getItem('x')) { localStorage.setItem('qi-pass', 'QI1-7773043-310320200512-Jun'); sessionStorage.setItem('x', 1); }")
        await p.goto(BASE + '/me.html'); await p.wait_for_timeout(1500)
        m = await p.evaluate("JSON.parse(localStorage.getItem('qi-me'))"); old = await p.evaluate("localStorage.getItem('qi-pass')")
        if not m or len(m.get('key', '')) != 22 or old: bad(f'migration: {m} / old {old}')
        await ctx.close()
        # security review (2 Dec): on a public host with no Worker address in the code, the page asks for no record at all
        b2 = await pw.chromium.launch(args=['--host-resolver-rules=MAP qi.example 127.0.0.1'])
        ctx = await b2.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2); p = await ctx.new_page(); asked = []
        p.on('request', lambda r: '/cloud/' in r.url and asked.append(r.url))
        real = re.search(r"cloud: '([^']*)'", open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'js', 'qi-config.js')).read()).group(1)
        to_real = []; p.on('request', lambda r: real and r.url.startswith(real) and to_real.append(r.url))
        await ctx.add_init_script("localStorage.setItem('qi-me', JSON.stringify({ pass: 'QI1-7773043-310320200512-Jun', key: 'PublicHostKEY123456789', made: 1 }))")
        await p.goto(f'http://qi.example:{PORT}/me.html?cloud=http://127.0.0.1:{PORT}/cloud'); await p.wait_for_timeout(2000)
        await p.click('#tabs button[data-go="s6"]'); await p.wait_for_timeout(400); await p.screenshot(path=f'{OUT}/public_nocloud.png')
        st = await p.evaluate('window.__me.state()')
        if asked: bad(f'public host: record requested {asked[:1]}')
        # 7 Dec: with the Worker address in the code, a public page asks that address only (never a ?cloud= link)
        if not real and st['recState'] != 'nocloud': bad(f'public host: state {st["recState"]}')
        if real and not to_real: bad('public host: the configured record service was not asked')
        await ctx.close(); await b2.close()
        # a clothes link shows the kept note; a deletion made here is remembered after a reload
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2); p = await ctx.new_page()
        key = 'ClothesKeptKEY12345678'; rec = REC(); rec.update(stem='丙', name='Anonymous 1', byClothes=True, **{'with': []}); rec.pop('pass', None)
        mock(key, {'record': rec, 'photo': True})
        await p.goto(BASE + f'/me.html#QI0-2-Anonymous%201~{key}'); await p.wait_for_timeout(2500)
        if not await p.evaluate("!document.getElementById('vkept').hidden"): bad('clothes link: kept note not shown')
        await p.screenshot(path=f'{OUT}/q0_kept_note.png', full_page=True)
        await p.click('#vdel'); await p.click('#vyes'); await p.wait_for_timeout(600); await p.reload(); await p.wait_for_timeout(1500)
        await p.click('#tabs button[data-go="s6"]'); await p.wait_for_timeout(300); st = await p.evaluate('window.__me.state()')
        if not st['deleted']: bad('delete: not remembered after reload')
        await p.screenshot(path=f'{OUT}/q0_deleted_reload.png'); await ctx.close()
        await b.close()
        for e in allerrs: bad('page error: ' + e[:200])
    print('\n'.join(notes)); print('FAILS', len(fails)); [print(' ', f) for f in fails]
asyncio.run(main())
