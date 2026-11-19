# CLOSER — the world in TouchDesigner, for projection mapping (Hayeon, 19 Nov: "터치디자이너로 월드 부분을 맵핑해 보려고").
#
# Run once inside TouchDesigner (parameter names checked against build 2025.33230 on 19 Nov; td/probe_params.py lists them for another build). In the Textport (Alt+T / Option+T):
#     exec(open('/Users/simhayeon/Downloads/CLOSER/01_code_version-new/td/build_closer_td.py', encoding='utf-8').read())
# (encoding='utf-8' is needed: TouchDesigner's Python opens files as ASCII and this file has Korean and dashes in it.)
# It builds /project1/CLOSER:
#
#   web_world (Web Render TOP: world.html?relay=1)  ─┐
#                                                     ├─ switch ─ level ─ [Stoner, or Corner Pin] ─ OUT ─→ projector (Window COMP)
#   web_grid  (Web Render TOP: mapgrid.html)         ─┘
#
# and a CLOSER parameter page on the component: the server address, the projector's resolution, World / Mapping grid,
# brightness, gamma, contrast, which monitor, Open / Close the projector window, Reload.
# Then File → Save As… CLOSER_world_mapping.toe.
#
# Before: in Terminal, `python3 scripts/serve.py 8080` in this folder; aura.html in Chrome as usual (the camera screen).
# world.html?relay=1 hears aura.html through the server (js/channel.js), because the Web Render TOP is a browser of its own.

SERVER = 'http://localhost:8080'
W, H = 1920, 1200          # Panasonic PT-MZ880W: WUXGA 1920 × 1200. Change on the CLOSER page if the projector differs.

root = op('/project1')
old = root.op('CLOSER')
if old:                       # keep the one before (its Stoner warp is the mapping), switched off, as CLOSER_prev
    prev = root.op('CLOSER_prev')
    if prev: prev.destroy()
    old.name = 'CLOSER_prev'; old.allowCooking = False; old.nodeX, old.nodeY = 0, -400
C = root.create(containerCOMP, 'CLOSER')
C.nodeX, C.nodeY = 0, 0
C.par.w, C.par.h = 480, 300

problems = []
def setp(o, **kw):
    """set parameters by name; a name this TouchDesigner build does not know is reported, not fatal"""
    for k, v in kw.items():
        p = getattr(o.par, k, None)
        if p is None:
            problems.append(f'{o.name}.{k}'); continue
        try: p.val = v
        except Exception as e: problems.append(f'{o.name}.{k}: {e}')
def expr(o, k, e):
    p = getattr(o.par, k, None)
    if p is None: problems.append(f'{o.name}.{k} (expression)'); return
    p.expr = e

# ───────── the control page ─────────
pg = C.appendCustomPage('CLOSER')
def add(kind, name, label, default=None, **kw):
    p = getattr(pg, 'append' + kind)(name, label=label)[0]
    for k, v in kw.items(): setattr(p, k, v)
    if default is not None: p.default = default; p.val = default
    return p
add('Str', 'Server', 'Server', SERVER)
add('Str', 'Worldpage', 'World page', 'world.html?relay=1')
add('Int', 'Width', 'Projector width', W, normMin=640, normMax=7680)
add('Int', 'Height', 'Projector height', H, normMin=360, normMax=4320)
show = add('Menu', 'Show', 'Show'); show.menuNames = ['world', 'grid']; show.menuLabels = ['World', 'Mapping grid']; show.default = 'world'; show.val = 'world'
add('Float', 'Brightness', 'Brightness', 1.0, normMin=0, normMax=2)
add('Float', 'Gamma', 'Gamma', 1.0, normMin=.3, normMax=3)
add('Float', 'Contrast', 'Contrast', 1.0, normMin=0, normMax=2)
add('Int', 'Monitor', 'Projector monitor (0 = main)', 1, normMin=0, normMax=4)
add('Pulse', 'Openwindow', 'Open projector window')
add('Pulse', 'Closewindow', 'Close projector window')
add('Pulse', 'Reload', 'Reload the pages')

# ───────── the two pages, as textures ─────────
web = C.create(webrenderTOP, 'web_world'); web.nodeX, web.nodeY = -600, 100
expr(web, 'url', "parent().par.Server.eval().rstrip('/') + '/' + parent().par.Worldpage.eval()")
setp(web, outputresolution='custom')
expr(web, 'resolutionw', 'parent().par.Width'); expr(web, 'resolutionh', 'parent().par.Height')
setp(web, active=True, maxrenderrate=60, audio='audiochop capture')   # the sound goes to the Audio Web Render CHOP below ('system on' would play it straight from the page)

grid = C.create(webrenderTOP, 'web_grid'); grid.nodeX, grid.nodeY = -600, -100
expr(grid, 'url', "parent().par.Server.eval().rstrip('/') + '/mapgrid.html'")
setp(grid, outputresolution='custom')
expr(grid, 'resolutionw', 'parent().par.Width'); expr(grid, 'resolutionh', 'parent().par.Height')
setp(grid, active=True)   # build 2025.33230: a new Web Render TOP starts with Active off, and then shows nothing

sw = C.create(switchTOP, 'show'); sw.nodeX, sw.nodeY = -400, 0
sw.inputConnectors[0].connect(web); sw.inputConnectors[1].connect(grid)
expr(sw, 'index', 'parent().par.Show.menuIndex')

lv = C.create(levelTOP, 'level'); lv.nodeX, lv.nodeY = -250, 0
lv.inputConnectors[0].connect(sw)
expr(lv, 'brightness1', 'parent().par.Brightness'); expr(lv, 'gamma1', 'parent().par.Gamma'); expr(lv, 'contrast', 'parent().par.Contrast')

# ───────── the warp: Stoner from the Palette if this TouchDesigner has it (corner pin + grid warp, saved in the .toe), else Corner Pin TOP ─────────
import os
stoner = None
try:
    for base in [app.samplesFolder, os.path.join(app.installFolder, 'Samples')]:
        for dirpath, _, files in os.walk(base):
            for f in files:
                if f.lower().startswith('stoner') and f.lower().endswith('.tox'):
                    stoner = os.path.join(dirpath, f); break
            if stoner: break
        if stoner: break
except Exception as e:
    problems.append(f'searching for Stoner: {e}')
warp = None
if stoner:
    try:
        warp = C.loadTox(stoner)
        inner = warp.op('stoner')          # 2025 builds: the Palette tox is a wrapper (icon + the real 'stoner' container, 1 input, 2 outputs)
        if inner is not None and not warp.inputConnectors:
            real = C.copy(inner, name='stoner_real'); warp.destroy(); warp = real
        warp.name = 'stoner'; warp.nodeX, warp.nodeY = -80, 0
        warp.inputConnectors[0].connect(lv)
    except Exception as e:
        problems.append(f'loading Stoner: {e}')
        for n in ('stoner', 'stoner_real'):          # leave nothing half-loaded behind
            o = C.op(n)
            if o: o.destroy()
        warp = None
if warp is None:
    warp = C.create(cornerpinTOP, 'cornerpin'); warp.nodeX, warp.nodeY = -80, 0
    warp.inputConnectors[0].connect(lv)

out = C.create(nullTOP, 'OUT'); out.nodeX, out.nodeY = 100, 0
out.inputConnectors[0].connect(warp.outputConnectors[0] if warp.isCOMP else warp)   # Stoner is a COMP: its first output is the warped picture
setp(out, outputresolution='custom'); expr(out, 'resolutionw', 'parent().par.Width'); expr(out, 'resolutionh', 'parent().par.Height')
setp(C, opviewer=out.path)

# ───────── sound: the world's own pentatonic voices, from the page to the Mac's audio out ─────────
try:
    snd = C.create(audiowebrenderCHOP, 'sound'); snd.nodeX, snd.nodeY = -400, -260
    setp(snd, webrender=web.path)
    dev = C.create(audiodeviceoutCHOP, 'speakers'); dev.nodeX, dev.nodeY = -250, -260
    dev.inputConnectors[0].connect(snd)
except Exception as e:
    problems.append(f'sound: {e} (the page can still play through Chrome instead)')

# ───────── the projector ─────────
win = C.create(windowCOMP, 'projector'); win.nodeX, win.nodeY = 260, 0
setp(win, winop=out.path, borders=False, justifyoffsetto='specifydisplay', size='custom', alwaysontop=True, vsyncmode='enabled')
expr(win, 'display', 'parent().par.Monitor')   # 2025 builds: 'display' (it was 'monitor')
expr(win, 'winw', 'parent().par.Width'); expr(win, 'winh', 'parent().par.Height')

px = C.create(parameterexecuteDAT, 'controls'); px.nodeX, px.nodeY = 260, -200
setp(px, op=C.path, pars='*', onpulse=True, valuechange=False)
px.text = '''# CLOSER controls: the pulses on the CLOSER page
def onPulse(par):
    c = par.owner
    if par.name == 'Openwindow': c.op('projector').par.winopen.pulse()
    elif par.name == 'Closewindow': c.op('projector').par.winclose.pulse()
    elif par.name == 'Reload':
        for n in ('web_world', 'web_grid'):
            p = getattr(c.op(n).par, 'reload', None)
            if p is not None: p.pulse()
    return
'''

note = C.create(textDAT, 'README'); note.nodeX, note.nodeY = -600, -420
note.text = '''CLOSER — the world in TouchDesigner (projection mapping)

1. Terminal: cd ~/Downloads/CLOSER/01_code_version-new && python3 scripts/serve.py 8080
2. Chrome: http://localhost:8080/aura.html (the camera screen, as usual)
3. Here: CLOSER page → Show = Mapping grid, Open projector window, then warp:
   - Stoner (if loaded): select it, press the "Open" / editor button, drag the 4 corners, add grid points for curved walls.
   - Corner Pin TOP (if Stoner was not found): Pin page → move the four corners.
4. Show = World. Brightness / Gamma / Contrast for the projector and the room.
5. File → Save As… CLOSER_world_mapping.toe (in td/)

The world page is world.html?relay=1: it hears aura.html through the server, because this Web Render TOP is a browser of its own.
Keys for the world (H, D …) work in Chrome; in TouchDesigner click into web_world's viewer and press them there.
'''

print('CLOSER built at', C.path, '· warp:', warp.name, '· Stoner found' if stoner else '· no Stoner tox found, using Corner Pin TOP')
if problems: print('These parameters were not found in this TouchDesigner build (set them by hand if needed):\n  ' + '\n  '.join(problems))
try: ui.panes.current.owner = C
except Exception: pass
