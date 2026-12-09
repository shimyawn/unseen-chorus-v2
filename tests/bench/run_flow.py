"""Tier 2: aura.html on a fake webcam (Y4M) per scenario; samples flow state, presence, dwell and what was sent; checks expectations.
Usage: run_flow.py FLOWDIR [names...]"""
import asyncio, sys, json, socket, subprocess, time, os, tempfile, glob
from playwright.async_api import async_playwright
REPO=os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../..'); FD=sys.argv[1]; ONLY=set(sys.argv[2:])
def free_port():
    s=socket.socket(); s.bind(('127.0.0.1',0)); p=s.getsockname()[1]; s.close(); return p
async def one(pw, port, sc):
    y4m=f"{FD}/{sc['name']}.y4m"
    br=await pw.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream',f'--use-file-for-fake-video-capture={y4m}','--autoplay-policy=no-user-gesture-required'])
    ctx=await br.new_context(viewport={'width':540,'height':960}, permissions=['camera']); pg=await ctx.new_page(); errs=[]; logs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: logs.append(m.text) if ('enter →' in m.text or 'face-id' in m.text or 'photo' in m.text.lower()) else None)
    t0=time.time(); await pg.goto(f'http://127.0.0.1:{port}/aura.html?rotate=0&hold=3&camw=1280&camh=720'+sc.get('qs','')); await pg.wait_for_function('window.__aura && window.__aura.vision && window.__aura.vision.ready', timeout=120000)
    ready=time.time()-t0; tl=[]; present_max=0; states=[]; passes=0; end=time.time()+sc['sec']*2+15   # the fake camera loops the file from page load, and the page is slow to wake: watch two rounds
    while time.time()<end:
        s=await pg.evaluate("""() => { const A = window.__aura, ppl = A.vision.people.filter(p => p.present); return { st: A.flow.state, n: ppl.length, faces: ppl.filter(p => p.geo && p.geo.faceSeen).length, sent: A.sent(), fps: +A.fps().toFixed(1), pass: A.flow.passMode, dwell: window.__dwell ? window.__dwell() : null, bg: window.__bg ? window.__bg().people : null, session: A.flow.session.length }; }""")
        s['t']=round(time.time()-t0-ready,1); tl.append(s); present_max=max(present_max,s['n']); 
        if not states or states[-1]!=s['st']: states.append(s['st'])
        if s['pass']: passes+=1
        await asyncio.sleep(0.5)
    await br.close()
    last=tl[-1]; e=sc['expect']; fails=[]
    if 'present_max' in e and present_max!=e['present_max']: fails.append(f"present_max {present_max} != {e['present_max']}")
    if 'present_end' in e and last['n']!=e['present_end']: fails.append(f"present at end {last['n']} != {e['present_end']}")
    if 'sent' in e and last['sent']!=e['sent']: fails.append(f"sent {last['sent']} != {e['sent']}")
    if 'states' in e and not all(x in states for x in e['states']): fails.append(f"states {states} lack {e['states']}")
    if e.get('pass') and not passes: fails.append('never in pass mode')
    return {'name':sc['name'],'ok':not fails,'fails':fails,'ready_s':round(ready,1),'states':states,'present_max':present_max,'sent':last['sent'],'fps_median':sorted(x['fps'] for x in tl)[len(tl)//2],'errors':errs[:5],'logs':logs[:12],'timeline':tl}
async def main():
    scen=[s for s in json.load(open(f'{FD}/scenarios.json')) if not ONLY or s['name'] in ONLY]
    port=free_port(); data=tempfile.mkdtemp(); env=dict(os.environ, UC_DATA=data); env.pop('QI_CLOUD_URL',None)
    srv=subprocess.Popen([sys.executable,'scripts/serve.py',str(port),'127.0.0.1'],cwd=REPO,env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(2)
    out=[]
    try:
        async with async_playwright() as pw:
            for sc in scen:
                r=await one(pw,port,sc); out.append(r); print(('ok  ' if r['ok'] else 'FAIL'), r['name'], r['fails'], 'states', r['states'], 'present_max', r['present_max'], 'sent', r['sent'], 'fps', r['fps_median'], 'ready', r['ready_s'], flush=True)
                for l in r['logs'][:4]: print('    ', l[:140])
                if r['errors']: print('    errors:', r['errors'][:2])
    finally: srv.terminate()
    recs=glob.glob(f'{data}/**/*.json', recursive=True); print('records written on the computer:', len(recs))
    json.dump(out, open(f'{FD}/flow-results.json','w'), indent=1)
asyncio.run(main())
