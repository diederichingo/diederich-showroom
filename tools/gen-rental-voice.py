#!/usr/bin/env python3
"""v0.9.3 (AP-30): regenerate the INTERIM narration for the rental desk (story-rental-01..06 + room-rental-intro), EN and PT.
Same voices/format as the other interim files (edge-tts, ffmpeg, tools/voice-master.py). Never touches assets/voice/tom/.
usage: /tmp/ttsvenv/bin/python tools/gen-rental-voice.py   -> prints clip lengths (audioSec) for the story captions."""
import asyncio, json, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
VOICES = {"pt": "pt-PT-DuarteNeural", "en": "en-GB-RyanNeural"}
IDS = {f"story-rental-0{i}": ("-15%", "-4Hz") for i in range(1, 7)}; IDS["room-rental-intro"] = ("-8%", "-4Hz")
sp = subprocess.run(["node", "--input-type=module", "-e", """
import { VOICE_LINES } from './js/voice-script.js'; import { HOOK_LINES } from './js/voice-data.js'; import { sanitizeSpeak } from './js/voice-sanitize.js';
const ids = JSON.parse(process.argv[1]); const all = [...VOICE_LINES, ...HOOK_LINES]; const out = {};
for (const id of ids) { const L = all.find((x) => x.id === id); out[id] = { en: sanitizeSpeak(L.en, 'en'), pt: sanitizeSpeak(L.pt, 'pt') }; } console.log(JSON.stringify(out));
""", json.dumps(list(IDS))], cwd=ROOT, capture_output=True, text=True)
if sp.returncode: sys.exit(sp.stderr)
spoken = json.loads(sp.stdout)
mp = ROOT / "assets/voice/manifest.json"; man = json.loads(mp.read_text())
def dur(f):
    return round(float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(f)], capture_output=True, text=True).stdout.strip()), 2)
async def main():
    import edge_tts
    tmp = Path("/tmp/voice-raw-rental"); tmp.mkdir(exist_ok=True)
    for id_, (rate, pitch) in IDS.items():
        for lang in ("pt", "en"):
            raw = tmp / f"{lang}-{id_}.mp3"; dest = ROOT / f"assets/voice/{lang}/{id_}.mp3"
            await edge_tts.Communicate(spoken[id_][lang], VOICES[lang], rate=rate, pitch=pitch).save(str(raw))
            r = subprocess.run(["ffmpeg", "-y", "-i", str(raw), "-ac", "1", "-ar", "24000", "-b:a", "48k", "-codec:a", "libmp3lame", str(dest)], capture_output=True, text=True)
            if r.returncode: sys.exit(r.stderr[-400:])
            subprocess.run([sys.executable, str(ROOT / "tools/voice-master.py"), f"--file={lang}/{id_}"], check=True, stdout=subprocess.DEVNULL)
            raw.unlink(missing_ok=True); print("made", dest.relative_to(ROOT), dur(dest), flush=True)
        for L in man["lines"]:
            if L["id"] == id_: L["en"] = spoken[id_]["en"]; L["pt"] = spoken[id_]["pt"]
asyncio.run(main())
mp.write_text(json.dumps(man, ensure_ascii=False, indent=2) + "\n")
print(json.dumps({i: {"en": dur(ROOT / f"assets/voice/en/{i}.mp3"), "pt": dur(ROOT / f"assets/voice/pt/{i}.mp3")} for i in IDS if i.startswith("story")}))
