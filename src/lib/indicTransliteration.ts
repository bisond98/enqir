/**
 * Lightweight Latin-to-Indic transliteration for status-poster text.
 * English spellings are converted phonetically; already-native text is kept.
 */

export type PosterLang =
  | 'en' | 'hi' | 'te' | 'ta' | 'kn' | 'ml' | 'mr' | 'gu'
  | 'bn' | 'or' | 'pa' | 'as' | 'ne' | 'kok' | 'mni' | 'ur';

type VowelKey = 'a' | 'aa' | 'i' | 'ii' | 'u' | 'uu' | 'e' | 'ai' | 'o' | 'au';
type ConsKey =
  | 'k' | 'kh' | 'g' | 'gh' | 'ng' | 'ch' | 'chh' | 'j' | 'jh' | 'ny'
  | 't' | 'th' | 'd' | 'dh' | 'n' | 'p' | 'ph' | 'b' | 'bh' | 'm'
  | 'y' | 'r' | 'l' | 'lla' | 'v' | 'sh' | 'ss' | 's' | 'h' | 'ks';

interface ScriptDef {
  independent: Record<VowelKey, string>;
  signs: Record<VowelKey, string>;
  consonants: Record<ConsKey, string>;
  virama: string;
  anusvara: string;
}

const cp = (code: number) => String.fromCharCode(code);

const vowelKeys: VowelKey[] = ['a', 'aa', 'i', 'ii', 'u', 'uu', 'e', 'ai', 'o', 'au'];
const consOffsets: Record<ConsKey, number> = {
  k: 0x15, kh: 0x16, g: 0x17, gh: 0x18, ng: 0x19, ch: 0x1A, chh: 0x1B,
  j: 0x1C, jh: 0x1D, ny: 0x1E, t: 0x1F, th: 0x20, d: 0x21, dh: 0x22,
  n: 0x23, p: 0x2A, ph: 0x2B, b: 0x2C, bh: 0x2D, m: 0x2E, y: 0x2F,
  r: 0x30, l: 0x32, lla: 0x33, v: 0x35, sh: 0x36, ss: 0x37, s: 0x38,
  h: 0x39, ks: -1,
};

function makeScript(
  base: number,
  offsets: {
    independent?: Partial<Record<VowelKey, number>>;
    signs?: Partial<Record<VowelKey, number>>;
    virama?: number;
    anusvara?: number;
    tamil?: boolean;
  } = {}
): ScriptDef {
  const independent: Record<VowelKey, string> = {
    a: cp(base + 0x05), aa: cp(base + 0x06), i: cp(base + 0x07), ii: cp(base + 0x08),
    u: cp(base + 0x09), uu: cp(base + 0x0A), e: cp(base + 0x0F), ai: cp(base + 0x10),
    o: cp(base + 0x13), au: cp(base + 0x14),
    ...Object.fromEntries(
      Object.entries(offsets.independent || {}).map(([key, value]) => [key, cp(base + value)])
    ),
  } as Record<VowelKey, string>;

  const signs: Record<VowelKey, string> = {
    a: '', aa: cp(base + 0x3E), i: cp(base + 0x3F), ii: cp(base + 0x40),
    u: cp(base + 0x41), uu: cp(base + 0x42), e: cp(base + 0x47), ai: cp(base + 0x48),
    o: cp(base + 0x4B), au: cp(base + 0x4C),
    ...Object.fromEntries(
      Object.entries(offsets.signs || {}).map(([key, value]) => [key, value ? cp(base + value) : ''])
    ),
  } as Record<VowelKey, string>;

  const consonants = Object.fromEntries(
    (Object.entries(consOffsets) as [ConsKey, number][]).map(([key, offset]) => [
      key,
      offset < 0 ? '' : cp(base + offset),
    ])
  ) as Record<ConsKey, string>;

  const virama = cp(base + (offsets.virama ?? 0x4D));
  const anusvara = cp(base + (offsets.anusvara ?? 0x02));

  if (offsets.tamil) {
    const tamil: Record<ConsKey, string> = {
      k: 'க', kh: 'க', g: 'க', gh: 'க', ng: 'ங',
      ch: 'ச', chh: 'ச', j: 'ஜ', jh: 'ஜ', ny: 'ஞ',
      t: 'ட', th: 'ட', d: 'ட', dh: 'ட', n: 'ந',
      p: 'ப', ph: 'ப', b: 'ப', bh: 'ப', m: 'ம',
      y: 'ய', r: 'ர', l: 'ல', lla: 'ள', v: 'வ',
      sh: 'ஷ', ss: 'ஷ', s: 'ஸ', h: 'ஹ',
      ks: 'க' + 'ஷ',
    };
    return { independent, signs, consonants: tamil, virama: '்', anusvara: 'ஂ' };
  }
  return { independent, signs, consonants, virama, anusvara };
}

const SCRIPTS: Record<string, ScriptDef> = {
  devanagari: makeScript(0x0900),
  bengali: makeScript(0x0980),
  gurmukhi: makeScript(0x0A00),
  gujarati: makeScript(0x0A80),
  odia: makeScript(0x0B00),
  tamil: makeScript(0x0B80, {
    independent: { e: 0x0E, ai: 0x10, o: 0x12, au: 0x14 },
    signs: { e: 0x46, ai: 0x48, o: 0x4A, au: 0x4C },
    tamil: true,
  }),
  telugu: makeScript(0x0C00, {
    independent: { e: 0x0E, ai: 0x10, o: 0x12, au: 0x14 },
    signs: { e: 0x46, ai: 0x48, o: 0x4A, au: 0x4C },
  }),
  kannada: makeScript(0x0C80, {
    independent: { e: 0x0E, ai: 0x10, o: 0x12, au: 0x14 },
    signs: { e: 0x46, ai: 0x48, o: 0x4A, au: 0x4C },
  }),
  malayalam: makeScript(0x0D00, {
    independent: { e: 0x0E, ai: 0x10, o: 0x12, au: 0x14 },
    signs: { e: 0x46, ai: 0x48, o: 0x4A, au: 0x4C },
  }),
};

const SCRIPT_BY_LANG: Partial<Record<PosterLang, string>> = {
  hi: 'devanagari', mr: 'devanagari', ne: 'devanagari', kok: 'devanagari',
  bn: 'bengali', as: 'bengali', mni: 'bengali',
  gu: 'gujarati', or: 'odia', pa: 'gurmukhi',
  ta: 'tamil', te: 'telugu', kn: 'kannada', ml: 'malayalam',
  ur: 'urdu',
};

const VOWEL_DIGRAPHS: [string, VowelKey][] = [
  ['ai', 'ai'], ['au', 'au'], ['ea', 'ii'], ['ee', 'ii'], ['ei', 'e'],
  ['ie', 'ii'], ['oa', 'o'], ['oo', 'uu'], ['ou', 'au'], ['ow', 'o'],
  ['ue', 'u'], ['ui', 'u'],
];

const CONSONANT_DIGRAPHS: [string, ConsKey][] = [
  ['chh', 'chh'], ['ch', 'ch'], ['sh', 'sh'], ['th', 'th'], ['ph', 'ph'],
  ['kh', 'kh'], ['gh', 'gh'], ['bh', 'bh'], ['dh', 'dh'], ['jh', 'jh'],
];

const isVowelLetter = (ch: string) => 'aeiou'.includes(ch);

function matchVowel(word: string, index: number): { key: VowelKey; length: number } | null {
  const ch = word[index];
  if (!ch || !isVowelLetter(ch)) return null;
  for (const [digraph, key] of VOWEL_DIGRAPHS) {
    if (word.startsWith(digraph, index)) {
      return { key, length: digraph.length };
    }
  }
  // English long vowels before 'r' when followed by a consonant or end (car, market).
  if ((ch === 'a' || ch === 'o') && word[index + 1] === 'r') {
    const afterR = word[index + 2];
    if (!afterR || !isVowelLetter(afterR)) {
      return { key: ch === 'a' ? 'aa' : 'o', length: 1 };
    }
  }
  return { key: ch as VowelKey, length: 1 };
}

function matchConsonant(word: string, index: number): { key: ConsKey; length: number } | null {
  const ch = word[index];
  if (!ch || !/[a-z]/.test(ch) || isVowelLetter(ch)) return null;
  for (const [digraph, key] of CONSONANT_DIGRAPHS) {
    if (word.startsWith(digraph, index)) return { key, length: digraph.length };
  }
  if (ch === 'c') {
    const next = word[index + 1];
    const key: ConsKey = next && 'eiy'.includes(next) ? 's' : 'k';
    return { key, length: 1 };
  }
  const single: Record<string, ConsKey> = {
    b: 'b', d: 'd', f: 'ph', g: 'g', h: 'h', j: 'j', k: 'k', l: 'l',
    m: 'm', n: 'n', p: 'p', q: 'k', r: 'r', s: 's', t: 't', v: 'v',
    w: 'v', x: 'ks', y: 'y', z: 'j',
  };
  const key = single[ch];
  return key ? { key, length: 1 } : null;
}

function applyMagicE(word: string): string {
  if (word.length > 3 && word.endsWith('e') && /[aeiou][bcdfgklmnprstvz]e$/.test(word)) {
    const vowel = word[word.length - 3];
    const cons = word[word.length - 2];
    if (vowel === 'a' || vowel === 'i' || vowel === 'o') {
      const replacement = vowel === 'a' ? 'e' : vowel === 'i' ? 'ai' : 'o';
      return word.slice(0, -3) + replacement + cons;
    }
    return word.slice(0, -1);
  }
  return word;
}

function transliterateWord(raw: string, script: ScriptDef): string {
  let word = applyMagicE(raw.toLowerCase());
  let out = '';
  let i = 0;

  while (i < word.length) {
    const vowel = matchVowel(word, i);
    if (vowel) {
      out += script.independent[vowel.key];
      i += vowel.length;
      continue;
    }

    const consonant = matchConsonant(word, i);
    if (consonant) {
      const nextIndex = i + consonant.length;
      const nextChar = word[nextIndex];

      // Nasal before another consonant: Honda -> హోండా.
      if ((consonant.key === 'n' || consonant.key === 'm') && nextChar && !isVowelLetter(nextChar) && /[a-z]/.test(nextChar)) {
        out += script.anusvara;
        i = nextIndex;
        continue;
      }

      let base = script.consonants[consonant.key];
      if (consonant.key === 'ks' && script !== SCRIPTS.tamil) {
        base = script.consonants.k + script.virama + script.consonants.s;
      }
      out += base;
      i = nextIndex;

      const attached = matchVowel(word, i);
      if (attached) {
        out += script.signs[attached.key];
        i += attached.length;
      } else {
        out += script.virama;
      }
      continue;
    }

    out += word[i];
    i += 1;
  }
  return out;
}

function transliterateUrduWord(raw: string): string {
  const word = raw.toLowerCase();
  const map: Record<string, string> = {
    a: 'ا', b: 'ب', c: 'ک', d: 'ڈ', e: 'ے', f: 'ف', g: 'گ', h: 'ہ',
    i: 'ی', j: 'ج', k: 'ک', l: 'ل', m: 'م', n: 'ن', o: 'و', p: 'پ',
    q: 'ق', r: 'ر', s: 'س', t: 'ٹ', u: 'و', v: 'و', w: 'و', x: 'کس',
    y: 'ی', z: 'ز',
  };
  const digraphs: [string, string][] = [
    ['chh', 'چھ'], ['ch', 'چ'], ['sh', 'ش'], ['th', 'تھ'], ['ph', 'پھ'],
    ['kh', 'کھ'], ['gh', 'گھ'], ['bh', 'بھ'], ['dh', 'دھ'], ['jh', 'جھ'],
  ];
  let out = '';
  for (let i = 0; i < word.length; ) {
    const digraph = digraphs.find(([key]) => word.startsWith(key, i));
    if (digraph) {
      out += digraph[1];
      i += digraph[0].length;
    } else {
      out += map[word[i]] || word[i];
      i += 1;
    }
  }
  return out;
}

/** Convert Latin-script words in `text` to the regional script for `lang`. */
export function localizePosterText(text: string, lang: PosterLang): string {
  if (!text || lang === 'en') return text;
  // Do not touch text that already contains Indic/Urdu script.
  if (/[^\u0000-\u024F\s\d₹.,:;!?()\-–—/→%+]/.test(text)) return text;

  if (lang === 'ur') {
    return text.replace(/[A-Za-z]+/g, (word) => transliterateUrduWord(word));
  }
  const script = SCRIPTS[SCRIPT_BY_LANG[lang] || ''];
  if (!script) return text;
  return text.replace(/[A-Za-z]+/g, (word) => transliterateWord(word, script));
}
