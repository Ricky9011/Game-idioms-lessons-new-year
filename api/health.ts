import type { IncomingMessage, ServerResponse } from 'node:http';

export default function handler(_req: IncomingMessage, res: ServerResponse) {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(
    JSON.stringify({
      ok: true,
      runtime: 'vercel-serverless',
      ttsConfigured: Boolean(
        process.env.GEMINI_API_KEY ||
          process.env.VITE_GEMINI_API_KEY ||
          process.env.GOOGLE_API_KEY
      ),
      supportedLanguages: ['es-419', 'pt-BR', 'en-GB'],
      voicePersona: 'Fluff (Soft Animated Childlike Pixar Voice)',
    })
  );
}
