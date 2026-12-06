import { detectLanguage, LANGUAGE_NAMES } from './languageDetect.js';

const MOCK_TRANSCRIPTS_BY_LANG = {
  en: 'Welcome to our multilingual translator application.',
  es: 'Hola, ¿cómo estás? Bienvenido a nuestra aplicación de traducción multilingüe.',
  fr: 'Bonjour, comment allez-vous ? Bienvenue dans notre application de traduction multilingue.',
  de: 'Hallo, wie geht es dir? Willkommen in unserer mehrsprachigen Übersetzungsanwendung.',
  it: 'Ciao, come stai? Benvenuto nella nostra applicazione di traduzione multilingue.',
  pt: 'Olá, como você está? Bem-vindo ao nosso aplicativo de tradução multilíngue.',
  ja: 'こんにちは、お元気ですか？',
  ko: '안녕하세요, 잘 지내세요?',
  zh: '你好，你好吗？',
  hi: 'नमस्ते, आप कैसे हैं?',
  ar: 'مرحباً، كيف حالك؟',
  ru: 'Привет, как дела?',
};

async function transcribeWithWhisper(file, sourceLang, apiKey) {
  const model = process.env.OPENAI_TRANSCRIBE_MODEL || 'whisper-1';
  const form = new FormData();
  const blob = new Blob([file.buffer], { type: file.mimetype || 'audio/webm' });
  form.append('file', blob, file.originalname || 'recording.webm');
  form.append('model', model);
  form.append('response_format', 'verbose_json');
  if (sourceLang && sourceLang !== 'auto') {
    form.append('language', sourceLang.split('-')[0]);
  }

  const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: form,
  });

  if (!res.ok) {
    throw new Error(`Whisper API responded with ${res.status}`);
  }

  const data = await res.json();
  const transcript = (data.text || '').trim();
  const detected = sourceLang !== 'auto'
    ? { code: sourceLang, name: LANGUAGE_NAMES[sourceLang] || sourceLang }
    : detectLanguage(transcript);

  return {
    transcript,
    detectedSourceLang: detected.code,
    detectedSourceName: detected.name,
    provider: 'whisper',
    isFallback: false,
  };
}

async function transcribeWithGemini(file, sourceLang, apiKey) {
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const base64Audio = file.buffer.toString('base64');
  const mimeType = file.mimetype && file.mimetype.startsWith('audio/') ? file.mimetype : 'audio/mp3';
  const langHint = sourceLang && sourceLang !== 'auto'
    ? `The spoken language is likely ${LANGUAGE_NAMES[sourceLang] || sourceLang}.`
    : 'Automatically detect the spoken language.';

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              inlineData: {
                mimeType,
                data: base64Audio,
              },
            },
            {
              text: `Transcribe the speech in this audio accurately. ${langHint} Return ONLY JSON: {"detectedLanguageCode":"<iso>","transcript":"<exact-transcription>"}.`,
            },
          ],
        },
      ],
      generationConfig: { temperature: 0 },
    }),
  });

  if (!res.ok) {
    throw new Error(`Gemini audio API responded with ${res.status}`);
  }

  const data = await res.json();
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
  const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned);
  const transcript = (parsed.transcript || '').trim();
  const code = sourceLang !== 'auto' ? sourceLang : (parsed.detectedLanguageCode || detectLanguage(transcript).code);

  return {
    transcript,
    detectedSourceLang: code,
    detectedSourceName: LANGUAGE_NAMES[code] || code,
    provider: 'gemini-audio',
    isFallback: false,
  };
}

function inferLangFromFilename(filename = '') {
  const lower = filename.toLowerCase();
  const hints = [
    ['spanish', 'es'], ['espanol', 'es'], ['french', 'fr'], ['francais', 'fr'],
    ['german', 'de'], ['deutsch', 'de'], ['italian', 'it'], ['portuguese', 'pt'],
    ['japanese', 'ja'], ['korean', 'ko'], ['chinese', 'zh'], ['hindi', 'hi'],
    ['arabic', 'ar'], ['russian', 'ru'],
  ];
  for (const [keyword, code] of hints) {
    if (lower.includes(keyword)) return code;
  }
  return null;
}

export async function transcribeAudio({ file, sourceLang = 'auto', clientTranscript = '' }) {
  const openAIKey = process.env.OPENAI_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (file) {
    try {
      if (openAIKey) {
        return await transcribeWithWhisper(file, sourceLang, openAIKey);
      }
      if (geminiKey) {
        return await transcribeWithGemini(file, sourceLang, geminiKey);
      }
    } catch (err) {
      console.warn('[transcribeService] External STT provider failed, falling back:', err.message);
    }
  }

  // If browser Web Speech API captured live speech, use it directly
  const cleanedClient = (clientTranscript || '').trim();
  if (cleanedClient) {
    const detected = sourceLang !== 'auto'
      ? { code: sourceLang, name: LANGUAGE_NAMES[sourceLang] || sourceLang }
      : detectLanguage(cleanedClient);

    return {
      transcript: cleanedClient,
      detectedSourceLang: detected.code,
      detectedSourceName: detected.name,
      provider: 'web-speech',
      isFallback: false,
    };
  }

  // Smart fallback for uploaded files or environments without SpeechRecognition / API keys
  const guessedCode = sourceLang !== 'auto'
    ? sourceLang
    : (inferLangFromFilename(file?.originalname) || 'es');

  const transcript = MOCK_TRANSCRIPTS_BY_LANG[guessedCode] || MOCK_TRANSCRIPTS_BY_LANG.en;
  const detected = sourceLang !== 'auto'
    ? { code: sourceLang, name: LANGUAGE_NAMES[sourceLang] || sourceLang }
    : detectLanguage(transcript);

  return {
    transcript,
    detectedSourceLang: detected.code,
    detectedSourceName: detected.name,
    provider: 'fallback',
    isFallback: true,
    note: file
      ? `Demo transcription generated for "${file.originalname}" (${Math.max(1, Math.round(file.size / 1024))} KB). Add OPENAI_API_KEY or GEMINI_API_KEY in .env for real file transcription.`
      : 'Demo transcription generated (no API key or Web Speech transcript available).',
  };
}
