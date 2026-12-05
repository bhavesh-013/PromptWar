import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BINARY_SEARCH_CARD } from './data/binarySearchCard.js';
import { callGeminiTutor, GeminiApiError } from './services/geminiTutor.js';
import { evaluateWithFallback } from './services/fallbackEvaluator.js';
import {
  MAX_TURNS,
  normalizeSessionState,
  runPreSubmissionGuard,
  applyCompetitionRules,
  applyShowSolution,
} from './services/ruleEngine.js';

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
    res.json({
      status: 'ok',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      model: process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite',
    });
  });

  app.get('/api/lesson', (_req, res) => {
    res.json({
      topic: BINARY_SEARCH_CARD.topic,
      concept: BINARY_SEARCH_CARD.concept,
      level: BINARY_SEARCH_CARD.level,
      estimatedTime: BINARY_SEARCH_CARD.estimatedTime,
      learningObjective: BINARY_SEARCH_CARD.learningObjective,
      problem: BINARY_SEARCH_CARD.problem,
      conceptNotes: BINARY_SEARCH_CARD.conceptNotes,
    });
  });

  app.post('/api/tutor/turn', async (req, res) => {
    const { message = '', sessionState: rawState = {}, allowFallback = false } = req.body || {};
    const sessionState = normalizeSessionState(rawState);

    if (sessionState.sessionComplete || sessionState.turnCount >= MAX_TURNS) {
      return res.status(400).json({
        ok: false,
        code: 'SESSION_COMPLETE',
        error: 'This learning run is already complete (maximum 3 turns reached). Start a new run to continue.',
      });
    }

    const studentMessage = typeof message === 'string' ? message : '';

    // Deterministic guard for empty submissions and prompt injections
    const guard = runPreSubmissionGuard(studentMessage);
    if (guard.blocked) {
      const outcome = applyCompetitionRules({
        sessionState,
        aiResult: { ...guard.result, studentMessage: studentMessage.trim() || '[Empty submission]' },
        source: 'guardrail',
      });
      return res.json({ ok: true, ...outcome });
    }

    const nextTurnNumber = sessionState.turnCount + 1;

    // Optional explicit fallback mode when user chooses fallback after an API failure
    if (allowFallback) {
      const fallbackResult = evaluateWithFallback({
        nextTurnNumber,
        hintCount: sessionState.hintCount,
        clarificationUsed: sessionState.clarificationUsed,
        conversationHistory: sessionState.conversationHistory,
        studentMessage,
      });

      const outcome = applyCompetitionRules({
        sessionState,
        aiResult: { ...fallbackResult, studentMessage: studentMessage.trim() },
        source: 'fallback',
      });
      return res.json({ ok: true, ...outcome });
    }

    // Call Gemini API on the backend
    try {
      const aiResult = await geminiCaller({
        nextTurnNumber,
        hintCount: sessionState.hintCount,
        clarificationUsed: sessionState.clarificationUsed,
        conversationHistory: sessionState.conversationHistory,
        studentMessage: studentMessage.trim(),
      });

      const outcome = applyCompetitionRules({
        sessionState,
        aiResult: { ...aiResult, studentMessage: studentMessage.trim() },
        source: 'gemini',
      });

      return res.json({ ok: true, ...outcome });
    } catch (err) {
      const status = err instanceof GeminiApiError ? err.status : 502;
      const code = err instanceof GeminiApiError ? err.code : 'GEMINI_ERROR';
      const errorMessage =
        err instanceof Error && err.message
          ? err.message
          : 'Failed to reach Gemini AI tutor.';

      // Preserve session state by NOT advancing turns or mutating state on failure
      return res.status(status).json({
        ok: false,
        code,
        error: errorMessage,
        canRetry: true,
        fallbackAvailable: true,
      });
    }
  });

  app.post('/api/tutor/solution', (req, res) => {
    const { sessionState: rawState = {} } = req.body || {};
    const sessionState = normalizeSessionState(rawState);

    if (sessionState.sessionComplete || sessionState.turnCount >= MAX_TURNS) {
      return res.status(400).json({
        ok: false,
        code: 'SESSION_COMPLETE',
        error: 'This learning run is already complete. Start a new run to practice again.',
      });
    }

    const outcome = applyShowSolution(sessionState);
    return res.json({ ok: true, ...outcome });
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
