// Fail if any catalogue spoken text still contains template, markup, CSS or similar leftovers.
import { readFileSync } from 'fs';
import { VOICE_LINES } from '../js/voice-script.js';
import { sanitizeSpeak, isSpeakUnsafe, UNSAFE_SPEAK } from '../js/voice-sanitize.js';

const man = JSON.parse(readFileSync(new URL('../assets/voice/manifest.json', import.meta.url), 'utf8'));
let bad = 0;
const check = (id, lang, text, where) => {
  if (isSpeakUnsafe(text) || UNSAFE_SPEAK.test(text)) {
    console.log('FAIL', where, id, lang, text);
    bad++;
  }
};
for (const L of VOICE_LINES) {
  for (const lang of ['en', 'pt']) {
    const spoken = sanitizeSpeak(L[lang], lang);
    check(L.id, lang, L[lang], 'source-raw-allowed'); // raw source may have digits; only spoken form is audited hard
    check(L.id, lang, spoken, 'sanitized');
  }
}
for (const L of man.lines) {
  for (const lang of ['en', 'pt']) check(L.id, lang, L[lang], 'manifest');
}
// Manifest must be the sanitized spoken form
for (const L of man.lines) {
  const src = VOICE_LINES.find((x) => x.id === L.id);
  if (!src) { console.log('FAIL manifest-unknown-id', L.id); bad++; continue; }
  if (L.en !== sanitizeSpeak(src.en, 'en') || L.pt !== sanitizeSpeak(src.pt, 'pt')) {
    console.log('FAIL manifest-not-sanitized', L.id);
    bad++;
  }
}
if (bad) { console.log(`RESULT fail ${bad}`); process.exit(1); }
console.log(`RESULT pass ${man.lines.length} manifest lines, ${VOICE_LINES.length} script lines`);
