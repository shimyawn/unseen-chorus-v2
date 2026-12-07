"""氣色 — Aurascope smoke test in a real browser (QA 8 Dec: a TypeError thrown every frame went unnoticed by the unit tests).
Runs aura.html with a simulated visitor: a QR pass visit, and a no-birthday long hold. Fails on any page error or console error.
  python3 tests/aura-smoke.py [port]      (starts scripts/serve.py on a free port when none is given)"""
import asyncio, os, socket, subprocess, sys, time
from playwright.async_api import async_playwright

def free_port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p

async def visit(br, base, path, script, secs):
    page = await br.new_page(viewport={'width': 720, 'height': 1280}); errs = []
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' else None)
    await page.goto(base + path); await page.wait_for_function('window.__aura', timeout=30000); await page.mouse.move(360, 640)
    await page.wait_for_timeout(1500)
    if script: await page.evaluate(script)
    states = []
    for _ in range(secs):
        await page.wait_for_timeout(1000); st = await page.evaluate('window.__aura.flow.state')
        if not states or states[-1] != st: states.append(st)
    await page.close(); return errs, states

async def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else None; srv = None
    if not port:
        port = free_port(); srv = subprocess.Popen([sys.executable, 'scripts/serve.py', str(port)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.5)
    base = f'http://127.0.0.1:{port}/'; ok = True
    try:
        async with async_playwright() as pw:
            br = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            runs = [('QR pass visit', 'aura.html?sim=1', "__pass('http://x/me.html#QI1-1b53822-380516002006-Mina~AAAAAAAAAAAAAAAAAAAAAA')", 30),
                    ('no-birthday hold', 'aura.html?sim=1&hold=4', None, 30)]
            for name, path, script, secs in runs:
                errs, states = await visit(br, base, path, script, secs)
                moved = len(states) > 2
                print(('PASS' if not errs and moved else 'FAIL'), name, '·', ' → '.join(states))
                for e in errs[:5]: print('   ', e[:200])
                ok = ok and not errs and moved
            await br.close()
    finally:
        if srv: srv.terminate()
    print('ALL PASSED' if ok else 'FAILED'); sys.exit(0 if ok else 1)

asyncio.run(main())
