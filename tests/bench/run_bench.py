"""Run tests/vision-bench.html over every scene in a manifest, K pages in parallel. Writes results.jsonl (one line per scene)."""
import asyncio, sys, json, socket, subprocess, time, os
from playwright.async_api import async_playwright
REPO=os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../..'); SP=os.environ.get('QA_DIR', os.path.expanduser('~/qi-qa'))
SCENES=sys.argv[1]; OUT=sys.argv[2]; K=int(sys.argv[3]) if len(sys.argv)>3 else 3; QUERY=sys.argv[4] if len(sys.argv)>4 else ''
STEPS=int(os.environ.get('STEPS','8'))
def free_port():
    s=socket.socket(); s.bind(('127.0.0.1',0)); p=s.getsockname()[1]; s.close(); return p
async def worker(br, port, iport, items, out, lock, errs, wid):
    pg=await br.new_page(viewport={'width':600,'height':400})
    pg.on('pageerror', lambda e: errs.append(f'w{wid} '+str(e))); pg.on('console', lambda m: errs.append(f'w{wid} console {m.type}: {m.text}') if m.type=='error' else None)
    await pg.goto(f'http://127.0.0.1:{port}/tests/vision-bench.html{QUERY}'); await pg.wait_for_function('window.__ready', timeout=180000)
    for m in items:
        url=f"http://127.0.0.1:{iport}/{os.path.relpath(SCENES,SP)}/{m['id']}.jpg"
        try:
            r=await asyncio.wait_for(pg.evaluate(f'window.__run({json.dumps(url)}, {STEPS})'), 120)
            if 'qr' in m.get('tags',[]) or m.get('kind') in ('phone_qr','phone_face_hidden'):
                r['qr']=await asyncio.wait_for(pg.evaluate(f'window.__qr({json.dumps(url)}, null)'), 60)
        except Exception as e: r={'error':repr(e)}
        async with lock: out.write(json.dumps({'id':m['id'],'res':r})+'\n'); out.flush()
    await pg.close()
async def main():
    man=[json.loads(l) for l in open(f'{SCENES}/manifest.jsonl')]; man=[m for m in man if 'error' not in m]
    if os.environ.get('ONLY'): ids=set(open(os.environ['ONLY']).read().split()); man=[m for m in man if m['id'] in ids]   # a second pass over chosen scenes (e.g. the misses, with more steps)
    done=set()
    if os.path.exists(OUT): done={json.loads(l)['id'] for l in open(OUT)}
    todo=[m for m in man if m['id'] not in done]; print('scenes',len(man),'todo',len(todo),flush=True)
    port=free_port(); srv=subprocess.Popen([sys.executable,'scripts/serve.py',str(port)],cwd=REPO,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    iport=free_port(); isrv=subprocess.Popen([sys.executable,'bench/cors_server.py',str(iport),SP],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
    errs=[]; lock=asyncio.Lock(); t0=time.time()
    try:
        async with async_playwright() as pw:
            br=await pw.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
            with open(OUT,'a') as out:
                chunks=[todo[i::K] for i in range(K)]
                await asyncio.gather(*[worker(br,port,iport,chunks[i],out,lock,errs,i) for i in range(K)])
            await br.close()
    finally: srv.terminate(); isrv.terminate()
    print('done in',round(time.time()-t0),'s; errors',len(errs)); print('\n'.join(errs[:10]))
asyncio.run(main())
