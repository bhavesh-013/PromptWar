import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { callGeminiTutor } from './services/geminiTutor.js';
import {
  handleHealth,
  handleLesson,
  handleTutorTurn,
  handleTutorSolution,
} from './services/tutorHandlers.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '.env') });

function normalizeOrigin(origin) {
  return typeof origin === 'string' ? origin.trim().replace(/\/+$/, '') : '';
}

export function getAllowedOrigins(env = process.env) {
  const configured = [];
  if (env.FRONTEND_URL) {
    configured.push(env.FRONTEND_URL);
  }
  if (env.ALLOWED_ORIGINS) {
    configured.push(...env.ALLOWED_ORIGINS.split(','));
  }

  return new Set(configured.map(normalizeOrigin).filter(Boolean));
}

export function buildCorsOptions(env = process.env) {
  const allowedOrigins = getAllowedOrigins(env);
  const localDevOrigins = new Set(['http://localhost:5173', 'http://127.0.0.1:5173']);

  return {
    origin(requestOrigin, callback) {
      // Allow non-browser / server-to-server / healthcheck requests without Origin header
      if (!requestOrigin) {
        callback(null, true);
        return;
      }

      const normalized = normalizeOrigin(requestOrigin);

      // If no FRONTEND_URL or ALLOWED_ORIGINS is configured yet, allow origin so initial deploy works
      if (allowedOrigins.size === 0) {
        callback(null, true);
        return;
      }

      if (
        allowedOrigins.has(normalized) ||
        (!env.VERCEL && env.NODE_ENV !== 'production' && localDevOrigins.has(normalized))
      ) {
        callback(null, true);
        return;
      }

      callback(null, false);
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
    optionsSuccessStatus: 204,
  };
}

export function createApp({ geminiCaller = callGeminiTutor } = {}) {
  const app = express();
  const corsMiddleware = cors(buildCorsOptions());

  app.use(corsMiddleware);
  app.options('*', corsMiddleware);
  app.use(express.json({ limit: '100kb' }));

  app.get('/', (_req, res) => {
    res.json({
      ok: true,
      service: 'LearnMate AI Backend',
      endpoints: ['/api/health', '/api/lesson', '/api/tutor/turn', '/api/tutor/solution'],
    });
  });

  app.get('/api/health', (_req, res) => {
    const result = handleHealth();
    res.status(result.status).json(result.body);
  });

  app.get('/api/lesson', (_req, res) => {
    const result = handleLesson();
    res.status(result.status).json(result.body);
  });

  app.post('/api/tutor/turn', async (req, res) => {
    const result = await handleTutorTurn(req.body, { geminiCaller });
    return res.status(result.status).json(result.body);
  });

  app.post('/api/tutor/solution', (req, res) => {
    const result = handleTutorSolution(req.body);
    return res.status(result.status).json(result.body);
  });

  app.use((err, _req, res, _next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({
        ok: false,
        code: 'INVALID_REQUEST_JSON',
        error: 'Invalid JSON request body.',
      });
    }
    return res.status(500).json({
      ok: false,
      code: 'INTERNAL_SERVER_ERROR',
      error: 'An unexpected server error occurred.',
    });
  });

  return app;
}

const app = createApp();
export default app;

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule && !process.env.VERCEL) {
  const PORT = Number(process.env.PORT) || 3001;
  app.listen(PORT, () => {
    console.log(`LearnMate backend running on http://localhost:${PORT}`);
  });
}
