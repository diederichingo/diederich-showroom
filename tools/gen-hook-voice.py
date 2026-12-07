#!/usr/bin/env python3
"""Interim narration for NEW hook ids in js/voice-data.js HOOK_LINES (never rewrites the whole manifest).
usage: /tmp/ttsvenv/bin/python tools/gen-hook-voice.py reception-welcome [more ids] [--force]
Same voices/settings as tools/gen-voice.py (pt-PT-DuarteNeural / en-GB-RyanNeural, -8% / -4Hz). Appends or patches the manifest line only."""
import asyncio, json, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]; OUT = ROOT / "assets/voice"
VOICES = {"pt": "pt-PT-DuarteNeural", "en": "en-GB-RyanNeural"}; RATE, PITCH = "-8%", "-4Hz"
ids = [a for a in sys.argv[1:] if not a.startswith("--")]; force = "--force" in sys.argv
js = """
import { HOOK_LINES } from './js/voice-data.js';
import { sanitizeSpeak, isSpeakUnsafe } from './js/voice-sanitize.js';
const ids = JSON.parse(process.argv[1]);
const out = ids.map((id) => { const L = HOOK_LINES.find((x) => x.id === id); if (!L) throw new Error('no hook ' + id);
  const en = sanitizeSpeak(L.en, 'en'), pt = sanitizeSpeak(L.pt, 'pt');
  for (const [k, t] of [['en', en], ['pt', pt]]) if (isSpeakUnsafe(t)) throw new Error('unsafe ' + id + ' ' + k);
  return { id, location: L.location, en, pt }; });
process.stdout.write(JSON.stringify(out));
"""
r = subprocess.run(["node", "--input-type=module", "-e", js, json.dumps(ids)], cwd=ROOT, capture_output=True, text=True)
if r.returncode: sys.exit(r.stderr)
lines = json.loads(r.stdout)
async def main():
    import edge_tts
    tmp = Path("/tmp/voice-raw"); tmp.mkdir(exist_ok=True)
    man_path = OUT / "manifest.json"; man = json.loads(man_path.read_text())
    for L in lines:
        for lang in ("en", "pt"):
            dest = OUT / lang / f"{L['id']}.mp3"
            if dest.exists() and not force: print("keep", dest); continue
            raw = tmp / f"{lang}-{L['id']}.mp3"
            await edge_tts.Communicate(L[lang], VOICES[lang], rate=RATE, pitch=PITCH).save(str(raw))
            dest.parent.mkdir(parents=True, exist_ok=True)
            rr = subprocess.run(["ffmpeg", "-y", "-i", str(raw), "-ac", "1", "-ar", "24000", "-b:a", "48k", "-codec:a", "libmp3lame", str(dest)], stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
            if rr.returncode: raise SystemExit(rr.stderr[-400:])
            subprocess.run([sys.executable, str(ROOT / "tools/voice-master.py"), f"--file={lang}/{L['id']}"], check=True, stdout=subprocess.DEVNULL)   # v0.8.9 master
            raw.unlink(missing_ok=True); print("made", dest)
        entry = {"id": L["id"], "location": L["location"], "en": L["en"], "pt": L["pt"],
                 "files": {"en": f"assets/voice/en/{L['id']}.mp3", "pt": f"assets/voice/pt/{L['id']}.mp3"},
                 "tom": {"en": f"assets/voice/tom/en/{L['id']}.mp3", "pt": f"assets/voice/tom/pt/{L['id']}.mp3"}}
        have = [i for i, m in enumerate(man["lines"]) if m["id"] == L["id"]]
        if have: man["lines"][have[0]].update({"en": L["en"], "pt": L["pt"], "location": L["location"]})
        else: man["lines"].append(entry)
    man_path.write_text(json.dumps(man, ensure_ascii=False, indent=2) + "\n"); print("manifest updated", len(man["lines"]), "lines")
asyncio.run(main())
