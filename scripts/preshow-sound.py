#!/usr/bin/env python3
"""The pre-show's sound (27 Nov): effects and a quiet bed, all synthesized in the work's own scale — C pentatonic,
宮 C (土) · 商 D (金) · 角 E (木) · 徵 G (火) · 羽 A (水) — and, when a voice model is at hand, the narration.
   python3 scripts/preshow-sound.py [out.wav]          effects + bed (+ narration if NARR_DIR holds n0.wav … from --voice)
   python3 scripts/preshow-sound.py --voice DIR        speaks NARRATION with Kokoro (models in DIR: kokoro.onnx, voices.bin) into DIR/n*.wav
The times are the film's own (preshow.html): change a jump there, change it here."""
import sys, os, numpy as np, wave
SR = 44100; DUR = 66.0; N = int(SR * DUR); L = np.zeros(N + SR * 3); R = np.zeros(N + SR * 3); rnd = np.random.default_rng(7)
C, D, E, G, A = 261.63, 293.66, 329.63, 392.0, 440.0; PENTA = [C, D, E, G, A]
EL = {'earth': C, 'metal': D, 'wood': E, 'fire': G, 'water': A}
NARRATION = [   # (27 Nov 03:13, Hayeon: "이게 뭐하는건지를 보여주는 티저라고 생각하고 내레이션 대본을 다시") a teaser: what it is, what you do, what you get
    (0.7, "Everybody is born with an aura."), (5.2, "A colour of your own, set on the day you were born."), (13.9, "Somewhere along the way, we stopped seeing it."),
    (18.9, "The Colour of Chee is an installation that shows it to you again."), (25.9, "This is the Aurascope. A mirror, a camera, and a keypad."), (29.6, "Step up."), (32.6, "Type in your birthday."),
    (35.9, "You are Wood. A great tree.", "bm_george"),   # the instrument speaks in its own voice
    (38.4, "It reads your birth chart, and paints your aura in light."), (41.7, "Bring someone with you,"), (46.4, "and it shows what you are to each other."),
    (50.9, "Fifty-five pairs. Some clash. Some feed. Some are twins."), (55.5, "Then your aura walks into a world, made of everyone who came."), (59.7, "Come closer."), (61.6, "The tenth to the eighteenth of December.")]

def put(sig, t, pan=0.0, gain=1.0):
    i = int(t * SR); n = len(sig)
    if i < 0 or i + n > len(L): return
    L[i:i + n] += sig * gain * (1 - max(0, pan)) ; R[i:i + n] += sig * gain * (1 + min(0, pan))
def env(n, a=.005, r=.2): e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na); return e * np.exp(-np.arange(n) / (r * SR))
def tone(f, d, r=.2, a=.005, harm=(1, .3, .1)):
    n = int(d * SR); t = np.arange(n) / SR; s = sum(h * np.sin(2 * np.pi * f * (k + 1) * t) for k, h in enumerate(harm)); return s * env(n, a, r)
def boing(f, d=.34, up=1.6):       # the launch of a jelly jump: a soft note that bends upward
    n = int(d * SR); t = np.arange(n) / SR; fr = f * (1 + (up - 1) * (t / d) ** .6); ph = 2 * np.pi * np.cumsum(fr) / SR
    return (np.sin(ph) + .25 * np.sin(2 * ph)) * env(n, .01, .12) * (1 + .3 * np.sin(2 * np.pi * 22 * t))
def thud(f=70, d=.3):              # the landing: a low drop and a little wobble after it
    n = int(d * SR); t = np.arange(n) / SR; fr = f * (1 + 1.6 * np.exp(-t * 30)); ph = 2 * np.pi * np.cumsum(fr) / SR
    return np.sin(ph) * env(n, .003, .07) + .25 * np.sin(2 * np.pi * f * 3 * t + 3 * np.sin(2 * np.pi * 13 * t)) * env(n, .02, .09)
def noise(d, lo=.02, hi=.5, sweep=None):   # filtered noise; sweep = (start, end) moves the band
    n = int(d * SR); x = rnd.standard_normal(n); X = np.fft.rfft(x); fq = np.fft.rfftfreq(n, 1 / SR)
    if sweep is None: X *= np.exp(-((np.log(fq + 1) - np.log((lo + hi) / 2 * SR / 2 + 1)) ** 2) / .5); return np.fft.irfft(X, n)
    out = np.zeros(n); B = 2048; w = np.hanning(B)
    for i in range(0, n - B, B // 2):
        k = i / n; fc = sweep[0] * (sweep[1] / sweep[0]) ** k; S = np.fft.rfft(x[i:i + B] * w); f2 = np.fft.rfftfreq(B, 1 / SR); S *= np.exp(-((np.log(f2 + 1) - np.log(fc)) ** 2) / .18); out[i:i + B] += np.fft.irfft(S, B)
    return out
def whoosh(d=.5, a=300, b=3000, g=.5): n = int(d * SR); return noise(d, sweep=(a, b)) * np.sin(np.linspace(0, np.pi, n)) ** 1.5 * g
def chime(f, d=1.6, r=.5): return tone(f, d, r, .004, (1, .0, .35, .0, .12)) + .4 * tone(f * 2.01, d, r * .6)
def pop(f, d=.12): return tone(f, d, .03, .002, (1, .5))
def click(f=1800): return tone(f, .04, .008, .001, (1, .4)) * .6
def jumpAt(t0, dur, f, big=1.0, pan=0.0, g=1.0):
    if big > .25: put(boing(f * (.5 if big > 1 else 1), .28 + .1 * big), t0 + dur * .2, pan, .16 * g * min(1.2, big))
    put(thud(60 + 30 / max(.4, big), .3), t0 + dur * .78, pan, .5 * g * min(1.3, big))
def pad(t0, t1, notes, g=.05, fade=2.0):       # the bed: a few sines breathing slowly
    n = int((t1 - t0) * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for i, f in enumerate(notes): s += np.sin(2 * np.pi * f * t + i) * (.6 + .4 * np.sin(2 * np.pi * (.07 + .03 * i) * t + i * 2)) + .3 * np.sin(2 * np.pi * f * 2.003 * t)
    e = np.minimum(1, np.minimum(t / fade, (t1 - t0 - t) / fade)); put(s * e / len(notes), t0, 0, g)

# ── act 1 · born with it (0 – 13) ──
for b in np.arange(0.0, 2.6, 1.1):
    for o in (.0, .28): put(thud(52, .35), b + o, 0, .7 if o == 0 else .45)
put(whoosh(.8, 200, 2400), 2.5, 0, .5); put(chime(G * 2, 2.2, .7), 2.78, 0, .22); put(chime(G, 2.2, .8), 2.8, 0, .2)
for t0, d, h in [(3.5, .8, 1), (6.3, .75, 1), (7.15, .75, 1), (10.1, .8, 1.1), (11.5, .8, 1.1)]: jumpAt(t0, d, G, h)
for i, f in [(1, E), (2, A), (3, D)]:
    t0 = 4.5 + i * .28; pan = -.5 if i == 1 else .5
    jumpAt(t0, .62, f, .7, pan); jumpAt(t0 + .6, .62, f, .7, pan); jumpAt(6.3, .75, f, .8, pan, .6); jumpAt(7.15, .75, f, .8, pan, .6)
put(whoosh(.55, 400, 2600), 8.45, 0, .45)
for i in range(13): put(pop(PENTA[i % 5] * (2 if i % 2 else 1) * (1 + i // 5 * .0)), 8.7 + i * .11, np.sin(i * 2.4) * .7, .22); put(chime(PENTA[i % 5] * 2, .8, .2), 8.72 + i * .11, np.sin(i * 2.4) * .7, .05)
for t0 in (10.1, 11.5):
    for j in range(7): jumpAt(t0 + .05 + j * .06, .8, PENTA[j % 5], .9, np.sin(j * 1.9) * .8, .45)
pad(2.6, 15.5, [C / 2, G / 2, E, A], .075)
# ── act 2 · losing it (13 – 23) ──
put(whoosh(.6, 2600, 300), 12.9, 0, .5)
for t0, h in [(13.8, .7), (14.9, .5), (15.9, .35)]: jumpAt(t0, .8, G * (.9 if h < .6 else 1), h, 0, .8)
n = int(2.6 * SR); t = np.arange(n) / SR; fr = G * (1 - .55 * (t / 2.6) ** 1.4); put(np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.sin(np.linspace(0, np.pi, n)) * (1 + .5 * np.sin(2 * np.pi * (9 - 2 * t) * t)) , 15.1, 0, .09)   # the colour running out
put(whoosh(.7, 300, 1800), 17.85, 0, .35)
for i in range(15): t0 = 18.75 + i * .1 + (i % 3) * .03; put(pop(PENTA[(14 - i) % 5] * (2 if i < 6 else 1) * .5 ** (i // 10), .16), t0, np.sin(i * 2.1) * .8, .2); put(thud(48, .2), t0 + .02, 0, .12)
pad(15.0, 22.7, [C / 2, G / 2 * .985, E * .5], .05, 2.5)
for k in range(11): put(thud(44, .22), 17.8 + k * .44, np.sin(k * 2.2) * .6, .1 + .008 * k)   # the trudge of those who lost it
for t0 in (20.6, 21.05, 21.45): put(pop(G * 1.5, .1), t0, .2, .1)
put(whoosh(.5, 1500, 200), 21.6, 0, .3); put(tone(G / 2, .5, .12), 21.75, 0, .14)
# ── act 3 · the instrument, alone (23 – 40) ──
put(chime(E * 2, 1.4, .4), 23.25, 0, .1); put(pop(A * 2, .1), 24.12, 0, .1)
n = int(1.4 * SR); t = np.arange(n) / SR; put(np.sin(2 * np.pi * np.cumsum(C * 2 * (1 + t / 1.4)) / SR) * np.sin(np.linspace(0, np.pi, n)) ** 2, 24.2, 0, .05); put(whoosh(1.3, 800, 5000), 24.2, 0, .14)
for i in range(9): put(pop([C, D, E, G, A, C * 2, D * 2, E * 2, G * 2][i] * 2, .14), 25.5 + i * .075, (i - 4) / 8, .16)
put(chime(C * 2, 2.5, .9), 26.25, 0, .14); put(chime(G * 2, 2.5, .9), 26.3, 0, .1)
pad(25.2, 35.4, [C / 2, G / 2], .045, 2)
for t0 in (28.9, 29.45, 30.0, 30.55): jumpAt(t0, .5, 110, .22, -.6, .7)
put(chime(A * 4, .5, .12), 31.0, -.3, .14); put(chime(E * 4, .5, .12), 31.08, -.3, .1)
jumpAt(31.55, .62, E, 1, -.3); jumpAt(32.15, .62, E, 1, 0)
for i in range(14):
    if i not in (4, 6, 9, 11): put(click(1500 + (i % 3) * 200), 33.0 + i * 1.3 / 14, 0, .3)
n = int(1.5 * SR); t = np.arange(n) / SR; put(np.sin(2 * np.pi * np.cumsum(300 * (1 + 2.2 * t / 1.5)) / SR) * (1 + np.sin(2 * np.pi * 30 * t)) * np.sin(np.linspace(0, np.pi, n)), 33.55, 0, .035); put(whoosh(1.5, 600, 6000), 33.55, 0, .12)
put(noise(.38, sweep=(900, 200)) * np.linspace(0, 1, int(.38 * SR)) ** 2, 35.2, 0, .5)        # the squash before the burst
def bloom(t0, f, pan=0):            # an aura arrives: the element's note, its fifth and octave, and light scattering
    put(thud(46, .5), t0, pan, .8); put(whoosh(.9, 500, 7000), t0, pan, .5)
    for k, m in enumerate((1, 1.5, 2, 3, 4)): put(chime(f * m, 3.2, 1.1), t0 + k * .045, pan, .2 / (1 + k * .5))
    for i in range(14): put(chime(PENTA[rnd.integers(5)] * 4, .7, .16), t0 + .1 + rnd.random() * .9, pan + (rnd.random() - .5), .05)
bloom(35.6, E); jumpAt(36.7, .78, E, 1.1); jumpAt(37.55, .78, E, 1.1)
pad(35.6, 51, [C / 2, E / 2, G / 2, E], .07, 1.5)
# ── act 4 · together (40 – 51) ──
put(whoosh(.7, 2500, 400), 39.85, 0, .4)
jumpAt(40.55, .62, E, 1, -.3); jumpAt(41.75, .6, E, .9, -.3); jumpAt(43.2, .6, E, 1, -.2)
for t0 in (40.9, 41.45, 42.0): jumpAt(t0, .5, 120, .22, .7, .7)
put(tone(G, .22, .08), 42.35, 0, .16); put(tone(C * 2, .5, .2), 42.55, 0, .16)
jumpAt(43.5, .62, A, 1, .5); jumpAt(44.15, .62, A, 1, .3)
n = int(.75 * SR); t = np.arange(n) / SR; put(np.sin(2 * np.pi * np.cumsum(300 * (1 + 2.2 * t / .75)) / SR) * (1 + np.sin(2 * np.pi * 30 * t)) * np.sin(np.linspace(0, np.pi, n)), 44.2, .3, .035); put(whoosh(.75, 600, 6000), 44.2, .3, .12)
put(noise(.3, sweep=(900, 200)) * np.linspace(0, 1, int(.3 * SR)) ** 2, 44.98, .3, .5); bloom(45.3, A, .3)
put(whoosh(.6, 400, 2200), 45.95, 0, .3)
for i in range(16): k = i / 15; put(chime([A, G, E][min(2, int(k * 3))] * 2 * (2 if i % 2 else 1), .5, .14), 46.1 + i * .09, .3 - .6 * k, .07)       # water runs to wood: 羽 → 角
for t0 in (47.6, 48.5, 49.4): jumpAt(t0, .78, E, 1.05, -.3, .8); jumpAt(t0, .78, A, 1.05, .3, .8)
# ── three quick pairs (51 – 54.6) ──
put(whoosh(.3, 500, 4000), 51.0, 0, .5); put(whoosh(.3, 300, 900), 51.1, 0, .3)
put(noise(.35, sweep=(3000, 500)) * env(int(.35 * SR), .002, .08), 51.43, 0, 1.0); put(thud(55, .4), 51.43, 0, .9); put(tone(D * 2, .5, .1, .002, (1, .6, .4, .3)), 51.43, 0, .12)     # CRASH
put(tone(880, .09, .025, .001, (1, .2)), 51.98, .2, .35); put(tone(660, .12, .04, .001, (1, .3)), 51.99, .2, .25)                                                               # 꽁
put(whoosh(.25, 500, 4000), 52.2, -.4, .45)
n = int(.3 * SR); t = np.arange(n) / SR; put(np.sin(2 * np.pi * np.cumsum(420 * np.exp(-t * 7) + 90) / SR) * env(n, .01, .09), 52.62, -.2, .45); put(thud(50, .3), 52.84, -.2, .5)   # GULP
for k in range(3): put(tone(A * 2 * (1 + .12 * (k % 2)), .09, .03), 52.95 + k * .1, -.2, .13)                                                                               # hehe
put(whoosh(.25, 500, 4000), 53.4, .4, .45)
for t0 in (53.46, 54.0): jumpAt(t0, .5, G, 1, -.25, .9); jumpAt(t0, .5, G * 2, 1, .25, .7)
pad(51, 54.6, [G / 2, D, G], .05, .3)
# ── the world (54.6 – 66) ──
put(whoosh(.45, 400, 3500), 54.6, 0, .5); put(boing(E / 2, .6, 2.4), 55.36, 0, .22); put(whoosh(.75, 900, 4500), 55.4, 0, .25)
put(thud(40, .9), 56.11, 0, 1.3); put(noise(.5, sweep=(2500, 300)) * env(int(.5 * SR), .002, .12), 56.11, 0, .6); put(whoosh(1.6, 300, 5000), 56.12, 0, .4)
for i in range(40): d = (i + rnd.random()) / 40 * 1.15; f = PENTA[rnd.integers(5)] * (1, 2, 2, 4)[rnd.integers(4)]; put(chime(f, 2.4, .7), 56.14 + d, rnd.random() * 1.6 - .8, .055); put(pop(f, .1), 56.14 + d, rnd.random() * 1.6 - .8, .05)
for t0 in (57.9, 58.8, 61.0, 62.4):
    jumpAt(t0, .8, E, 1, 0, .8)
    for j in range(8): jumpAt(t0 + .05 + j * .07, .8, PENTA[j % 5], .9, np.sin(j * 1.9) * .8, .4)
pad(55.8, 66, [C / 2, G / 2, E, A, C * 2], .11, 1.2)
for k, f in enumerate((C, G, C * 2, E * 2)): put(chime(f, 5, 1.8), 59.4 + k * .16, 0, .13)
put(whoosh(.7, 3000, 300), 65.05, 0, .4); put(chime(G * 2, 1.2, .3), 65.75, 0, .14)

# ── narration (optional) ──
def read_wav(p):
    w = wave.open(p); n = w.getnframes(); x = np.frombuffer(w.readframes(n), dtype=np.int16).astype(float) / 32768; sr = w.getframerate(); w.close()
    if sr != SR: x = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x)
    return x
if len(sys.argv) > 2 and sys.argv[1] == '--voice':
    from kokoro_onnx import Kokoro; import soundfile as sf
    d = sys.argv[2]; k = Kokoro(os.path.join(d, 'kokoro.onnx'), os.path.join(d, 'voices.bin')); voice = os.environ.get('VOICE', 'bf_emma'); speed = float(os.environ.get('SPEED', '.92'))
    for i, (t0, text, *v) in enumerate(NARRATION): vv = v[0] if v else voice; s, sr = k.create(text, voice=vv, speed=speed, lang='en-gb' if vv[0] == 'b' else 'en-us'); sf.write(os.path.join(d, f'n{i}.wav'), s, sr, subtype='PCM_16'); print(i, t0, round(len(s) / sr, 2), text)
    sys.exit()
out = sys.argv[1] if len(sys.argv) > 1 else 'preshow-sound.wav'; nd = os.environ.get('NARR_DIR')
mix = np.stack([L[:N], R[:N]], 1); mix = np.tanh(mix * 1.5) * .8
if nd and os.path.exists(os.path.join(nd, 'n0.wav')):
    duck = np.ones(N); voice = np.zeros(N)
    for i, (t0, *_) in enumerate(NARRATION):
        x = read_wav(os.path.join(nd, f'n{i}.wav')); a = int(t0 * SR); x = x[:N - a]; voice[a:a + len(x)] += x; duck[max(0, a - 4000):a + len(x) + 8000] = .5
    k = np.ones(6000) / 6000; duck = np.convolve(duck, k, 'same'); mix = mix * duck[:, None] + (voice * 1.25)[:, None]
fade = int(.4 * SR); mix[-fade:] *= np.linspace(1, 0, fade)[:, None]; mix = np.clip(mix / max(1, np.abs(mix).max() / .97), -1, 1)
w = wave.open(out, 'w'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes()); w.close(); print('wrote', out, 'peak', round(float(np.abs(mix).max()), 2))
