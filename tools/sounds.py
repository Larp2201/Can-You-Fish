"""Trim + level the CC0 recordings. usage: sounds.py <cc0-public-domain-sounds dir> <opengameart dir>"""
import sys, os, subprocess
from concurrent.futures import ThreadPoolExecutor
S, O = sys.argv[1:3]; A = os.path.abspath(os.path.join(os.path.dirname(__file__), '../audio')); os.makedirs(A, exist_ok=True)
M = 'Micro Pack - CaptSubtle - Melon/'; B = 'bb - Bottle Plops (Apr 2021)/'; W = '40-cc0-water-splash-slime-sfx/'; C1 = '80-CC0-creature-SFX/'; C2 = '80-CC0-creature-sfx-2/'; R = '80-CC0-RPG-SFX/'; SW = 'bb - Slide Whistle (Aug 2021)/'; T = 'bb - Toolbox Rummaging (Sept 2021)/'; RT = 'BB_Retail Therapy Sample Pack/'; CC = 'bb - Novice Cello (Nov 2021)/'; K = 'Micro Pack - Small Can/'; OW = 'Micro Pack - Organic Wooshes/'; CH = 'Micro Pack - Chairmat/'
J = []
def add(name, files, mx, lufs=-17):
    for i, f in enumerate(files): J.append((f'{name}{i+1}' if len(files) > 1 else name, f, mx, lufs))
r = lambda f, a, b: [f.format(i) for i in range(a, b+1)]
add('slap', r(M+'Slap the Melon {}.wav', 1, 3), 1.2); add('flop', r(M+'Knock the Melon {}.wav', 1, 3), .8); add('goosh', r(M+'Uncomfortable Gooshy Sounds {}.wav', 1, 3), 1.6, -20)
add('gasp', r(B+'Plop - Wheeze {}.wav', 1, 5), 1.0, -21); add('pant', r(B+'Plop - Airy {}.wav', 1, 4), .9, -22); add('sputter', r(B+'Plop - Sputter {}.wav', 1, 4), 1.2, -20); add('plop', r(B+'Plop - Viscous {}.wav', 1, 5), 1.0)
add('splash', r(W+'splash_{:02}.ogg', 1, 6), 2.0); add('squelch', r(W+'slime_{:02}.ogg', 1, 6), .9, -19); add('bubble', r(W+'bubble_{:02}.ogg', 1, 3), 1.5, -20)
add('roar', [C1+'roar_01.ogg', C1+'roar_02.ogg', C2+'roar_04.ogg', RT+'Monster Noise 2.wav', RT+'Monster Noise 5.wav', RT+'Monster Noise 7.wav'], 3); add('ow', r(C1+'hurt_{:02}.ogg', 1, 5), 1.0); add('scream', r(C1+'scream_{:02}.ogg', 1, 2), 2); add('die', r(C2+'die_{:02}.ogg', 1, 3), 3)
add('burp', r(C1+'burp_{:02}.ogg', 1, 2), 1.5); add('cough', r(C1+'cough_{:02}.ogg', 1, 3), 1.6); add('mumble', r(C2+'human_{:02}.ogg', 1, 6), 1.4); add('coo', [C1+'burble_01.ogg', C1+'burble_02.ogg'], 1.6, -20); add('huh', ['@huh.wav'], 1)
add('boing', r(RT+'Boyioioing {}.wav', 1, 4), 1.5); add('fanfare', [RT+'Fanfare.wav', RT+'Fanfare (Reprisal).wav'], 6); add('thud', [RT+'Beefy Thud 1.wav', RT+'Beefy Thud 2.wav', T+'Big Thump.wav'], 1); add('clank', [RT+'Metal Clank 1.wav', K+'Small Can - Crush 2.wav'], 1.5)
add('coins', r(R+'item_coins_{:02}.ogg', 1, 4), 1.2); add('click', [T+'Click 1.wav', T+'Click 2.wav'], .4, -22); add('reel', [T+'Flashlight Clicky 1.wav', T+'Flashlight Clicky 2.wav'], .25, -23); add('snap', [T+'SNAP.wav'], .8); add('swish', [OW+'Classic Swish 1.wav', OW+'Classic Swish 2.wav', OW+'Gentle Swish.wav'], .8, -20)
add('whistleup', [SW+'Fast Rise.wav'], 1.5, -20); add('whistledown', [SW+'Fast Drop.wav', SW+'Wobble Drop.wav', SW+'Flutter Drop.wav'], 2.5, -20); add('whistledrunk', [SW+'Drunk 1.wav'], 4, -21); add('thunder', [CH+'Fake Thunder 1.wav'], 3); add('door', [T+'Close Drawer 1.wav'], 1.2)
for n in ('C2', 'G2', 'D3', 'A3'): add('cello'+n, [CC+f'{n} - Pluck 1.wav'], 2.2, -20); add('bow'+n, [CC+f'{n} - Sforzando 1.wav'], 2.5, -20)
add('gull', ['@Seagull%20Ambient%201.wav'], 4, -22); add('loop_waves', ['@wave_01_cc0-18363__jasinski__alkaibeach.flac'], 20, -24); add('loop_fire', ['@fire.wav'], 12, -22); add('loop_water', [W+'loop_water_01.ogg'], 10, -22); add('loop_motor', ['30-cc0-sfx-loops/machine_01.ogg'], 8, -20)
def run(j):
    n, f, mx, l = j; p = os.path.join(O, f[1:]) if f[0] == '@' else os.path.join(S, f)
    if not os.path.exists(p): return f'MISSING {f}'
    loop = n.startswith('loop'); fl = f'atrim=0:{mx},loudnorm=I={l}:TP=-1.5' if loop else f'silenceremove=start_periods=1:start_threshold=-45dB,atrim=0:{mx},areverse,afade=t=in:d=0.08,areverse,loudnorm=I={l}:TP=-1.5'
    q = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p, '-af', fl, '-ac', '1', '-ar', '44100', '-b:a', '72k', f'{A}/{n}.mp3'], capture_output=True, text=True); return q.stderr and f'{n}: {q.stderr[:200]}'
with ThreadPoolExecutor(4) as ex: print([x for x in ex.map(run, J) if x], len(J), 'clips')
