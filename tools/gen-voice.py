#!/usr/bin/env python3
"""Generate interim narration MP3s (warm deep male, edge-tts) and assets/voice/manifest.json."""
import asyncio, json, os, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets/voice"
VOICES = {"pt": "pt-PT-DuarteNeural", "en": "en-GB-RyanNeural"}
RATE, PITCH = "-8%", "-4Hz"
CONC = 4

def dump_lines():
    js = """
import { VOICE_LINES, VOICE_META } from './js/voice-script.js';
import { HOOK_LINES } from './js/voice-data.js';
import { sanitizeSpeak, isSpeakUnsafe } from './js/voice-sanitize.js';
import fs from 'fs';
const B = JSON.parse(fs.readFileSync('data/site.bundle.json', 'utf8'));
const ROOM_LINES = Object.values(B.rooms).flatMap((r) => (r.voice || []).map((v) => ({ kind: v.intro ? 'room-intro' : 'journey-arrive', location: 'data/rooms/' + r.id + '.json', ...v })));
const seen = new Set();
const all = [...HOOK_LINES, ...VOICE_LINES, ...ROOM_LINES].filter((L) => { if (seen.has(L.id)) return false; seen.add(L.id); return true; });
const lines = all.map((L) => {
  const en = sanitizeSpeak(L.en, 'en');
  const pt = sanitizeSpeak(L.pt, 'pt');
  const bad = [['en', en], ['pt', pt]].filter(([, t]) => isSpeakUnsafe(t));
  if (bad.length) throw new Error('unsafe spoken text for ' + L.id + ': ' + bad.map((x) => x[0] + '=' + x[1]).join(' | '));
  return { ...L, en, pt, enSrc: L.en, ptSrc: L.pt };
});
process.stdout.write(JSON.stringify({ meta: VOICE_META, lines }));
"""
    r = subprocess.run(["node", "--input-type=module", "-e", js], cwd=ROOT, capture_output=True, text=True)
    if r.returncode != 0:
        sys.stderr.write(r.stderr)
        sys.exit("failed to dump voice lines")
    return json.loads(r.stdout)

async def synth(edge_tts, text, voice, raw_path):
    comm = edge_tts.Communicate(text, voice, rate=RATE, pitch=PITCH)
    await comm.save(str(raw_path))

def transcode(raw, dest):
    dest.parent.mkdir(parents=True, exist_ok=True)
    r = subprocess.run(
        ["ffmpeg", "-y", "-i", str(raw), "-ac", "1", "-ar", "24000", "-b:a", "48k", "-codec:a", "libmp3lame", str(dest)],
        stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True,
    )
    if r.returncode != 0:
        raise RuntimeError(r.stderr[-400:])
    raw.unlink(missing_ok=True)

async def main():
    import edge_tts
    global OLD_TEXT
    OLD_TEXT = {}
    old_path = OUT / "manifest.json"
    if old_path.exists():
        try:
            prev = json.loads(old_path.read_text())
            for L in prev.get("lines", []):
                OLD_TEXT[(L["id"], "en")] = L.get("en")
                OLD_TEXT[(L["id"], "pt")] = L.get("pt")
        except Exception:
            OLD_TEXT = {}
    data = dump_lines()
    lines = data["lines"]
    print(f"lines: {len(lines)}  files: {len(lines)*2}", flush=True)
    tmp = Path("/tmp/voice-raw")
    tmp.mkdir(exist_ok=True)
    jobs = []
    for L in lines:
        for lang in ("pt", "en"):
            dest = OUT / lang / f"{L['id']}.mp3"
            raw = tmp / f"{lang}-{L['id']}.mp3"
            jobs.append((L["id"], lang, L[lang], dest, raw))

    sem = asyncio.Semaphore(CONC)
    done = 0
    failed = []
    async def one(job):
        nonlocal done
        ident, lang, text, dest, raw = job
        async with sem:
            prev = OLD_TEXT.get((ident, lang))
            if dest.exists() and dest.stat().st_size > 800 and "--force" not in sys.argv and prev == text:
                done += 1
                return
            try:
                await synth(edge_tts, text, VOICES[lang], raw)
                transcode(raw, dest)
                subprocess.run([sys.executable, str(ROOT / 'tools/voice-master.py'), f'--file={lang}/{ident}'], check=True, stdout=subprocess.DEVNULL)   # v0.8.9: same master as every interim file
            except Exception as e:
                failed.append((ident, lang, str(e)))
                print("FAIL", ident, lang, e, flush=True)
            done += 1
            if done % 10 == 0 or done == len(jobs):
                print(f"  {done}/{len(jobs)}", flush=True)

    await asyncio.gather(*[one(j) for j in jobs])

    manifest = {
        "version": json.loads((ROOT / "version.json").read_text())["version"],
        "engine": "edge-tts",
        "voices": VOICES,
        "rate": RATE,
        "pitch": PITCH,
        "format": "mp3 96kbps mono 48kHz (mastered, v0.8.9)",
        "sanitized": True,
        "replace": "To use Tom's own recording, save it as assets/voice/tom/<lang>/<id>.mp3 (same id). The plaza prefers that path automatically; no code change.",
        "note": "The counter line (d365-card-02-counter) was generated on 4 Dec 2026 ('Starts in 7 days'). Other 365 figures match the public snapshot. Station aim text after the Portuguese status line is the official English aim (the source site has no PT translation).",
        "lines": [],
    }
    for L in lines:
        manifest["lines"].append({
            "id": L["id"],
            "location": L["location"],
            "en": L["en"],
            "pt": L["pt"],
            "files": {
                "en": f"assets/voice/en/{L['id']}.mp3",
                "pt": f"assets/voice/pt/{L['id']}.mp3",
            },
            "tom": {
                "en": f"assets/voice/tom/en/{L['id']}.mp3",
                "pt": f"assets/voice/tom/pt/{L['id']}.mp3",
            },
        })
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    print("wrote", OUT / "manifest.json", "lines", len(lines), "failed", len(failed))
    if failed:
        sys.exit(1)

if __name__ == "__main__":
    asyncio.run(main())
