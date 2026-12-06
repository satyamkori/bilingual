export const LANGUAGE_NAMES = {
  auto: 'Auto-Detect',
  en: 'English',
  es: 'Spanish',
  fr: 'French',
  de: 'German',
  it: 'Italian',
  pt: 'Portuguese',
  ru: 'Russian',
  ja: 'Japanese',
  ko: 'Korean',
  zh: 'Chinese (Simplified)',
  'zh-TW': 'Chinese (Traditional)',
  ar: 'Arabic',
  hi: 'Hindi',
  bn: 'Bengali',
  pa: 'Punjabi',
  ta: 'Tamil',
  te: 'Telugu',
  mr: 'Marathi',
  ur: 'Urdu',
  tr: 'Turkish',
  nl: 'Dutch',
  pl: 'Polish',
  sv: 'Swedish',
  da: 'Danish',
  no: 'Norwegian',
  fi: 'Finnish',
  el: 'Greek',
  he: 'Hebrew',
  th: 'Thai',
  vi: 'Vietnamese',
  id: 'Indonesian',
  ms: 'Malay',
  uk: 'Ukrainian',
  cs: 'Czech',
  ro: 'Romanian',
  hu: 'Hungarian',
  sk: 'Slovak',
  bg: 'Bulgarian',
  hr: 'Croatian',
  sr: 'Serbian',
  sl: 'Slovenian',
  lt: 'Lithuanian',
  lv: 'Latvian',
  et: 'Estonian',
  fa: 'Persian',
  sw: 'Swahili',
  af: 'Afrikaans',
  ca: 'Catalan',
  eu: 'Basque',
  gl: 'Galician',
  is: 'Icelandic',
  ga: 'Irish',
  cy: 'Welsh',
  tl: 'Filipino (Tagalog)',
  ne: 'Nepali',
  si: 'Sinhala',
  km: 'Khmer',
  lo: 'Lao',
  my: 'Myanmar (Burmese)',
};

const SCRIPT_RULES = [
  { regex: /[\u3040-\u309F\u30A0-\u30FF]/, code: 'ja', confidence: 0.98 },
  { regex: /[\uAC00-\uD7AF\u1100-\u11FF]/, code: 'ko', confidence: 0.98 },
  { regex: /[\u4E00-\u9FFF]/, code: 'zh', confidence: 0.93 },
  { regex: /[\u0900-\u097F]/, code: 'hi', confidence: 0.95 },
  { regex: /[\u0980-\u09FF]/, code: 'bn', confidence: 0.97 },
  { regex: /[\u0B80-\u0BFF]/, code: 'ta', confidence: 0.97 },
  { regex: /[\u0C00-\u0C7F]/, code: 'te', confidence: 0.97 },
  { regex: /[\u0A00-\u0A7F]/, code: 'pa', confidence: 0.97 },
  { regex: /[\u0E00-\u0E7F]/, code: 'th', confidence: 0.98 },
  { regex: /[\u0590-\u05FF]/, code: 'he', confidence: 0.97 },
  { regex: /[\u0370-\u03FF]/, code: 'el', confidence: 0.97 },
  { regex: /[\u0600-\u06FF]/, code: 'ar', confidence: 0.9 },
  { regex: /[\u0400-\u04FF]/, code: 'ru', confidence: 0.88 },
];

const LATIN_SIGNATURES = [
  {
    code: 'vi',
    chars: /[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/i,
    words: /\b(xin|chào|cảm|ơn|tôi|bạn|không|có|là|của|và)\b/i,
  },
  {
    code: 'es',
    chars: /[¿¡ñ]/i,
    words: /\b(hola|gracias|buenos|días|tardes|noches|cómo|estás|qué|por|para|con|una|los|las|pero|muy|tengo|quiero)\b/i,
  },
  {
    code: 'fr',
    chars: /[çœæ]/i,
    words: /\b(bonjour|merci|comment|allez|vous|je|suis|avec|pour|dans|une|les|des|est|très|bien|aujourd|oui|non)\b/i,
  },
  {
    code: 'de',
    chars: /[ß]/,
    words: /\b(hallo|danke|guten|morgen|tag|abend|wie|geht|ich|bin|und|der|die|das|ist|nicht|mit|für|auf|bitte)\b/i,
  },
  {
    code: 'pt',
    chars: /[ãõ]/i,
    words: /\b(olá|obrigado|obrigada|bom|dia|tudo|bem|como|você|está|não|sim|para|com|uma|muito|por|favor)\b/i,
  },
  {
    code: 'it',
    chars: /[ìòù]/i,
    words: /\b(ciao|grazie|buongiorno|buonasera|come|stai|bene|sono|con|per|una|che|non|molto|prego|amore|questo)\b/i,
  },
  {
    code: 'tr',
    chars: /[ğışçöü]/i,
    words: /\b(merhaba|teşekkürler|nasılsın|iyiyim|günaydın|evet|hayır|lütfen|bir|çok|güzel)\b/i,
  },
  {
    code: 'pl',
    chars: /[ąćęłńóśźż]/i,
    words: /\b(cześć|dziękuję|dzień|dobry|jak|się|masz|tak|nie|proszę|bardzo|jest)\b/i,
  },
  {
    code: 'nl',
    chars: /\b(ij|aa|ee|oo|uu)/i,
    words: /\b(hallo|dank|goedemorgen|hoe|gaat|het|met|jou|ik|ben|een|van|het|niet|alsjeblieft)\b/i,
  },
  {
    code: 'id',
    chars: /$^/,
    words: /\b(halo|selamat|pagi|terima|kasih|apa|kabar|saya|baik|tidak|iya|tolong)\b/i,
  },
  {
    code: 'en',
    chars: /$^/,
    words: /\b(the|and|is|are|was|were|have|has|will|would|hello|hi|thank|thanks|how|what|where|when|this|that|with|from|for|you|please)\b/i,
  },
];

export function detectLanguage(text) {
  const sample = (text || '').trim();
  if (!sample) {
    return { code: 'en', name: LANGUAGE_NAMES.en, confidence: 0.5 };
  }

  for (const rule of SCRIPT_RULES) {
    if (rule.regex.test(sample)) {
      if (rule.code === 'ar' && /[پچژگک]/.test(sample)) {
        return { code: 'fa', name: LANGUAGE_NAMES.fa, confidence: 0.88 };
      }
      if (rule.code === 'ar' && /[ٹڈڑںے]/.test(sample)) {
        return { code: 'ur', name: LANGUAGE_NAMES.ur, confidence: 0.9 };
      }
      if (rule.code === 'ru' && /[іїєґ]/i.test(sample)) {
        return { code: 'uk', name: LANGUAGE_NAMES.uk, confidence: 0.93 };
      }
      return {
        code: rule.code,
        name: LANGUAGE_NAMES[rule.code] || rule.code,
        confidence: rule.confidence,
      };
    }
  }

  let best = { code: 'en', score: 0 };
  for (const sig of LATIN_SIGNATURES) {
    let score = 0;
    const charMatches = sample.match(new RegExp(sig.chars.source, sig.chars.flags + 'g'));
    if (charMatches) score += charMatches.length * 3;
    const wordMatches = sample.match(new RegExp(sig.words.source, sig.words.flags + 'g'));
    if (wordMatches) score += wordMatches.length * 4;
    if (score > best.score) {
      best = { code: sig.code, score };
    }
  }

  const confidence = best.score >= 8 ? 0.92 : best.score >= 4 ? 0.8 : 0.65;
  return {
    code: best.code,
    name: LANGUAGE_NAMES[best.code] || 'English',
    confidence,
  };
}
