#!/usr/bin/env python3
"""Interim narration for NEW story/intro ids only (never touches existing files or ids).
usage: /tmp/ttsvenv/bin/python tools/gen-story-voice.py data/rooms/workshop.json solarStory voice [--force]
Voices pt-PT-DuarteNeural / en-GB-RyanNeural at -15% / -4Hz (same as the hall story lines). Adds manifest lines,
writes audioSec {en,pt} back into the room JSON for story captions (so setTiming can follow the voice)."""
import asyncio, json, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
VOICES = {"pt": "pt-PT-DuarteNeural", "en": "en-GB-RyanNeural"}
RATE, PITCH = "-15%", "-4Hz"
args = [a for a in sys.argv[1:] if not a.startswith("--")]
room_path, keys = ROOT / args[0], args[1:]
force = "--force" in sys.argv
room = json.loads(room_path.read_text())
manifest_path = ROOT / "assets/voice/manifest.json"
manifest = json.loads(manifest_path.read_text())
have = {L["id"]: L for L in manifest["lines"]}
lines = [(k, L) for k in keys for L in room.get(k, [])]
san = subprocess.run(["node", "--input-type=module", "-e", """
import { sanitizeSpeak } from './js/voice-sanitize.js';
const L = JSON.parse(process.argv[1]); console.log(JSON.stringify(L.map((x) => ({ en: sanitizeSpeak(x.en, 'en'), pt: sanitizeSpeak(x.pt, 'pt') }))));
""", json.dumps([L for _, L in lines])], cwd=ROOT, capture_output=True, text=True)
if san.returncode: sys.exit(san.stderr)
spoken = json.loads(san.stdout)

async def main():
    import edge_tts
    tmp = Path("/tmp/voice-raw"); tmp.mkdir(exist_ok=True)
    for (key, L), sp in zip(lines, spoken):
        for lang in ("pt", "en"):
            dest = ROOT / f"assets/voice/{lang}/{L['id']}.mp3"
            if dest.exists() and dest.stat().st_size > 800 and not force: continue
            raw = tmp / f"{lang}-{L['id']}.mp3"
            await edge_tts.Communicate(sp[lang], VOICES[lang], rate=RATE, pitch=PITCH).save(str(raw))
            dest.parent.mkdir(parents=True, exist_ok=True)
            r = subprocess.run(["ffmpeg", "-y", "-i", str(raw), "-ac", "1", "-ar", "24000", "-b:a", "48k", "-codec:a", "libmp3lame", str(dest)], capture_output=True, text=True)
            if r.returncode: sys.exit(r.stderr[-400:])
            subprocess.run([sys.executable, str(ROOT / "tools/voice-master.py"), f"--file={lang}/{L['id']}"], check=True, stdout=subprocess.DEVNULL)   # v0.8.9: same master as every other interim file
            raw.unlink(missing_ok=True); print("made", dest.relative_to(ROOT), flush=True)
        if L["id"] not in have:
            manifest["lines"].append({"id": L["id"], "location": f"data/rooms/{room['id']}.json", "en": sp["en"], "pt": sp["pt"],
                "files": {"en": f"assets/voice/en/{L['id']}.mp3", "pt": f"assets/voice/pt/{L['id']}.mp3"},
                "tom": {"en": f"assets/voice/tom/en/{L['id']}.mp3", "pt": f"assets/voice/tom/pt/{L['id']}.mp3"}, "rate": RATE})
        if "t" in L:   # story caption: record clip lengths
            def dur(lang):
                o = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(ROOT / f"assets/voice/{lang}/{L['id']}.mp3")], capture_output=True, text=True).stdout.strip()
                return round(float(o), 2)
            L["audioSec"] = {"en": dur("en"), "pt": dur("pt")}
asyncio.run(main())
manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
room_path.write_text(json.dumps(room, ensure_ascii=False, indent=2) + "\n")
print("done", len(lines), "lines")
