# Virtual walk-through of the whole visit (2 Dec): phone page makes two passes -> Aurascope solo, pair, late second pass,
# no pass, foreign QR -> world. Usage: python3 scripts/serve.py 8091 & python3 scripts/flow-sim.py 8091 /tmp/ft
import sys, json, time, asyncio
from playwright.async_api import async_playwright

PORT, OUT = sys.argv[1], sys.argv[2]
BASE = f'http://localhost:{PORT}'
log = []

def note(*a):
    s = ' '.join(str(x) for x in a); print(s, flush=True); log.append(s)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'])
        errs = []

        # 1. phone
        phone = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        me = await phone.new_page()
        me.on('console', lambda m: m.type == 'error' and errs.append('me: ' + m.text))
        me.on('pageerror', lambda e: errs.append('me pageerror: ' + str(e)))
        t0 = time.time()
        await me.goto(BASE + '/me.html'); await me.wait_for_timeout(2500)
        await me.screenshot(path=f'{OUT}/p1_hero.png')
        await me.click('#start'); await me.wait_for_timeout(700); await me.screenshot(path=f'{OUT}/p2_consent.png', full_page=True)
        await me.click('#agree'); await me.wait_for_timeout(700)
        await me.fill('#y', '1995'); await me.select_option('#m', '3'); await me.select_option('#d', '12'); await me.fill('#nm', 'Hana')
        await me.screenshot(path=f'{OUT}/p3_birthday.png')
        await me.click('#read'); await me.wait_for_timeout(1200); await me.screenshot(path=f'{OUT}/p4_reading.png')
        await me.wait_for_timeout(9000)
        await me.screenshot(path=f'{OUT}/p5_result_top.png')
        await me.screenshot(path=f'{OUT}/p5_result_full.png', full_page=True)
        h = await me.evaluate('document.documentElement.scrollHeight')
        note('phone: seconds from first screen to result', round(time.time() - t0, 1), '| result page height px', h)
        stored = await me.evaluate("localStorage.getItem('qi-pass')")
        note('phone stored qi-pass:', (stored or '')[:160])
        try: passA = json.loads(stored)['text']
        except Exception: passA = stored
        # second visitor
        await me.click('#again'); await me.wait_for_timeout(600)
        await me.fill('#y', '1991'); await me.select_option('#m', '4'); await me.select_option('#d', '4'); await me.fill('#nm', 'Jun')
        await me.click('#read'); await me.wait_for_timeout(10000)
        stored = await me.evaluate("localStorage.getItem('qi-pass')")
        try: passB = json.loads(stored)['text']
        except Exception: passB = stored
        note('passA', passA, '| passB', passB)

        # 2. exhibition PC: world + aura in one context (BroadcastChannel)
        pc = await b.new_context(viewport={'width': 720, 'height': 1280})
        world = await pc.new_page(); await world.set_viewport_size({'width': 1280, 'height': 720})
        world.on('pageerror', lambda e: errs.append('world pageerror: ' + str(e)))
        world.on('console', lambda m: m.type == 'error' and errs.append('world: ' + m.text))
        await world.goto(BASE + '/world.html'); await world.wait_for_timeout(3000)
        await world.screenshot(path=f'{OUT}/w0_empty.png')
        aura = await pc.new_page()
        aura.on('pageerror', lambda e: errs.append('aura pageerror: ' + str(e)))
        aura.on('console', lambda m: m.type == 'error' and errs.append('aura: ' + m.text))
        await aura.goto(BASE + '/aura.html?sim=1'); await aura.wait_for_timeout(4000)
        await aura.screenshot(path=f'{OUT}/a0_idle.png')
        st = lambda: aura.evaluate('({s: __aura.flow.state, t: +(__aura.flow.t||0).toFixed(1), n: (__aura.flow.session||[]).length, ms: +(__aura.workMs()||0).toFixed(1), fps: Math.round(__aura.fps()||0), sent: __aura.sent()})')
        note('aura idle', await st())

        # one visitor
        ok = await aura.evaluate(f'__pass({json.dumps(passA)}, 0.5)')
        note('pass seated:', bool(ok))
        seen, k = [], 0
        for i in range(60):
            s = await st()
            if not seen or seen[-1] != s['s']:
                seen.append(s['s']); k += 1
                await aura.screenshot(path=f'{OUT}/a{k:02d}_{s["s"]}.png'); note(f'{i*0.75:5.1f}s', s)
            if s['s'] in ('idle', 'loop') and i > 4: break
            await aura.wait_for_timeout(750)
        note('solo states:', ' > '.join(seen))
        await aura.wait_for_timeout(1500)
        await world.screenshot(path=f'{OUT}/w1_after_solo.png')
        await world.wait_for_timeout(3500); await world.screenshot(path=f'{OUT}/w2_entrance.png')
        await world.wait_for_timeout(6000); await world.screenshot(path=f'{OUT}/w3_settled.png')

        # pair
        await aura.goto(BASE + '/aura.html?sim=2'); await aura.wait_for_timeout(4000)
        await aura.evaluate(f'__pass({json.dumps(passA)}, 0.3)')
        await aura.wait_for_timeout(2500); await aura.screenshot(path=f'{OUT}/b1_first_pass.png')
        note('pair after first pass', await st())
        await aura.evaluate(f'__pass({json.dumps(passB)}, 0.7)')
        seen = []
        for i in range(70):
            s = await st()
            if not seen or seen[-1] != s['s']:
                seen.append(s['s']); await aura.screenshot(path=f'{OUT}/b{len(seen)+1:02d}_{s["s"]}.png'); note(f'pair {i*0.75:5.1f}s', s)
            if s['s'] in ('idle', 'loop') and i > 4: break
            await aura.wait_for_timeout(750)
        note('pair states:', ' > '.join(seen))
        await world.wait_for_timeout(4000); await world.screenshot(path=f'{OUT}/w4_after_pair.png')

        # second pass too late (after 6 s window)
        await aura.goto(BASE + '/aura.html?sim=2'); await aura.wait_for_timeout(4000)
        await aura.evaluate(f'__pass({json.dumps(passA)}, 0.3)'); await aura.wait_for_timeout(8000)
        late = await aura.evaluate(f'__pass({json.dumps(passB)}, 0.7)')
        note('second pass after 8 s accepted?', bool(late), await st())

        # no pass: stand still
        await aura.goto(BASE + '/aura.html?sim=1'); await aura.wait_for_timeout(1000)
        seen = []
        for i in range(50):
            s = await st()
            if not seen or seen[-1] != s['s']:
                seen.append(s['s']); await aura.screenshot(path=f'{OUT}/c{len(seen):02d}_{s["s"]}.png'); note(f'nopass {i*0.75:5.1f}s', s)
            await aura.wait_for_timeout(750)
        note('no-pass states in 37 s:', ' > '.join(seen))

        # broken / foreign QR
        r = await aura.evaluate('__pass("https://example.com/menu", 0.5)')
        note('foreign QR accepted?', bool(r))
        note('ERRORS', len(errs)); [note('  ', e[:200]) for e in errs[:20]]
        await b.close()
    open(f'{OUT}/log.txt', 'w').write('\n'.join(log))

asyncio.run(main())
