import type { IncomingMessage, ServerResponse } from 'node:http';

function resolveGeminiApiKey(): string {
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
}

export default function handler(_req: IncomingMessage, res: ServerResponse) {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(
    JSON.stringify({
      ok: true,
      runtime: 'vercel-serverless',
      ttsConfigured: Boolean(resolveGeminiApiKey()),
      supportedLanguages: ['es-419', 'pt-BR', 'en-GB'],
      voicePersona: 'Fluff (Soft Animated Childlike Pixar Voice)',
    })
  );
}
