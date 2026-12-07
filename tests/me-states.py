#!/usr/bin/env python3
"""me.html (8 Dec): every state of the visitor's page on a phone-sized screen, with checks and a screenshot each.
   python3 tests/me-mock-cloud.py 8141 &  python3 tests/me-states.py 8141 /tmp/me-states      → prints ALL PASSED
Paths: a clothes visitor opening the Aurascope's QR (loading → photo on its way → photo), a birthday visitor before and after the
visit, a record without its photo yet, offline with and without a record already read, delete (and a renewed QR), an unknown or
closed record, a repeat visit another day, a friend's QR on this phone, a 320 px screen. Needs Playwright's Chromium."""
import sys, json, asyncio, os, urllib.request
from playwright.async_api import async_playwright
PORT, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
BASE = f'http://127.0.0.1:{PORT}'
fails = []
def mock(key, body):
    urllib.request.urlopen(urllib.request.Request(f'{BASE}/mock/{key}', data=json.dumps(body).encode(), headers={'Content-Type': 'application/json'}, method='POST')).read()
def bad(msg): fails.append(msg); print('FAIL', msg, flush=True)
def rec(stem='壬', name='Hana', at='2026-12-10T14:03:00+08:00', **kw):
    r = {'v': 1, 'at': at, 'stem': stem, 'name': name, 'byClothes': False, 'entered': True, 'until': '2027-01-18'}; r.update(kw); return r
NOW = lambda: __import__('datetime').datetime.now(__import__('datetime').timezone.utc).isoformat()

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        errs = []
        async def phone(w=390, h=844):
            c = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='en-US')
            await c.add_init_script("window.__fast = true;"); p = await c.new_page()
            p.on('pageerror', lambda e: errs.append(str(e)))
            return c, p
        st = lambda p: p.evaluate('window.__me.state()')
        vis = lambda p, sel: p.evaluate(f"(() => {{ const e = document.querySelector('{sel}'); return !!e && !e.closest('[hidden]') && e.getClientRects().length > 0; }})()")
        txt = lambda p, sel: p.evaluate(f"document.querySelector('{sel}').textContent")
        async def shot(p, name, full=False):
            await p.screenshot(path=f'{OUT}/{name}.png', full_page=full)
            w = await p.evaluate('[document.documentElement.scrollWidth, innerWidth]')
            if w[0] > w[1] + 1: bad(f'{name}: sideways scroll {w}')
            small = await p.evaluate("""[...document.querySelectorAll('button')].filter(b => !b.closest('[hidden]') && b.getClientRects().length && b.getBoundingClientRect().height < 43.5).map(b => b.id || b.textContent.slice(0, 20))""")
            if small: bad(f'{name}: tap targets under 44 px {small}')

        # 1. a clothes visitor scans the QR on the Aurascope's screen: the page opens on My visit, never on a QR to keep
        c, p = await phone(); k = 'ClothesHeldKEY12345678'
        async def slow(route): await asyncio.sleep(2.5); await route.continue_()
        await p.route('**/cloud/r/**', slow)
        await p.goto(BASE + f'/me.html#QI0-2-Mina~{k}'); await p.wait_for_timeout(600)
        s = await st(p)
        if s['screen'] != 's6': bad(f'clothes link opens on {s["screen"]}, not My visit')
        if s['recState'] != 'loading' or 'Looking' not in await txt(p, '#vmsg'): bad(f'clothes link: no loading state ({s["recState"]})')
        if await vis(p, '#tabs button[data-go="s5"]'): bad('clothes link: a My QR tab')
        if '#' in p.url: bad('clothes link: the key stays in the address')
        await shot(p, '01_clothes_loading')
        await p.wait_for_timeout(3000); await p.unroute('**/cloud/r/**')
        s = await st(p)
        if s['recState'] != 'none' or 'on its way' not in await txt(p, '#vmsg') or not await vis(p, '#vnote'): bad(f'clothes, nothing yet: {s["recState"]} / {await txt(p, "#vmsg")}')
        if await vis(p, '#vtoQR'): bad('clothes, nothing yet: a Show my QR button')
        await shot(p, '02_clothes_on_its_way')
        mock(k, {'record': rec('丙', 'Mina', byClothes=True, at=NOW()), 'photo': False})
        await p.evaluate("dispatchEvent(new Event('online'))"); await p.wait_for_timeout(800)
        if not await vis(p, 'figure.photo.pending'): bad('record without photo: no "on its way" frame')
        await shot(p, '03_clothes_record_no_photo', True)
        mock(k, {'record': rec('丙', 'Mina', byClothes=True, at=NOW()), 'photo': True})
        await p.evaluate("dispatchEvent(new Event('online'))"); await p.wait_for_timeout(1200)
        if not await p.evaluate("!!document.querySelector('#visits figure.photo img[src]')"): bad('clothes: the photo did not appear')
        if not await vis(p, '#vtoAura'): bad('clothes: no way to the aura')
        await shot(p, '04_clothes_photo', True)
        await p.click('#vtoAura'); await p.wait_for_timeout(500)
        if await vis(p, '#passBlk'): bad('clothes: the aura page shows a QR to keep')
        await shot(p, '05_clothes_aura')
        # offline after a record was read: the photo stays, with a quiet line
        await c.set_offline(True); await p.click('#tabs button[data-go="s6"]'); await p.evaluate("dispatchEvent(new Event('online'))"); await p.wait_for_timeout(800)
        s = await st(p)
        if s['recState'] != 'offline' or not await p.evaluate("!!document.querySelector('#visits figure.photo')") or 'Offline' not in await txt(p, '#vstatus'): bad(f'offline with a record: {s["recState"]}')
        await shot(p, '06_offline_keeps_photo'); await c.set_offline(False)
        # delete a clothes record: gone, nothing more is asked for
        await p.click('#vdel'); await p.click('#vyes'); await p.wait_for_timeout(600)
        s = await st(p)
        if not s['deleted'] or s['me']['key'] != k: bad('clothes delete: not deleted, or the key changed')
        await shot(p, '07_clothes_deleted'); await c.close()

        # 2. a birthday visitor: before, the QR; the QR tile opens the big QR; My visit before the visit leads back to the QR
        c, p = await phone(); await p.goto(BASE + '/me.html'); await p.wait_for_timeout(1500); await shot(p, '10_hero')
        await p.click('#start'); await p.wait_for_timeout(300); await shot(p, '11_consent')
        await p.click('#agree'); await p.fill('#y', '1995'); await p.select_option('#m', '3'); await p.select_option('#d', '12'); await p.fill('#nm', 'Hana')
        await shot(p, '12_birthday'); await p.click('#read'); await p.wait_for_timeout(1500)
        await shot(p, '13_result')
        await p.click('#qrTile'); await p.wait_for_timeout(400)
        if (await st(p))['screen'] != 's5': bad('the small QR does not open the big one')
        await shot(p, '14_show_qr')
        await p.click('#tabs button[data-go="s6"]'); await p.wait_for_timeout(600)
        if not await vis(p, '#vtoQR'): bad('My visit before the visit: no way back to the QR')
        if (await txt(p, '#vdate')).strip(): bad('My visit before the visit: a date where there is none')
        await shot(p, '15_visit_before')
        key = (await st(p))['me']['key']
        mock(key, {'record': rec(**{'with': [{'name': 'Jun', 'stem': '甲', 'relation': 'fed'}]}), 'photo': True})
        await p.click('#vtoQR'); await p.evaluate("dispatchEvent(new Event('online'))"); await p.wait_for_timeout(1500)
        if (await st(p))['screen'] != 's6': bad('the photo arriving while the QR is up does not open My visit')
        await shot(p, '16_visit_after', True)
        # the next day: the page opens on the QR again (yesterday's photo was already seen here)
        await p.reload(); await p.wait_for_timeout(1800)
        if (await st(p))['screen'] != 's5': bad(f'repeat visit: opens on {(await st(p))["screen"]}, not the QR')
        mock(key, {'record': {**rec(), 'v': 2, 'visits': [rec(photo=True, vid='1'), rec(at=NOW(), photo=True, vid='2')]}, 'photo': True})
        await p.evaluate("dispatchEvent(new Event('online'))"); await p.wait_for_timeout(1500)
        if (await st(p))['screen'] != 's6': bad('repeat visit: the new photo does not open My visit')
        await shot(p, '17_two_visits', True)
        # delete: the QR on this phone is renewed so a later visit still reaches this page
        await p.click('#vdel'); await shot(p, '18_delete_confirm'); await p.click('#vyes'); await p.wait_for_timeout(600)
        s = await st(p)
        if not s['deleted'] or s['me']['key'] == key or not await vis(p, '#vnote'): bad('birthday delete: no renewed key or note')
        await shot(p, '19_deleted')
        await p.reload(); await p.wait_for_timeout(1500); await p.click('#tabs button[data-go="s6"]'); await p.wait_for_timeout(400)
        if not (await st(p))['deleted']: bad('delete: not remembered after a reload')
        mock((await st(p))['me']['key'], {'record': rec(at=NOW()), 'photo': True}); await p.evaluate("dispatchEvent(new Event('online'))"); await p.wait_for_timeout(1500)
        if (await st(p))['deleted']: bad('a new visit after a delete is not shown')
        await shot(p, '20_new_after_delete')
        # a friend's clothes QR opened on this phone: their photo, and the choice to keep mine
        await p.goto('about:blank'); fk = 'FriendClothesKEY123456'; mock(fk, {'record': rec('辛', 'Lee', byClothes=True, at=NOW()), 'photo': True})
        await p.goto(BASE + f'/me.html#QI0-7-Lee~{fk}'); await p.wait_for_timeout(1800)
        s = await st(p)
        if s['screen'] != 's6' or s['view']['key'] != fk or not await vis(p, '#other'): bad(f'friend link: {s["screen"]}')
        await shot(p, '21_friend_link')
        await p.click('#backMine'); await p.wait_for_timeout(600)
        if (await st(p))['view']['key'] == fk: bad('back to mine failed')
        await c.close()

        # 3. unknown, closed, offline from the start, error
        for name, body, want in [('30_unknown', {'record': None}, 'none'), ('31_closed', {'record': None, 'status': 410}, 'gone'), ('32_error', {'record': None, 'status': 500}, 'err')]:
            c, p = await phone(); kk = ('UnknownKEY' + name).ljust(22, 'x')[:22]; mock(kk, body)
            await p.goto(BASE + f'/me.html#QI1-7773043-310320200512-Jun~{kk}'); await p.wait_for_timeout(1500)
            await p.click('#tabs button[data-go="s6"]'); await p.wait_for_timeout(300)
            if (await st(p))['recState'] != want: bad(f'{name}: state {(await st(p))["recState"]}')
            await shot(p, name); await c.close()
        c, p = await phone(); await c.set_offline(True)
        try:
            await p.goto(BASE + '/me.html')
        except Exception:
            pass
        await c.set_offline(False); await p.goto(BASE + '/me.html#QI0-4-Kim~OfflineFromStartKEY123'); await p.wait_for_timeout(1500); await c.set_offline(True)
        await p.evaluate("dispatchEvent(new Event('online'))"); await p.wait_for_timeout(1500)
        if (await st(p))['recState'] != 'offline': bad(f'offline from the start: {(await st(p))["recState"]}')
        await shot(p, '33_offline'); await c.set_offline(False); await c.close()

        # 4. small screens
        for w, h in [(320, 568), (360, 740)]:
            c, p = await phone(w, h); kk = 'SmallScreenKEY' + str(w).ljust(8, 'x'); mock(kk, {'record': rec(at=NOW()), 'photo': True})
            await p.goto(BASE + '/me.html'); await p.wait_for_timeout(1200); await shot(p, f'40_{w}_hero')
            await p.goto(BASE + f'/me.html#QI1-7773043-310320200512-Jun~{kk}'); await p.wait_for_timeout(1800); await shot(p, f'41_{w}_visit', True)
            await p.click('#tabs button[data-go="s5"]'); await p.wait_for_timeout(400); await shot(p, f'42_{w}_qr')
            await c.close()
        await b.close()
        for e in errs: bad('page error: ' + e[:200])
    print('FAILS', len(fails)) if fails else print('ALL PASSED')
    sys.exit(1 if fails else 0)
asyncio.run(main())
