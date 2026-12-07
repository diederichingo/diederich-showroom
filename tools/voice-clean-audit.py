#!/usr/bin/env python3
"""v0.8.9: audit interim voice mp3s (peak, clipping, DC, loudness proxy, edge clicks, format). python3 tools/voice-clean-audit.py [dir ...]
Decodes each file with ffmpeg to 24-bit-safe float and reports numbers; writes JSON to scratch/v089/audit-<tag>.json"""
import subprocess, sys, json, glob, os
import numpy as np
def probe(f):
    r = subprocess.run(['ffprobe','-v','error','-select_streams','a:0','-show_entries','stream=codec_name,sample_rate,channels,bit_rate:format=duration','-of','json',f],capture_output=True,text=True)
    j = json.loads(r.stdout); s = j['streams'][0]
    return int(s['sample_rate']), int(s['channels']), int(s.get('bit_rate') or 0), float(j['format']['duration'])
def load(f, sr):
    r = subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar',str(sr),'-'],capture_output=True)
    return np.frombuffer(r.stdout, dtype=np.float32)
def audit(f):
    sr, ch, br, dur = probe(f); x = load(f, sr)
    if len(x) == 0: return {'file': f, 'err': 'empty'}
    pk = float(np.max(np.abs(x))); peak_db = 20*np.log10(max(pk,1e-9))
    rms = float(np.sqrt(np.mean(x**2))); rms_db = 20*np.log10(max(rms,1e-9))
    # gated RMS (speech only: 50 ms blocks above -50 dB), crude loudness proxy (LUFS ~ gated RMS -0.7 dB for speech)
    blk = int(sr*0.05); n = len(x)//blk
    b = np.sqrt(np.mean(x[:n*blk].reshape(n, blk)**2, axis=1)) if n else np.array([rms])
    act = b[20*np.log10(np.maximum(b,1e-9)) > -50]
    grms_db = 20*np.log10(max(float(np.sqrt(np.mean(act**2))) if len(act) else 1e-9, 1e-9))
    clip = int(np.sum(np.abs(x) >= 0.999)); near = int(np.sum(np.abs(x) >= 0.98))
    dc = float(np.mean(x)); dc_db = 20*np.log10(max(abs(dc),1e-9))
    e = int(sr*0.003)   # 3 ms edge
    first = float(np.max(np.abs(x[:e]))); last = float(np.max(np.abs(x[-e:])))
    # click = biggest sample-to-sample jump in the first/last 20 ms vs typical
    w = int(sr*0.02); d = np.abs(np.diff(x)); typ = float(np.median(d[d>0])) if np.any(d>0) else 1e-9
    jin = float(np.max(d[:w])); jout = float(np.max(d[-w:]))
    # interior clicks: sample jumps > 12x the 20 ms local max-of-median and > 0.15 (very loud single-sample steps)
    big = int(np.sum(d > 0.25))
    return {'file': f, 'sr': sr, 'ch': ch, 'kbps': round(br/1000), 'dur': round(dur,3), 'peak_db': round(peak_db,2), 'rms_db': round(rms_db,2), 'speech_rms_db': round(grms_db,2),
            'clip': clip, 'near_clip': near, 'dc': round(dc,5), 'edge_first_3ms': round(first,4), 'edge_last_3ms': round(last,4), 'jump_in': round(jin,4), 'jump_out': round(jout,4), 'big_steps': big,
            'lead_ms': round(1000*float(np.argmax(np.abs(x) > 0.01))/sr,1), 'tail_ms': round(1000*float(np.argmax(np.abs(x[::-1]) > 0.01))/sr,1)}
if __name__ == '__main__':
    dirs = sys.argv[1:] or ['assets/voice/en','assets/voice/pt']
    tag = os.environ.get('TAG','before')
    res = []
    for d in dirs:
        for f in sorted(glob.glob(d+'/*.mp3')): res.append(audit(f))
    os.makedirs('scratch/v089', exist_ok=True); json.dump(res, open(f'scratch/v089/audit-{tag}.json','w'), indent=1)
    print('files', len(res))
