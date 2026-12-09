"""氣色 — run the Aurascope on a real photo of a person, as if it were the webcam (Hayeon, 8 Dec 09:02: self-tests use her test photo).
The photo stays outside the repo (a person's picture is never committed): pass its path.
  python3 tests/aura-camera.py PHOTO.png [OUT_PREFIX] [frames] [ms]
Needs ffmpeg + Playwright (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers). Starts scripts/serve.py on a free port; MediaPipe loads from vendor/.
Env: VIEW=1080x1920 for a larger page, QS="&stem=壬" for extra query. Prints the flow state per frame and saves OUT_PREFIX<i>.png; fails on any page error."""
import asyncio, os, socket, subprocess, sys, tempfile, time
from playwright.async_api import async_playwright
photo = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else '/tmp/auracam'; N = int(sys.argv[3]) if len(sys.argv) > 3 else 26; STEP = int(sys.argv[4]) if len(sys.argv) > 4 else 4500
y4m = os.path.join(tempfile.mkdtemp(), 'cam.y4m')
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-loop', '1', '-i', photo, '-vf', 'scale=720:1280,format=yuv420p', '-t', '2', '-r', '10', y4m], check=True)
s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, 'scripts/serve.py', str(port)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.5)
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', f'--use-file-for-fake-video-capture={y4m}'])
        VW, VH = [int(x) for x in os.environ.get('VIEW', '720x1280').split('x')]; ctx = await br.new_context(viewport={'width': VW, 'height': VH}); await ctx.grant_permissions(['camera', 'microphone'])
        c = await ctx.new_page(); errs = []; c.on('pageerror', lambda e: errs.append(str(e)))
        await c.goto(f'http://127.0.0.1:{port}/aura.html?rotate=0&stillok=1&hold=' + os.environ.get('HOLD', '6') + os.environ.get('QS', '')); await c.wait_for_function('window.__aura', timeout=60000)
        for i in range(N):
            await c.wait_for_timeout(STEP); st = await c.evaluate("window.__aura.flow.state + ' · people ' + window.__aura.vision.people.filter(p => p.present).length")
            await c.screenshot(path=f'{out}{i}.png'); print(i, st, flush=True)
        await br.close(); return errs
try: errs = asyncio.run(main())
finally: srv.terminate()
print('errors:', errs[:3] if errs else 'none'); sys.exit(1 if errs else 0)
