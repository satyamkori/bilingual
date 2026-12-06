import { detectLanguage, LANGUAGE_NAMES } from './languageDetect.js';

/**
 * Curated offline phrase & vocabulary lexicon for instant fallback translation
 * when external API keys (Gemini / OpenAI / Google Translate) are not configured.
 */
const PHRASEBOOK = [
  {
    en: 'hello',
    es: 'hola',
    fr: 'bonjour',
    de: 'hallo',
    it: 'ciao',
    pt: 'olá',
    ja: 'こんにちは',
    ko: '안녕하세요',
    zh: '你好',
    hi: 'नमस्ते',
    ar: 'مرحبا',
    ru: 'привет',
    nl: 'hallo',
    tr: 'merhaba',
    pl: 'cześć',
    vi: 'xin chào',
  },
  {
    en: 'hello, how are you?',
    es: 'Hola, ¿cómo estás?',
    fr: 'Bonjour, comment allez-vous ?',
    de: 'Hallo, wie geht es dir?',
    it: 'Ciao, come stai?',
    pt: 'Olá, como você está?',
    ja: 'こんにちは、お元気ですか？',
    ko: '안녕하세요, 잘 지내세요?',
    zh: '你好，你好吗？',
    hi: 'नमस्ते, आप कैसे हैं?',
    ar: 'مرحباً، كيف حالك؟',
    ru: 'Привет, как дела?',
    nl: 'Hallo, hoe gaat het met je?',
    tr: 'Merhaba, nasılsın?',
    pl: 'Cześć, jak się masz?',
    vi: 'Xin chào, bạn khỏe không?',
  },
  {
    en: 'how are you?',
    es: '¿Cómo estás?',
    fr: 'Comment allez-vous ?',
    de: 'Wie geht es dir?',
    it: 'Come stai?',
    pt: 'Como você está?',
    ja: 'お元気ですか？',
    ko: '잘 지내세요?',
    zh: '你好吗？',
    hi: 'आप कैसे हैं?',
    ar: 'كيف حالك؟',
    ru: 'Как дела?',
  },
  {
    en: 'good morning',
    es: 'Buenos días',
    fr: 'Bonjour',
    de: 'Guten Morgen',
    it: 'Buongiorno',
    pt: 'Bom dia',
    ja: 'おはようございます',
    ko: '좋은 아침입니다',
    zh: '早上好',
    hi: 'सुप्रभात',
    ar: 'صباح الخير',
    ru: 'Доброе утро',
  },
  {
    en: 'good evening',
    es: 'Buenas noches',
    fr: 'Bonsoir',
    de: 'Guten Abend',
    it: 'Buonasera',
    pt: 'Boa noite',
    ja: 'こんばんは',
    ko: '좋은 저녁입니다',
    zh: '晚上好',
    hi: 'शुभ संध्या',
    ar: 'مساء الخير',
    ru: 'Добрый вечер',
  },
  {
    en: 'thank you',
    es: 'Gracias',
    fr: 'Merci',
    de: 'Danke',
    it: 'Grazie',
    pt: 'Obrigado',
    ja: 'ありがとうございます',
    ko: '감사합니다',
    zh: '谢谢',
    hi: 'धन्यवाद',
    ar: 'شكراً لك',
    ru: 'Спасибо',
  },
  {
    en: 'thank you very much',
    es: 'Muchas gracias',
    fr: 'Merci beaucoup',
    de: 'Vielen Dank',
    it: 'Grazie mille',
    pt: 'Muito obrigado',
    ja: 'どうもありがとうございます',
    ko: '정말 감사합니다',
    zh: '非常感谢',
    hi: 'बहुत बहुत धन्यवाद',
    ar: 'شكراً جزيلاً',
    ru: 'Большое спасибо',
  },
  {
    en: 'please',
    es: 'Por favor',
    fr: "S'il vous plaît",
    de: 'Bitte',
    it: 'Per favore',
    pt: 'Por favor',
    ja: 'お願いします',
    ko: '제발',
    zh: '请',
    hi: 'कृपया',
    ar: 'من فضلك',
    ru: 'Пожалуйста',
  },
  {
    en: 'yes',
    es: 'Sí',
    fr: 'Oui',
    de: 'Ja',
    it: 'Sì',
    pt: 'Sim',
    ja: 'はい',
    ko: '네',
    zh: '是',
    hi: 'हाँ',
    ar: 'نعم',
    ru: 'Да',
  },
  {
    en: 'no',
    es: 'No',
    fr: 'Non',
    de: 'Nein',
    it: 'No',
    pt: 'Não',
    ja: 'いいえ',
    ko: '아니요',
    zh: '不是',
    hi: 'नहीं',
    ar: 'لا',
    ru: 'Нет',
  },
  {
    en: 'i love learning languages',
    es: 'Me encanta aprender idiomas',
    fr: "J'adore apprendre les langues",
    de: 'Ich liebe es, Sprachen zu lernen',
    it: 'Amo imparare le lingue',
    pt: 'Eu amo aprender idiomas',
    ja: '言語を学ぶのが大好きです',
    ko: '언어를 배우는 것을 좋아합니다',
    zh: '我喜欢学习语言',
    hi: 'मुझे भाषाएँ सीखना पसंद है',
    ar: 'أحب تعلم اللغات',
    ru: 'Я люблю изучать языки',
  },
  {
    en: 'where is the nearest train station?',
    es: '¿Dónde está la estación de tren más cercana?',
    fr: 'Où est la gare la plus proche ?',
    de: 'Wo ist der nächste Bahnhof?',
    it: 'Dov’è la stazione ferroviaria più vicina?',
    pt: 'Onde fica a estação de trem mais próxima?',
    ja: '一番近い駅はどこですか？',
    ko: '가장 가까운 기차역이 어디인가요?',
    zh: '最近的火车站在哪里？',
    hi: 'सबसे नज़दीकी रेलवे स्टेशन कहाँ है?',
    ar: 'أين أقرب محطة قطار؟',
    ru: 'Где ближайшая железнодорожная станция?',
  },
  {
    en: 'welcome to our multilingual translator application.',
    es: 'Bienvenido a nuestra aplicación de traducción multilingüe.',
    fr: 'Bienvenue dans notre application de traduction multilingue.',
    de: 'Willkommen in unserer mehrsprachigen Übersetzungsanwendung.',
    it: 'Benvenuto nella nostra applicazione di traduzione multilingue.',
    pt: 'Bem-vindo ao nosso aplicativo de tradução multilíngue.',
    ja: '多言語翻訳アプリケーションへようこそ。',
    ko: '다국어 번역 애플리케이션에 오신 것을 환영합니다.',
    zh: '欢迎使用我们的多语言翻译应用。',
    hi: 'हमारे बहुभाषी अनुवादक एप्लिकेशन में आपका स्वागत है।',
    ar: 'مرحباً بك في تطبيق الترجمة متعدد اللغات الخاص بنا.',
    ru: 'Добро пожаловать в наше многоязычное приложение для перевода.',
  },
  {
    en: 'nice to meet you',
    es: 'Mucho gusto',
    fr: 'Enchanté',
    de: 'Schön, Sie kennenzulernen',
    it: 'Piacere di conoscerti',
    pt: 'Prazer em conhecê-lo',
    ja: 'はじめまして',
    ko: '만나서 반갑습니다',
    zh: '很高兴认识你',
    hi: 'आपसे मिलकर अच्छा लगा',
    ar: 'تشرفت بلقائك',
    ru: 'Приятно познакомиться',
  },
  {
    en: 'i am fine, thank you',
    es: 'Estoy bien, gracias',
    fr: 'Je vais bien, merci',
    de: 'Mir geht es gut, danke',
    it: 'Sto bene, grazie',
    pt: 'Estou bem, obrigado',
    ja: '元気です、ありがとうございます',
    ko: '잘 지내요, 감사합니다',
    zh: '我很好，谢谢',
    hi: 'मैं ठीक हूँ, धन्यवाद',
    ar: 'أنا بخير، شكراً لك',
    ru: 'У меня всё хорошо, спасибо',
  },
  {
    en: 'goodbye',
    es: 'Adiós',
    fr: 'Au revoir',
    de: 'Auf Wiedersehen',
    it: 'Arrivederci',
    pt: 'Tchau',
    ja: 'さようなら',
    ko: '안녕히 가세요',
    zh: '再见',
    hi: 'अलविदा',
    ar: 'مع السلامة',
    ru: 'До свидания',
  },
];

const WORD_DICTIONARY = [
  { en: 'hello', es: 'hola', fr: 'bonjour', de: 'hallo', it: 'ciao', pt: 'olá', ja: 'こんにちは', ko: '안녕', zh: '你好', hi: 'नमस्ते', ar: 'مرحبا', ru: 'привет' },
  { en: 'world', es: 'mundo', fr: 'monde', de: 'Welt', it: 'mondo', pt: 'mundo', ja: '世界', ko: '세계', zh: '世界', hi: 'दुनिया', ar: 'عالم', ru: 'мир' },
  { en: 'good', es: 'bueno', fr: 'bon', de: 'gut', it: 'buono', pt: 'bom', ja: '良い', ko: '좋은', zh: '好', hi: 'अच्छा', ar: 'جيد', ru: 'хороший' },
  { en: 'morning', es: 'mañana', fr: 'matin', de: 'Morgen', it: 'mattina', pt: 'manhã', ja: '朝', ko: '아침', zh: '早上', hi: 'सुबह', ar: 'صباح', ru: 'утро' },
  { en: 'friend', es: 'amigo', fr: 'ami', de: 'Freund', it: 'amico', pt: 'amigo', ja: '友達', ko: '친구', zh: '朋友', hi: 'दोस्त', ar: 'صديق', ru: 'друг' },
  { en: 'water', es: 'agua', fr: 'eau', de: 'Wasser', it: 'acqua', pt: 'água', ja: '水', ko: '물', zh: '水', hi: 'पानी', ar: 'ماء', ru: 'вода' },
  { en: 'food', es: 'comida', fr: 'nourriture', de: 'Essen', it: 'cibo', pt: 'comida', ja: '食べ物', ko: '음식', zh: '食物', hi: 'भोजन', ar: 'طعام', ru: 'еда' },
  { en: 'today', es: 'hoy', fr: "aujourd'hui", de: 'heute', it: 'oggi', pt: 'hoje', ja: '今日', ko: '오늘', zh: '今天', hi: 'आज', ar: 'اليوم', ru: 'сегодня' },
  { en: 'tomorrow', es: 'mañana', fr: 'demain', de: 'morgen', it: 'domani', pt: 'amanhã', ja: '明日', ko: '내일', zh: '明天', hi: 'कल', ar: 'غداً', ru: 'завтра' },
  { en: 'love', es: 'amor', fr: 'amour', de: 'Liebe', it: 'amore', pt: 'amor', ja: '愛', ko: '사랑', zh: '爱', hi: 'प्यार', ar: 'حب', ru: 'любовь' },
  { en: 'music', es: 'música', fr: 'musique', de: 'Musik', it: 'musica', pt: 'música', ja: '音楽', ko: '음악', zh: '音乐', hi: 'संगीत', ar: 'موسيقى', ru: 'музыка' },
  { en: 'welcome', es: 'bienvenido', fr: 'bienvenue', de: 'willkommen', it: 'benvenuto', pt: 'bem-vindo', ja: 'ようこそ', ko: '환영합니다', zh: '欢迎', hi: 'स्वागत', ar: 'أهلاً', ru: 'добро пожаловать' },
  { en: 'help', es: 'ayuda', fr: 'aide', de: 'Hilfe', it: 'aiuto', pt: 'ajuda', ja: '助け', ko: '도움', zh: '帮助', hi: 'मदद', ar: 'مساعدة', ru: 'помощь' },
  { en: 'language', es: 'idioma', fr: 'langue', de: 'Sprache', it: 'lingua', pt: 'idioma', ja: '言語', ko: '언어', zh: '语言', hi: 'भाषा', ar: 'لغة', ru: 'язык' },
  { en: 'translator', es: 'traductor', fr: 'traducteur', de: 'Übersetzer', it: 'traduttore', pt: 'tradutor', ja: '翻訳者', ko: '번역기', zh: '翻译器', hi: 'अनुवादक', ar: 'مترجم', ru: 'переводчик' },
  { en: 'audio', es: 'audio', fr: 'audio', de: 'Audio', it: 'audio', pt: 'áudio', ja: '音声', ko: '오디오', zh: '音频', hi: 'ऑडियो', ar: 'صوت', ru: 'аудио' },
  { en: 'text', es: 'texto', fr: 'texte', de: 'Text', it: 'testo', pt: 'texto', ja: 'テキスト', ko: '텍스트', zh: '文本', hi: 'पाठ', ar: 'نص', ru: 'текст' },
  { en: 'please', es: 'por favor', fr: "s'il vous plaît", de: 'bitte', it: 'per favore', pt: 'por favor', ja: 'お願いします', ko: '부탁합니다', zh: '请', hi: 'कृपया', ar: 'من فضلك', ru: 'пожалуйста' },
  { en: 'thanks', es: 'gracias', fr: 'merci', de: 'danke', it: 'grazie', pt: 'obrigado', ja: 'ありがとう', ko: '감사합니다', zh: '谢谢', hi: 'धन्यवाद', ar: 'شكراً', ru: 'спасибо' },
];

function normalizeKey(str) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[¡¿]/g, '')
    .replace(/\s+/g, ' ');
}

function normalizeSentenceNoPunct(str) {
  return normalizeKey(str).replace(/[.!?,;:]+$/g, '');
}

function lookupPhraseTranslation(text, sourceCode, targetCode) {
  const normFull = normalizeKey(text);
  const normPlain = normalizeSentenceNoPunct(text);

  for (const entry of PHRASEBOOK) {
    const candidates = sourceCode && entry[sourceCode]
      ? [entry[sourceCode]]
      : Object.values(entry);

    const matched = candidates.some((phrase) => {
      const pFull = normalizeKey(phrase);
      const pPlain = normalizeSentenceNoPunct(phrase);
      return pFull === normFull || pPlain === normPlain;
    });

    if (matched && entry[targetCode]) {
      return entry[targetCode];
    }
  }
  return null;
}

function translateSentenceChunks(text, sourceCode, targetCode) {
  // Split into sentences preserving punctuation
  const sentences = text.match(/[^.!?]+[.!?]*/g) || [text];
  let matchedCount = 0;

  const translatedSentences = sentences.map((rawSentence) => {
    const trimmed = rawSentence.trim();
    if (!trimmed) return '';

    const exact = lookupPhraseTranslation(trimmed, sourceCode, targetCode);
    if (exact) {
      matchedCount += 1;
      return exact;
    }

    // Word-level lookup for known vocabulary
    let wordsTranslated = 0;
    const tokens = trimmed.split(/(\s+|[,.!?;:¿¡]+)/);
    const mapped = tokens.map((token) => {
      if (!token || /^\s+$/.test(token) || /^[,.!?;:¿¡]+$/.test(token)) {
        return token;
      }
      const clean = token.toLowerCase();
      for (const wordEntry of WORD_DICTIONARY) {
        const srcVal = sourceCode && wordEntry[sourceCode];
        const isMatch = srcVal
          ? srcVal.toLowerCase() === clean
          : Object.values(wordEntry).some((v) => v.toLowerCase() === clean);
        if (isMatch && wordEntry[targetCode]) {
          wordsTranslated += 1;
          return wordEntry[targetCode];
        }
      }
      return token;
    });

    if (wordsTranslated > 0) {
      matchedCount += 1;
      return mapped.join('');
    }
    return trimmed;
  });

  return {
    text: translatedSentences.join(' ').trim(),
    hasLexiconMatch: matchedCount > 0,
  };
}

function fallbackTranslate(text, sourceLang, targetLang) {
  const detection = sourceLang === 'auto'
    ? detectLanguage(text)
    : { code: sourceLang, name: LANGUAGE_NAMES[sourceLang] || sourceLang, confidence: 1 };

  const targetName = LANGUAGE_NAMES[targetLang] || targetLang;

  if (detection.code === targetLang) {
    return {
      translatedText: text,
      detectedSourceLang: detection.code,
      detectedSourceName: detection.name,
      targetLang,
      targetName,
      provider: 'fallback',
      isFallback: true,
    };
  }

  const chunkResult = translateSentenceChunks(text, detection.code, targetLang);
  if (chunkResult.hasLexiconMatch) {
    return {
      translatedText: chunkResult.text,
      detectedSourceLang: detection.code,
      detectedSourceName: detection.name,
      targetLang,
      targetName,
      provider: 'fallback',
      isFallback: true,
    };
  }

  // Deterministic, informative fallback when no API key is configured and text is outside the offline lexicon
  const samplePrefixes = {
    en: `[${targetName} translation preview]`,
    es: `[Traducción al ${targetName}]`,
    fr: `[Traduction en ${targetName}]`,
    de: `[Übersetzung ins ${targetName}]`,
    it: `[Traduzione in ${targetName}]`,
    pt: `[Tradução para ${targetName}]`,
    ja: `[${targetName}への翻訳]`,
    ko: `[${targetName} 번역]`,
    zh: `[${targetName}翻译]`,
    hi: `[${targetName} अनुवाद]`,
  };
  const prefix = samplePrefixes[targetLang] || `[${targetName} Translation]`;

  return {
    translatedText: `${prefix} ${text}\n\n(Offline fallback mode — add GEMINI_API_KEY, OPENAI_API_KEY, or GOOGLE_TRANSLATE_API_KEY in .env for full neural translation.)`,
    detectedSourceLang: detection.code,
    detectedSourceName: detection.name,
    targetLang,
    targetName,
    provider: 'fallback',
    isFallback: true,
  };
}

async function translateWithGemini(text, sourceLang, targetLang, apiKey) {
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const targetName = LANGUAGE_NAMES[targetLang] || targetLang;
  const sourceInstruction = sourceLang === 'auto'
    ? 'Automatically detect the source language.'
    : `The source language is ${LANGUAGE_NAMES[sourceLang] || sourceLang} (${sourceLang}).`;

  const prompt = [
    `Translate the following text into ${targetName} (${targetLang}).`,
    sourceInstruction,
    'Respond ONLY with valid JSON matching {"detectedLanguageCode":"<iso-code>","translatedText":"<translated-text>"} with no markdown fences.',
    'Text:',
    text,
  ].join('\n');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.1 },
    }),
  });

  if (!res.ok) {
    throw new Error(`Gemini API responded with ${res.status}`);
  }

  const data = await res.json();
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
  const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned);
  const detectedCode = sourceLang === 'auto' ? (parsed.detectedLanguageCode || detectLanguage(text).code) : sourceLang;

  return {
    translatedText: parsed.translatedText,
    detectedSourceLang: detectedCode,
    detectedSourceName: LANGUAGE_NAMES[detectedCode] || detectedCode,
    targetLang,
    targetName,
    provider: 'gemini',
    isFallback: false,
  };
}

async function translateWithOpenAI(text, sourceLang, targetLang, apiKey) {
  const model = process.env.OPENAI_TRANSLATE_MODEL || 'gpt-4o-mini';
  const targetName = LANGUAGE_NAMES[targetLang] || targetLang;
  const sourceLabel = sourceLang === 'auto' ? 'auto-detect' : (LANGUAGE_NAMES[sourceLang] || sourceLang);

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.1,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: 'You are a precise multilingual translator. Return JSON: {"detectedLanguageCode":"<iso>","translatedText":"<translation>"}.',
        },
        {
          role: 'user',
          content: `Source language: ${sourceLabel}. Target language: ${targetName} (${targetLang}). Text:\n${text}`,
        },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`OpenAI API responded with ${res.status}`);
  }

  const data = await res.json();
  const parsed = JSON.parse(data?.choices?.[0]?.message?.content || '{}');
  const detectedCode = sourceLang === 'auto' ? (parsed.detectedLanguageCode || detectLanguage(text).code) : sourceLang;

  return {
    translatedText: parsed.translatedText,
    detectedSourceLang: detectedCode,
    detectedSourceName: LANGUAGE_NAMES[detectedCode] || detectedCode,
    targetLang,
    targetName,
    provider: 'openai',
    isFallback: false,
  };
}

async function translateWithGoogle(text, sourceLang, targetLang, apiKey) {
  const params = new URLSearchParams({
    key: apiKey,
    q: text,
    target: targetLang,
    format: 'text',
  });
  if (sourceLang !== 'auto') {
    params.set('source', sourceLang);
  }

  const res = await fetch(`https://translation.googleapis.com/language/translate/v2?${params.toString()}`, {
    method: 'POST',
  });

  if (!res.ok) {
    throw new Error(`Google Translate API responded with ${res.status}`);
  }

  const data = await res.json();
  const item = data?.data?.translations?.[0];
  if (!item) {
    throw new Error('Empty Google Translate response');
  }

  const detectedCode = sourceLang === 'auto' ? (item.detectedSourceLanguage || 'en') : sourceLang;
  return {
    translatedText: item.translatedText,
    detectedSourceLang: detectedCode,
    detectedSourceName: LANGUAGE_NAMES[detectedCode] || detectedCode,
    targetLang,
    targetName: LANGUAGE_NAMES[targetLang] || targetLang,
    provider: 'google-translate',
    isFallback: false,
  };
}

function toExternalLangCode(code) {
  if (code === 'zh') return 'zh-CN';
  if (code === 'tl') return 'fil';
  return code;
}

function fromExternalLangCode(code) {
  if (!code) return 'en';
  if (code.toLowerCase() === 'zh-cn') return 'zh';
  if (code.toLowerCase() === 'fil') return 'tl';
  return code;
}

async function translateWithGoogleFree(text, sourceLang, targetLang) {
  const sl = sourceLang === 'auto' ? 'auto' : toExternalLangCode(sourceLang);
  const tl = toExternalLangCode(targetLang);
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(text)}`;

  const res = await fetch(url, {
    signal: AbortSignal.timeout(8000),
    headers: { 'Accept': 'application/json' },
  });

  if (!res.ok) {
    throw new Error(`Free translation endpoint responded with ${res.status}`);
  }

  const data = await res.json();
  const segments = Array.isArray(data?.[0]) ? data[0] : [];
  const translatedText = segments.map((seg) => (Array.isArray(seg) ? seg[0] || '' : '')).join('').trim();

  if (!translatedText) {
    throw new Error('Empty translation response');
  }

  const detectedCode = sourceLang === 'auto'
    ? fromExternalLangCode(data?.[2] || detectLanguage(text).code)
    : sourceLang;

  return {
    translatedText,
    detectedSourceLang: detectedCode,
    detectedSourceName: LANGUAGE_NAMES[detectedCode] || detectedCode,
    targetLang,
    targetName: LANGUAGE_NAMES[targetLang] || targetLang,
    provider: 'live-translate',
    isFallback: false,
  };
}

async function translateWithMyMemory(text, sourceLang, targetLang) {
  const detected = sourceLang === 'auto' ? detectLanguage(text) : { code: sourceLang };
  const srcCode = toExternalLangCode(detected.code);
  const tgtCode = toExternalLangCode(targetLang);

  if (srcCode === tgtCode) {
    return {
      translatedText: text,
      detectedSourceLang: detected.code,
      detectedSourceName: LANGUAGE_NAMES[detected.code] || detected.code,
      targetLang,
      targetName: LANGUAGE_NAMES[targetLang] || targetLang,
      provider: 'mymemory',
      isFallback: false,
    };
  }

  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(`${srcCode}|${tgtCode}`)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) {
    throw new Error(`MyMemory API responded with ${res.status}`);
  }

  const data = await res.json();
  const translatedText = (data?.responseData?.translatedText || '').trim();
  if (!translatedText || data?.responseStatus === 403) {
    throw new Error('MyMemory returned an empty or blocked response');
  }

  return {
    translatedText,
    detectedSourceLang: detected.code,
    detectedSourceName: LANGUAGE_NAMES[detected.code] || detected.code,
    targetLang,
    targetName: LANGUAGE_NAMES[targetLang] || targetLang,
    provider: 'mymemory',
    isFallback: false,
  };
}

export async function translateText({ text, sourceLang = 'auto', targetLang = 'en' }) {
  const googleKey = process.env.GOOGLE_TRANSLATE_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openAIKey = process.env.OPENAI_API_KEY?.trim();

  try {
    if (googleKey) {
      return await translateWithGoogle(text, sourceLang, targetLang, googleKey);
    }
    if (geminiKey) {
      return await translateWithGemini(text, sourceLang, targetLang, geminiKey);
    }
    if (openAIKey) {
      return await translateWithOpenAI(text, sourceLang, targetLang, openAIKey);
    }
  } catch (err) {
    console.warn('[translateService] Configured API provider failed, trying live keyless engine:', err.message);
  }

  // Primary keyless online translation engines
  try {
    return await translateWithGoogleFree(text, sourceLang, targetLang);
  } catch (err) {
    console.warn('[translateService] Primary live translation failed, trying MyMemory:', err.message);
  }

  try {
    return await translateWithMyMemory(text, sourceLang, targetLang);
  } catch (err) {
    console.warn('[translateService] Secondary live translation failed, using offline fallback:', err.message);
  }

  return fallbackTranslate(text, sourceLang, targetLang);
}
