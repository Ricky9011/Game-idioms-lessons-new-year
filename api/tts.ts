import type { IncomingMessage, ServerResponse } from 'node:http';
import { GoogleGenAI } from '@google/genai';

type TtsMode = 'fluff' | 'slow' | 'word';
type FluffSpeechMood = 'playful' | 'oops' | 'celebrate';
type StudyLanguage = 'es' | 'pt' | 'en';

interface VercelRequest extends IncomingMessage {
  body?: Record<string, unknown> | string;
}

interface VercelResponse extends ServerResponse {
  status?: (code: number) => VercelResponse;
  json?: (body: unknown) => void;
  send?: (body: Buffer | string) => void;
}

const PRIMARY_TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const FALLBACK_TTS_MODEL = 'gemini-2.5-flash-preview-tts';
const PRIMARY_TIMEOUT_MS = 4500;
const MAX_TTS_CHARS = 320;
const MAX_CACHE_ENTRIES = 120;

const LANG_META: Record<StudyLanguage, { bcp47: string; label: string }> = {
  es: { bcp47: 'es-419', label: 'natural, warm Latin American Spanish' },
  pt: { bcp47: 'pt-BR', label: 'natural, warm Brazilian Portuguese' },
  en: { bcp47: 'en-GB', label: 'clear, friendly British English' },
};

const warmCache = new Map<string, Buffer>();
let primaryCooldownUntil = 0;

function sendJson(res: VercelResponse, code: number, payload: unknown) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function sanitizeTtsInput(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/<[^>]+>/g, '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_TTS_CHARS);
}

function parseMode(raw: unknown): TtsMode {
  return raw === 'slow' || raw === 'word' ? raw : 'fluff';
}

function parseMood(raw: unknown): FluffSpeechMood {
  return raw === 'oops' || raw === 'celebrate' ? raw : 'playful';
}

function parseLang(raw: unknown): StudyLanguage {
  if (raw === 'es' || raw === 'es-419') return 'es';
  if (raw === 'pt' || raw === 'pt-BR') return 'pt';
  return 'en';
}

function getPixarSpeechStyle(mode: TtsMode, mood: FluffSpeechMood, lang: StudyLanguage): string {
  const langLabel = LANG_META[lang].label;
  if (mode === 'slow') {
    return `Very soft, gentle, sweet childlike Pixar animated storybook character speaking slowly, warmly, and distinctly in ${langLabel} for 6-year-old beginners`;
  }
  if (mode === 'word') {
    return `Soft, warm, friendly animated Pixar storybook character pronouncing a single vocabulary word clearly and gently in ${langLabel} for 6-year-old children`;
  }
  if (mood === 'oops') {
    return `Adorable, soft, gentle, bubbly childlike Pixar animated movie creature reacting with cute lighthearted surprise in crystal-clear ${langLabel} for 6-year-old children`;
  }
  if (mood === 'celebrate') {
    return `Overjoyed, soft, sparkling, bubbly childlike Pixar animated movie creature cheering with sweet gentle giggles in ${langLabel} for 6-year-old children`;
  }
  return `Adorable, soft, gentle, bubbly childlike Pixar animated movie creature speaking in warm, expressive, smiling ${langLabel} for 6-year-old children`;
}

function wrapPcm16AsWav(pcmBuffer: Buffer, sampleRate = 24000): Buffer {
  if (pcmBuffer.length >= 4 && pcmBuffer.subarray(0, 4).toString('ascii') === 'RIFF') {
    return pcmBuffer;
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuffer.length, 40);
  return Buffer.concat([header, pcmBuffer]);
}

async function readJsonBody(req: VercelRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') as Record<string, unknown>;
  } catch {
    return {};
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const body = await readJsonBody(req);
  const text = sanitizeTtsInput(body?.text);
  const mode = parseMode(body?.mode);
  const mood = parseMood(body?.mood);
  const lang = parseLang(body?.lang);

  if (!text) {
    sendJson(res, 400, { error: 'Please provide non-empty text to pronounce.' });
    return;
  }

  const apiKey = (() => {
    const direct =
      process.env.GEMINI_API_KEY ||
      process.env.VITE_GEMINI_API_KEY ||
      process.env.GOOGLE_API_KEY ||
      process.env.GEMINIS ||
      process.env.geminis ||
      process.env.GEMINI ||
      process.env.gemini;
    if (direct) return direct.trim();
    for (const [key, val] of Object.entries(process.env)) {
      if (val && /^geminis?(_api_key|_key)?$/i.test(key)) {
        return val.trim();
      }
    }
    return '';
  })();
  if (!apiKey) {
    sendJson(res, 200, { fallback: true, reason: 'missing_key' });
    return;
  }

  const cacheKey = `vercel-tts-v1::${lang}::${mode}::${mood}::${text.toLowerCase()}`;
  const cached = warmCache.get(cacheKey);
  if (cached) {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
    res.setHeader('X-TTS-Cache', 'HIT');
    res.end(cached);
    return;
  }

  const audioAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  const style = getPixarSpeechStyle(mode, mood, lang);

  let wav: Buffer | null = null;

  if (Date.now() >= primaryCooldownUntil) {
    try {
      const callPromise = audioAi.interactions.create({
        model: PRIMARY_TTS_MODEL,
        input: [{ type: 'text', text, annotations: [{ type: 'speech_metadata', style }] }],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ language: LANG_META[lang].bcp47, voice: 'Zephyr' }],
        },
        store: false,
      } as Parameters<typeof audioAi.interactions.create>[0]);
      callPromise.catch(() => {});

      const interaction = await Promise.race([
        callPromise,
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('429 timeout')), PRIMARY_TIMEOUT_MS)
        ),
      ]);
      const audio = (interaction as { output_audio?: { data?: string; mime_type?: string } }).output_audio;
      if (audio?.data) {
        const raw = Buffer.from(audio.data, 'base64');
        const rateMatch = /rate=(\d+)/i.exec(audio.mime_type || '');
        wav = wrapPcm16AsWav(raw, rateMatch ? Number(rateMatch[1]) : 24000);
      }
    } catch {
      primaryCooldownUntil = Date.now() + 15 * 60_000;
    }
  }

  if (!wav) {
    try {
      const result = await audioAi.models.generateContent({
        model: FALLBACK_TTS_MODEL,
        contents: [
          {
            parts: [
              { text: `Speak the following exact line only (no extra words) as ${style}:\n${text}` },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
        },
      });
      const part = result?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      if (part?.data) {
        const raw = Buffer.from(part.data, 'base64');
        const rateMatch = /rate=(\d+)/i.exec(part.mimeType || '');
        wav = wrapPcm16AsWav(raw, rateMatch ? Number(rateMatch[1]) : 24000);
      }
    } catch {
      sendJson(res, 200, { fallback: true, reason: 'rate_limited' });
      return;
    }
  }

  if (!wav) {
    sendJson(res, 200, { fallback: true, reason: 'empty_audio' });
    return;
  }

  if (warmCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = warmCache.keys().next().value;
    if (oldest) warmCache.delete(oldest);
  }
  warmCache.set(cacheKey, wav);

  res.statusCode = 200;
  res.setHeader('Content-Type', 'audio/wav');
  res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
  res.setHeader('X-TTS-Cache', 'MISS');
  res.end(wav);
}
