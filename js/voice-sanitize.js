// Shared spoken-text sanitizer: used by TTS generation and the speechSynthesis fallback.
// Strips markup, leftover templates, CSS and URLs, and turns numbers and units into natural words.
// EN is the source form; PT follows the existing PT-DRAFT wording.

const EN_ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const PT_ONES = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'];
const PT_TEENS = ['dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezasseis', 'dezassete', 'dezoito', 'dezenove'];
const PT_TENS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const PT_HUND = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
const EN_ORD = { 1: 'first', 2: 'second', 3: 'third', 4: 'fourth', 5: 'fifth', 6: 'sixth', 7: 'seventh', 8: 'eighth', 9: 'ninth', 10: 'tenth', 11: 'eleventh', 12: 'twelfth', 13: 'thirteenth', 21: 'twenty-first', 22: 'twenty-second', 23: 'twenty-third', 31: 'thirty-first' };
const PT_ORD = { 1: 'um', 2: 'dois', 3: 'três', 4: 'quatro', 5: 'cinco', 6: 'seis', 7: 'sete', 8: 'oito', 9: 'nove', 10: 'dez', 11: 'onze', 12: 'doze', 13: 'treze', 21: 'vinte e um', 22: 'vinte e dois', 23: 'vinte e três', 31: 'trinta e um' };

export const UNSAFE_SPEAK = /[\$\{\}<>]|`|\.c\b|\bpx\b|(?:class|style|id)\s*=|https?:\/\/|\$\{|[A-Z]\.[A-Za-z]/;

export function isSpeakUnsafe(text) { return UNSAFE_SPEAK.test(String(text || '')); }

function enCard(n) {
  n = Math.round(Number(n));
  if (n < 0) return 'minus ' + enCard(-n);
  if (n < 20) return EN_ONES[n];
  if (n < 100) return EN_TENS[Math.floor(n / 10)] + (n % 10 ? '-' + EN_ONES[n % 10] : '');
  if (n < 1000) {
    const h = Math.floor(n / 100), r = n % 100;
    return EN_ONES[h] + ' hundred' + (r ? ' and ' + enCard(r) : '');
  }
  if (n < 10000) {
    const th = Math.floor(n / 1000), r = n % 1000;
    return enCard(th) + ' thousand' + (r ? (r < 100 ? ' and ' : ' ') + enCard(r) : '');
  }
  return String(n);
}

function ptCard(n) {
  n = Math.round(Number(n));
  if (n < 0) return 'menos ' + ptCard(-n);
  if (n === 0) return 'zero';
  if (n === 100) return 'cem';
  if (n < 10) return PT_ONES[n];
  if (n < 20) return PT_TEENS[n - 10];
  if (n < 100) return PT_TENS[Math.floor(n / 10)] + (n % 10 ? ' e ' + PT_ONES[n % 10] : '');
  if (n < 1000) {
    const h = Math.floor(n / 100), r = n % 100;
    return PT_HUND[h] + (r ? ' e ' + ptCard(r) : '');
  }
  if (n < 10000) {
    const th = Math.floor(n / 1000), r = n % 1000;
    const head = th === 1 ? 'mil' : ptCard(th) + ' mil';
    return head + (r ? (r < 100 ? ' e ' : ' ') + ptCard(r) : '');
  }
  return String(n);
}

function enYear(y) {
  y = +y;
  if (y >= 2000 && y < 2100) return y === 2000 ? 'two thousand' : 'two thousand and ' + enCard(y - 2000);
  return enCard(y);
}
function ptYear(y) {
  y = +y;
  if (y >= 2000 && y < 2100) return y === 2000 ? 'dois mil' : 'dois mil e ' + ptCard(y - 2000);
  return ptCard(y);
}

function decodeEntities(s) {
  return s
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, ' and ')
    .replace(/&lt;/gi, ' ')
    .replace(/&gt;/gi, ' ')
    .replace(/&quot;|&#39;|&apos;/gi, ' ')
    .replace(/&[a-zA-Z]+;|&#\d+;/g, ' ');
}

export function sanitizeSpeak(text, lang = 'en') {
  const pt = lang === 'pt';
  let s = String(text ?? '');
  s = s.replace(/<[^>]+>/g, ' ');
  s = decodeEntities(s);
  s = s.replace(/```[\s\S]*?```/g, ' ');
  s = s.replace(/`[^`]*`/g, ' ');
  s = s.replace(/\$\{[^}]*\}/g, ' ');
  s = s.replace(/\$+/g, ' ');
  s = s.replace(/[{}]/g, ' ');
  s = s.replace(/https?:\/\/\S+/gi, ' ');
  s = s.replace(/\bwww\.\S+/gi, ' ');
  s = s.replace(/\b\d+(?:\.\d+)?px\b/gi, ' ');
  s = s.replace(/\b(?:class|style|id|href|src)\s*=\s*(['"][^'"]*['"]|[^\s>]+)/gi, ' ');
  s = s.replace(/\.[A-Za-z][A-Za-z0-9_-]{1,}/g, ' ');
  s = s.replace(/[*_#]+/g, '');
  s = s.replace(/\[\s*([^\]]+)\]\([^)]*\)/g, '$1');

  // dates before general numbers
  if (pt) {
    s = s.replace(/\b(?:O\s+)?dia\s+1\s+é\s+(\d{1,2})\s+de\s+([a-zçãé]+)\s+de\s+(\d{4})\b/gi, (_, d, mo, y) => `O dia um é ${ptCard(d)} de ${mo} de ${ptYear(y)}`);
    s = s.replace(/\b(\d{1,2})\s+de\s+([a-zçãé]+)\s+de\s+(\d{4})\b/gi, (_, d, mo, y) => `${ptCard(d)} de ${mo} de ${ptYear(y)}`);
  } else {
    s = s.replace(/\bDay\s+1\s+is\s+(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})\b/g, (_, d, mo, y) => `Day one is the ${EN_ORD[+d] || (enCard(d) + 'th')} of ${mo}, ${enYear(y)}`);
    s = s.replace(/\b(\d{1,2})\s+([A-Z][a-z]+)\s+(\d{4})\b/g, (_, d, mo, y) => `the ${EN_ORD[+d] || (enCard(d) + 'th')} of ${mo}, ${enYear(y)}`);
  }

  s = s.replace(/(\d+)\s*[–—−-]\s*(\d+)\s*°\s*C\b/gi, (_, a, b) => (
    pt ? `${ptCard(a)} a ${ptCard(b)} graus Celsius` : `${enCard(a)} to ${enCard(b)} degrees Celsius`
  ));
  s = s.replace(/(\d+)\s*°\s*C\b/gi, (_, n) => (pt ? `${ptCard(n)} graus Celsius` : `${enCard(n)} degrees Celsius`));
  s = s.replace(/(\d+)\s*kg\b/gi, (_, n) => (pt ? `${ptCard(n)} quilogramas` : `${enCard(n)} kilograms`));
  s = s.replace(/(\d+)\s*%/g, (_, n) => (pt ? `${ptCard(n)} por cento` : `${enCard(n)} percent`));
  s = s.replace(/\b3D\b/g, pt ? 'tridimensional' : 'three-dimensional');

  // remaining standalone integers (avoid already-replaced words)
  s = s.replace(/\b\d+\b/g, (n) => (pt ? ptCard(n) : enCard(n)));

  s = s.replace(/\s+/g, ' ').trim();
  s = s.replace(/\s+([,.;:!?])/g, '$1');
  return s;
}
