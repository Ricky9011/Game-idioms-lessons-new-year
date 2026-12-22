import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Audio TTS requires v1beta with aistudio-build User-Agent (SDK 3.0+ defaults to v1).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Use high-throughput, low-latency gemini-3.8-flash-lite-tts so Free Tier quota is respected.
const TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const MAX_TTS_CHARS = 320;
const MAX_CACHE_ENTRIES = 260;
const DISK_CACHE_DIR = path.join(os.tmpdir(), 'fluff-magic-snow-globe-tts-v3');

type TtsMode = 'fluff' | 'slow' | 'word';
type FluffSpeechMood = 'playful' | 'oops' | 'celebrate';
type StudyLanguage = 'es' | 'pt' | 'en';

const LANG_META: Record<StudyLanguage, { bcp47: string; label: string }> = {
  es: { bcp47: 'es-419', label: 'natural, warm Latin American Spanish' },
  pt: { bcp47: 'pt-BR', label: 'natural, warm Brazilian Portuguese' },
  en: { bcp47: 'en-GB', label: 'clear, friendly British English' },
};

const ttsCache = new Map<string, Buffer>();
const inFlightTts = new Map<string, Promise<Buffer>>();

try {
  fs.mkdirSync(DISK_CACHE_DIR, { recursive: true });
} catch {
  // Ignore if temp dir is read-only; memory cache still works
}

function getDiskCachePath(lang: StudyLanguage, cacheKey: string): string {
  const hash = crypto.createHash('sha256').update(cacheKey).digest('hex').slice(0, 32);
  return path.join(DISK_CACHE_DIR, `${lang}_${hash}.wav`);
}

function readCachedAudio(lang: StudyLanguage, cacheKey: string): Buffer | null {
  const mem = ttsCache.get(cacheKey);
  if (mem) return mem;

  try {
    const filePath = getDiskCachePath(lang, cacheKey);
    if (fs.existsSync(filePath)) {
      const wav = fs.readFileSync(filePath);
      if (wav.length > 44) {
        setMemoryCache(cacheKey, wav);
        return wav;
      }
    }
  } catch {
    // Ignore disk read issues
  }
  return null;
}

function setMemoryCache(key: string, wav: Buffer) {
  if (ttsCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey !== undefined) {
      ttsCache.delete(oldestKey);
    }
  }
  ttsCache.set(key, wav);
}

function writeCachedAudio(lang: StudyLanguage, cacheKey: string, wav: Buffer) {
  setMemoryCache(cacheKey, wav);
  try {
    fs.writeFileSync(getDiskCachePath(lang, cacheKey), wav);
  } catch {
    // Ignore disk write issues
  }
}

function getPixarSpeechStyle(mode: TtsMode, mood: FluffSpeechMood, lang: StudyLanguage): string {
  const langLabel = LANG_META[lang].label;
  if (mode === 'slow') {
    return (
      `Very soft, gentle, sweet childlike Pixar animated storybook character speaking slowly, ` +
      `warmly, and distinctly in ${langLabel} for 6-year-old beginners`
    );
  }
  if (mode === 'word') {
    return (
      `Soft, warm, friendly animated Pixar storybook character pronouncing a single vocabulary word ` +
      `clearly and gently in ${langLabel} for 6-year-old children`
    );
  }
  if (mood === 'oops') {
    return (
      `Adorable, soft, gentle, bubbly childlike Pixar animated movie creature — ` +
      `a tiny fuzzy magical friend reacting with cute lighthearted surprise and sweet goofy wonder, ` +
      `warm smiling voice, soft airy tone, and crystal-clear ${langLabel} for 6-year-old children`
    );
  }
  if (mood === 'celebrate') {
    return (
      `Overjoyed, soft, sparkling, bubbly childlike Pixar animated movie creature — ` +
      `a cute tiny fuzzy magical friend cheering with sweet gentle giggles, bright smiling warmth, ` +
      `playful musical intonation, and ${langLabel} for 6-year-old children`
    );
  }
  return (
    `Adorable, soft, gentle, bubbly childlike Pixar animated movie creature — ` +
    `a cute tiny fuzzy magical friend speaking in warm, sweet, expressive, smiling ${langLabel} ` +
    `with soft breathy wonder, musical lilt, and clear easy-to-follow pronunciation for 6-year-old children`
  );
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
  if (raw === 'slow' || raw === 'word') return raw;
  return 'fluff';
}

function parseMood(raw: unknown): FluffSpeechMood {
  if (raw === 'oops' || raw === 'celebrate') return raw;
  return 'playful';
}

function parseLang(raw: unknown): StudyLanguage {
  if (raw === 'es' || raw === 'es-419') return 'es';
  if (raw === 'pt' || raw === 'pt-BR') return 'pt';
  return 'en';
}

const FALLBACK_TTS_MODEL = 'gemini-2.5-flash-preview-tts';
const PRIMARY_TIMEOUT_MS = 4500;

function wrapPcm16AsWav(
  pcmBuffer: Buffer,
  sampleRate = 24000,
  numChannels = 1,
  bitsPerSample = 16
): Buffer {
  if (pcmBuffer.length >= 4 && pcmBuffer.subarray(0, 4).toString('ascii') === 'RIFF') {
    return pcmBuffer;
  }
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuffer.length, 40);
  return Buffer.concat([header, pcmBuffer]);
}

async function synthesizeWithPrimaryTts(
  text: string,
  mode: TtsMode,
  mood: FluffSpeechMood,
  lang: StudyLanguage
): Promise<Buffer> {
  const style = getPixarSpeechStyle(mode, mood, lang);
  const bcp47 = LANG_META[lang].bcp47;

  const callPromise = audioAi.interactions.create({
    model: TTS_MODEL,
    input: [
      {
        type: 'text',
        text,
        annotations: [
          {
            type: 'speech_metadata',
            style,
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [
        {
          language: bcp47,
          voice: 'Zephyr',
        },
      ],
    },
    store: false,
  } as Parameters<typeof audioAi.interactions.create>[0]);

  // Prevent SDK 429 exponential-backoff retries from hanging the browser for 32+ seconds
  callPromise.catch(() => {});
  const interaction = await Promise.race([
    callPromise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('429 primary TTS timeout / rate limit')), PRIMARY_TIMEOUT_MS)
    ),
  ]);

  const audio = (
    interaction as { output_audio?: { data?: string; mime_type?: string } }
  ).output_audio;

  if (!audio?.data) {
    throw new Error(`${TTS_MODEL} returned no audio data.`);
  }

  const raw = Buffer.from(audio.data, 'base64');
  const rateMatch = /rate=(\d+)/i.exec(audio.mime_type || '');
  return wrapPcm16AsWav(raw, rateMatch ? Number(rateMatch[1]) : 24000);
}

async function synthesizeWithFallbackTts(
  text: string,
  mode: TtsMode,
  mood: FluffSpeechMood,
  lang: StudyLanguage
): Promise<Buffer> {
  const style = getPixarSpeechStyle(mode, mood, lang);
  const res = await audioAi.models.generateContent({
    model: FALLBACK_TTS_MODEL,
    contents: [
      {
        parts: [
          {
            text: `Speak the following exact line only (no extra words) as ${style}:\n${text}`,
          },
        ],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName: 'Zephyr',
          },
        },
      },
    },
  });

  const part = res?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  if (!part?.data) {
    throw new Error(`${FALLBACK_TTS_MODEL} returned no audio data.`);
  }
  const raw = Buffer.from(part.data, 'base64');
  const rateMatch = /rate=(\d+)/i.exec(part.mimeType || '');
  return wrapPcm16AsWav(raw, rateMatch ? Number(rateMatch[1]) : 24000);
}

let primaryTtsCooldownUntil = 0;
let fallbackTtsCooldownUntil = 0;

async function synthesizePixarVoice(
  text: string,
  mode: TtsMode,
  mood: FluffSpeechMood,
  lang: StudyLanguage
): Promise<Buffer> {
  const now = Date.now();

  if (now >= primaryTtsCooldownUntil) {
    try {
      return await synthesizeWithPrimaryTts(text, mode, mood, lang);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/429|RESOURCE_EXHAUSTED|rate limit|timeout/i.test(msg)) {
        primaryTtsCooldownUntil = Date.now() + 15 * 60_000;
      }
      // Fall through immediately to gemini-2.5-flash-preview-tts so Fluff keeps speaking seamlessly
    }
  }

  if (Date.now() < fallbackTtsCooldownUntil) {
    throw new Error('429 fallback TTS temporarily cooling down');
  }

  try {
    return await synthesizeWithFallbackTts(text, mode, mood, lang);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/429|RESOURCE_EXHAUSTED|rate limit/i.test(msg)) {
      fallbackTtsCooldownUntil = Date.now() + 20_000;
    }
    throw err;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      ttsConfigured: Boolean(process.env.GEMINI_API_KEY),
      ttsModel: TTS_MODEL,
      fallbackTtsModel: FALLBACK_TTS_MODEL,
      supportedLanguages: ['es-419', 'pt-BR', 'en-GB'],
      voicePersona: 'Fluff (Soft Animated Childlike Pixar Voice)',
    });
  });

  let lastUpstreamCallAt = 0;

  app.post('/api/tts', async (req, res) => {
    const text = sanitizeTtsInput(req.body?.text);
    const mode = parseMode(req.body?.mode);
    const mood = parseMood(req.body?.mood);
    const lang = parseLang(req.body?.lang);

    if (!text) {
      res.status(400).json({ error: 'Please provide non-empty text to pronounce.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(200).json({
        fallback: true,
        reason: 'missing_key',
      });
      return;
    }

    const cacheKey = `pixar-lite-${lang}-v3::${mode}::${mood}::${text.toLowerCase()}`;
    const cached = readCachedAudio(lang, cacheKey);
    if (cached) {
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('X-TTS-Cache', 'HIT');
      res.setHeader('X-TTS-Lang', lang);
      res.send(cached);
      return;
    }

    try {
      let pending = inFlightTts.get(cacheKey);
      if (!pending) {
        const gapMs = Date.now() - lastUpstreamCallAt;
        if (gapMs < 180) {
          await new Promise((r) => setTimeout(r, 180 - gapMs));
        }
        lastUpstreamCallAt = Date.now();

        pending = synthesizePixarVoice(text, mode, mood, lang)
          .then((wav) => {
            writeCachedAudio(lang, cacheKey, wav);
            return wav;
          })
          .finally(() => {
            inFlightTts.delete(cacheKey);
          });
        inFlightTts.set(cacheKey, pending);
      }

      const wavBuffer = await pending;
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('X-TTS-Cache', 'MISS');
      res.setHeader('X-TTS-Lang', lang);
      res.send(wavBuffer);
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : 'Pixar TTS generation failed.';
      const isRateLimit = /429|RESOURCE_EXHAUSTED|rate limit/i.test(rawMessage);
      if (isRateLimit) {
        res.status(200).json({
          fallback: true,
          reason: 'rate_limited',
        });
        return;
      }
      console.error('[TTS Error]', rawMessage);
      res.status(200).json({
        fallback: true,
        reason: 'upstream_error',
      });
    }
  });

  if (!IS_PROD) {
    // When running Vite in Express middlewareMode behind an HTTPS preview proxy with
    // HMR disabled, Vite still injects /@vite/client which attempts ws://...:24678.
    // Serving a lightweight no-WebSocket ESM shim preserves dev CSS injection & HMR APIs
    // while completely eliminating browser WebSocket connection errors.
    const NO_WS_VITE_CLIENT = `
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
let lastInsertedStyle;
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll(\`link[rel="stylesheet"][data-vite-dev-id="\${CSS.escape(id)}"]\`).forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return \`\${pathname}?\${queryToInject}\${search ? "&" + search.slice(1) : ""}\${hash || ""}\`;
}
export class ErrorOverlay extends HTMLElement {}
`;

    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.send(NO_WS_VITE_CLIENT);
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Fluff's Magic Snow Globe server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
