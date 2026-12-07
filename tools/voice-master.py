#!/usr/bin/env python3
"""v0.8.9 voice remaster (interim edge-tts files only; NEVER touches assets/voice/tom/).
Source: a pristine copy of the v0.8.8 files (default /workspace/voice-orig-v088/{en,pt}); output: assets/voice/{en,pt}/<id>.mp3.
Per file: high-pass 80 Hz, de-mud 220 Hz -2.5 dB, presence 3.2 kHz +3 dB, light compression, gain to -16 LUFS (measured), peak limiter,
true-peak limit -3.5 dBTP, 15 ms fade in / out (the existing 160-310 ms leading and ~1 s trailing silence is kept so story
timings do not move), one format for every file: 48 kHz mono 96 kbps CBR MP3.
usage: python3 tools/voice-master.py [--src=DIR] [--only=id,id] [--inplace] [--file=lang/id] [--dry]
  --inplace: master the current assets/voice/<lang>/<id>.mp3 in place (for freshly generated interim files; do not run twice on the same file)."""
import subprocess, sys, json, os, re
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
ROOT = Path(__file__).resolve().parents[1]
SRC = Path(next((a.split('=',1)[1] for a in sys.argv if a.startswith('--src=')), '/workspace/voice-orig-v088'))
ONLY = next((a.split('=',1)[1].split(',') for a in sys.argv if a.startswith('--only=')), None)
I, TP, LRA = -16.0, -3.5, 11.0
PRE = "highpass=f=80,equalizer=f=220:t=q:w=1:g=-2.5,equalizer=f=3200:t=q:w=0.9:g=3,acompressor=threshold=-26dB:ratio=3:attack=6:release=150:makeup=3"
def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode: raise RuntimeError(r.stderr[-500:])
    return r.stderr
def dur(f):
    return float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',str(f)],capture_output=True,text=True).stdout)
def master(src, dst):
    d = dur(src)
    e = run(['ffmpeg','-hide_banner','-nostats','-i',str(src),'-af',f"{PRE},loudnorm=I={I}:TP={TP}:LRA={LRA}:print_format=json",'-f','null','-'])
    m = json.loads(e[e.rindex('{'):e.rindex('}')+1])
    gain = max(-6.0, min(14.0, I - float(m['input_i']) + 0.8))   # +0.8 dB: the limiter takes a little back
    ln = f"volume={gain:.2f}dB"
    fo = max(0.0, d - 0.015)
    af = f"{PRE},{ln},aresample=48000,alimiter=limit=0.668:level=disabled:attack=2:release=30:asc=0,afade=t=in:st=0:d=0.015,afade=t=out:st={fo:.3f}:d=0.015"
    tmp = dst.with_suffix('.tmp.mp3')
    if src == dst:
        pre = dst.with_suffix('.pre.mp3'); os.replace(dst, pre); src = pre
    run(['ffmpeg','-y','-v','error','-i',str(src),'-af',af,'-ac','1','-ar','48000','-codec:a','libmp3lame','-b:a','96k','-id3v2_version','0','-write_id3v1','0',str(tmp)])
    os.replace(tmp, dst)
    if src.name.endswith('.pre.mp3'): src.unlink()
    return {'id': dst.stem, 'in_I': float(m['input_i']), 'in_TP': float(m['input_tp']), 'dur_in': round(d,3), 'dur_out': round(dur(dst),3)}
def main():
    jobs = []
    one = next((a.split('=',1)[1] for a in sys.argv if a.startswith('--file=')), None)   # --file=en/<id>: master that one file in place
    if one:
        lang, name = one.split('/'); f = ROOT/'assets/voice'/lang/(name + '.mp3'); assert 'tom' not in lang
        print(json.dumps(master(f, f))); return
    base = ROOT/'assets/voice' if '--inplace' in sys.argv else SRC
    for lang in ('en','pt'):
        for f in sorted((base/lang).glob('*.mp3')):
            if ONLY and f.stem not in ONLY: continue
            dst = ROOT/'assets/voice'/lang/f.name
            if '--inplace' in sys.argv: f = dst
            assert 'voice/tom' not in str(dst)
            jobs.append((lang, f, dst))
    print('files', len(jobs), flush=True)
    if '--dry' in sys.argv: return
    out = []
    with ThreadPoolExecutor(4) as ex:
        for i, (lang, r) in enumerate(zip([j[0] for j in jobs], ex.map(lambda j: master(j[1], j[2]), jobs))):
            r['lang'] = lang; out.append(r)
            if (i+1) % 40 == 0: print(i+1, flush=True)
    (ROOT/'scratch/v089').mkdir(parents=True, exist_ok=True)
    json.dump(out, open(ROOT/'scratch/v089/master-log.json','w'), indent=1)
    print('done', len(out))
main()
