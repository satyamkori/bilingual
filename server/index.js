import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { detectLanguage, LANGUAGE_NAMES } from './services/languageDetect.js';
import { translateText } from './services/translateService.js';
import { transcribeAudio } from './services/transcribeService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(cors());
app.use(express.json({ limit: '2mb' }));

const ALLOWED_EXTENSIONS = new Set(['.mp3', '.wav', '.m4a', '.ogg', '.webm', '.aac']);
const ALLOWED_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/mp4',
  'audio/x-m4a',
  'audio/m4a',
  'audio/ogg',
  'audio/webm',
  'video/webm',
  'audio/aac',
  'application/octet-stream',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mimeOk = !file.mimetype || ALLOWED_MIMES.has(file.mimetype.toLowerCase()) || file.mimetype.startsWith('audio/');
    const extOk = !ext || ALLOWED_EXTENSIONS.has(ext);
    if (mimeOk && extOk) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported audio format. Please upload .mp3, .wav, .m4a, or .ogg files.'));
    }
  },
});

app.get('/api/health', (_req, res) => {
  const providers = {
    gemini: Boolean(process.env.GEMINI_API_KEY?.trim()),
    openai: Boolean(process.env.OPENAI_API_KEY?.trim()),
    googleTranslate: Boolean(process.env.GOOGLE_TRANSLATE_API_KEY?.trim()),
  };
  const hasAnyKey = providers.gemini || providers.openai || providers.googleTranslate;
  res.json({
    ok: true,
    providers,
    mode: hasAnyKey ? 'api' : 'live',
    languagesSupported: Object.keys(LANGUAGE_NAMES).length - 1,
  });
});

app.post('/api/detect', (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text : '';
  if (!text.trim()) {
    return res.json({ code: 'auto', name: 'Auto-Detect', confidence: 0 });
  }
  const detected = detectLanguage(text);
  return res.json(detected);
});

app.post('/api/translate', async (req, res, next) => {
  try {
    const { text, sourceLang = 'auto', targetLang = 'en' } = req.body || {};
    if (typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Please enter some text to translate.' });
    }
    if (text.length > 10000) {
      return res.status(400).json({ error: 'Input text exceeds the 10,000 character limit.' });
    }

    const result = await translateText({
      text: text.trim(),
      sourceLang,
      targetLang,
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

app.post('/api/transcribe', upload.single('audio'), async (req, res, next) => {
  try {
    const sourceLang = typeof req.body?.sourceLang === 'string' ? req.body.sourceLang : 'auto';
    const clientTranscript = typeof req.body?.clientTranscript === 'string' ? req.body.clientTranscript : '';

    if (!req.file && !clientTranscript.trim()) {
      return res.status(400).json({ error: 'No audio file or recorded speech was provided.' });
    }

    const result = await transcribeAudio({
      file: req.file || null,
      sourceLang,
      clientTranscript,
    });

    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? 'Audio file is too large. Maximum supported size is 25 MB.'
      : err.message;
    return res.status(400).json({ error: message });
  }
  const status = err.status || 500;
  return res.status(status).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Translator API server listening on http://localhost:${PORT}`);
});
