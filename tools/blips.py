"""Undertale-style talking noises: one daft syllable per character, said by public-domain (LibriVox-trained) Piper voices. No real speech.
usage: blips.py <dir with *.onnx>"""
import sys, os, wave, subprocess, tempfile
from piper import PiperVoice
D = sys.argv[1]; A = os.path.abspath(os.path.join(os.path.dirname(__file__), '../audio')); T = tempfile.mkdtemp(); V = {}
W = {'fumes': ('norman', 1.12, ['bwah.', 'bah.', 'boo-ah.']), 'deborah': ('kristin', .86, ['wah.', 'nah.', 'mwah.']), 'gary': ('bryce', .74, ['wuh.', 'duh.', 'guh.']), 'pam': ('kristin', 1.5, ['me.', 'mee.', 'nee.']),
     'keith': ('john', 1.65, ['pip.', 'pea.', 'bip.']), 'bigpig': ('bryce', .52, ['muh.', 'bruh.', 'mow.']), 'brian': ('norman', 1.45, ['doo.', 'bop.', 'dee.']), 'krunken': ('bryce', .95, ['bleh.', 'blah.', 'uh.']), 'narrator': ('john', .8, ['dum.', 'dah.', 'dun.'])}
for who, (v, p, syl) in W.items():
    if v not in V: V[v] = PiperVoice.load(f'{D}/{v}.onnx')
    r = V[v].config.sample_rate
    for i, s in enumerate(syl):
        with wave.open(f'{T}/a.wav', 'wb') as w: V[v].synthesize_wav(s, w)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{T}/a.wav', '-af', f'silenceremove=start_periods=1:start_threshold=-38dB,asetrate={int(r*p)},aresample=44100,atrim=0:0.17,areverse,afade=t=in:d=0.05,areverse,volume=6dB,alimiter=limit=0.7', '-ac', '1', '-b:a', '64k', f'{A}/blip_{who}{i+1}.mp3'], check=True)
