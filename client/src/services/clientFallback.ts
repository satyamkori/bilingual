import { getLanguageByCode } from '../data/languages';
import type {
  DetectResponse,
  HealthResponse,
  TranscribeResponse,
  TranslateResponse,
} from '../types/translator';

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
    words: /\b(bonjour|merci|comment|allez|vous|je|suis|avec|pour|dans|une|les|des|est|très|bien|oui|non)\b/i,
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
    words: /\b(ciao|grazie|buongiorno|buonasera|come|stai|bene|sono|con|per|una|che|non|molto|prego)\b/i,
  },
  {
    code: 'en',
    chars: /$^/,
    words: /\b(the|and|is|are|have|hello|hi|thank|thanks|how|what|where|when|this|that|with|from|for|you|please)\b/i,
  },
];

export function clientDetectLanguage(text: string): DetectResponse {
  const sample = (text || '').trim();
  if (!sample) return { code: 'auto', name: 'Auto-Detect', confidence: 0 };

  for (const rule of SCRIPT_RULES) {
    if (rule.regex.test(sample)) {
      if (rule.code === 'ar' && /[پچژگک]/.test(sample)) {
        return { code: 'fa', name: getLanguageByCode('fa').name, confidence: 0.88 };
      }
      if (rule.code === 'ar' && /[ٹڈڑںے]/.test(sample)) {
        return { code: 'ur', name: getLanguageByCode('ur').name, confidence: 0.9 };
      }
      if (rule.code === 'ru' && /[іїєґ]/i.test(sample)) {
        return { code: 'uk', name: getLanguageByCode('uk').name, confidence: 0.93 };
      }
      return { code: rule.code, name: getLanguageByCode(rule.code).name, confidence: rule.confidence };
    }
  }

  let best = { code: 'en', score: 0 };
  for (const sig of LATIN_SIGNATURES) {
    let score = 0;
    const charMatches = sample.match(new RegExp(sig.chars.source, sig.chars.flags + 'g'));
    if (charMatches) score += charMatches.length * 3;
    const wordMatches = sample.match(new RegExp(sig.words.source, sig.words.flags + 'g'));
    if (wordMatches) score += wordMatches.length * 4;
    if (score > best.score) best = { code: sig.code, score };
  }

  const confidence = best.score >= 8 ? 0.92 : best.score >= 4 ? 0.8 : 0.65;
  return { code: best.code, name: getLanguageByCode(best.code).name, confidence };
}

function toExternalLangCode(code: string): string {
  if (code === 'zh') return 'zh-CN';
  if (code === 'tl') return 'fil';
  return code;
}

function fromExternalLangCode(code?: string): string {
  if (!code) return 'en';
  if (code.toLowerCase() === 'zh-cn') return 'zh';
  if (code.toLowerCase() === 'fil') return 'tl';
  return code;
}

export function clientHealth(): HealthResponse {
  return {
    ok: true,
    providers: { gemini: false, openai: false, googleTranslate: false },
    mode: 'live',
    languagesSupported: 59,
  };
}

export async function clientTranslateText(
  text: string,
  sourceLang: string,
  targetLang: string,
): Promise<TranslateResponse> {
  const targetMeta = getLanguageByCode(targetLang);
  const sl = sourceLang === 'auto' ? 'auto' : toExternalLangCode(sourceLang);
  const tl = toExternalLangCode(targetLang);

  // 1. Primary keyless live translation
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const segments = Array.isArray(data?.[0]) ? data[0] : [];
      const translatedText = segments
        .map((seg: unknown) => (Array.isArray(seg) ? String(seg[0] || '') : ''))
        .join('')
        .trim();

      if (translatedText) {
        const detectedCode = sourceLang === 'auto'
          ? fromExternalLangCode(data?.[2] || clientDetectLanguage(text).code)
          : sourceLang;
        return {
          translatedText,
          detectedSourceLang: detectedCode,
          detectedSourceName: getLanguageByCode(detectedCode).name,
          targetLang,
          targetName: targetMeta.name,
          provider: 'live-translate',
          isFallback: false,
        };
      }
    }
  } catch {
    // Try secondary endpoint
  }

  // 2. Secondary MyMemory live translation
  const detected = sourceLang === 'auto' ? clientDetectLanguage(text) : { code: sourceLang, name: getLanguageByCode(sourceLang).name };
  const srcExt = toExternalLangCode(detected.code);
  if (srcExt === tl) {
    return {
      translatedText: text,
      detectedSourceLang: detected.code,
      detectedSourceName: detected.name,
      targetLang,
      targetName: targetMeta.name,
      provider: 'live-translate',
      isFallback: false,
    };
  }

  const mmUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(`${srcExt}|${tl}`)}`;
  const mmRes = await fetch(mmUrl);
  if (mmRes.ok) {
    const mmData = await mmRes.json();
    const translatedText = String(mmData?.responseData?.translatedText || '').trim();
    if (translatedText && mmData?.responseStatus !== 403) {
      return {
        translatedText,
        detectedSourceLang: detected.code,
        detectedSourceName: detected.name,
        targetLang,
        targetName: targetMeta.name,
        provider: 'mymemory',
        isFallback: false,
      };
    }
  }

  throw new Error('Unable to reach live translation service. Please check your internet connection.');
}

const DEMO_TRANSCRIPTS: Record<string, string> = {
  en: 'Welcome to our multilingual translator application.',
  es: 'Hola, ¿cómo estás? Bienvenido a nuestra aplicación de traducción multilingüe.',
  fr: 'Bonjour, comment allez-vous ? Bienvenue dans notre application de traduction multilingue.',
  de: 'Hallo, wie geht es dir? Willkommen in unserer mehrsprachigen Übersetzungsanwendung.',
  hi: 'नमस्ते, आप कैसे हैं?',
  ja: 'こんにちは、お元気ですか？',
};

export function clientTranscribeAudio(params: {
  fileName?: string;
  sourceLang: string;
  clientTranscript?: string;
}): TranscribeResponse {
  const cleaned = (params.clientTranscript || '').trim();
  if (cleaned) {
    const detected = params.sourceLang !== 'auto'
      ? { code: params.sourceLang, name: getLanguageByCode(params.sourceLang).name }
      : clientDetectLanguage(cleaned);
    return {
      transcript: cleaned,
      detectedSourceLang: detected.code,
      detectedSourceName: detected.name,
      provider: 'web-speech',
      isFallback: false,
    };
  }

  const code = params.sourceLang !== 'auto' ? params.sourceLang : 'es';
  const transcript = DEMO_TRANSCRIPTS[code] || DEMO_TRANSCRIPTS.en;
  const detected = params.sourceLang !== 'auto'
    ? { code: params.sourceLang, name: getLanguageByCode(params.sourceLang).name }
    : clientDetectLanguage(transcript);

  return {
    transcript,
    detectedSourceLang: detected.code,
    detectedSourceName: detected.name,
    provider: 'fallback',
    isFallback: true,
    note: `Static preview mode: live microphone speech uses browser Web Speech API; uploaded file "${params.fileName || 'audio'}" uses a demo transcript without a backend Whisper/Gemini server.`,
  };
}
