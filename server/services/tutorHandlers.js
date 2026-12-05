import { BINARY_SEARCH_CARD } from '../data/binarySearchCard.js';
import { callGeminiTutor, GeminiApiError } from './geminiTutor.js';
import { evaluateWithFallback } from './fallbackEvaluator.js';
import {
  MAX_TURNS,
  normalizeSessionState,
  runPreSubmissionGuard,
  applyCompetitionRules,
  applyShowSolution,
} from './ruleEngine.js';

export function handleHealth() {
  return {
    status: 200,
    body: {
      status: 'ok',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      model: process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite',
    },
  };
}

export function handleLesson() {
  return {
    status: 200,
    body: {
      topic: BINARY_SEARCH_CARD.topic,
      concept: BINARY_SEARCH_CARD.concept,
      level: BINARY_SEARCH_CARD.level,
      estimatedTime: BINARY_SEARCH_CARD.estimatedTime,
      learningObjective: BINARY_SEARCH_CARD.learningObjective,
      problem: BINARY_SEARCH_CARD.problem,
      conceptNotes: BINARY_SEARCH_CARD.conceptNotes,
    },
  };
}

export async function handleTutorTurn(payload, { geminiCaller = callGeminiTutor } = {}) {
  const { message = '', sessionState: rawState = {}, allowFallback = false } = payload || {};
  const sessionState = normalizeSessionState(rawState);

  if (sessionState.sessionComplete || sessionState.turnCount >= MAX_TURNS) {
    return {
      status: 400,
      body: {
        ok: false,
        code: 'SESSION_COMPLETE',
        error:
          'This learning run is already complete (maximum 3 turns reached). Start a new run to continue.',
      },
    };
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
    return { status: 200, body: { ok: true, ...outcome } };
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
    return { status: 200, body: { ok: true, ...outcome } };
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

    return { status: 200, body: { ok: true, ...outcome } };
  } catch (err) {
    const status = err instanceof GeminiApiError ? err.status : 502;
    const code = err instanceof GeminiApiError ? err.code : 'GEMINI_ERROR';
    const errorMessage =
      err instanceof Error && err.message
        ? err.message
        : 'Failed to reach Gemini AI tutor.';

    // Preserve session state by NOT advancing turns or mutating state on failure
    return {
      status,
      body: {
        ok: false,
        code,
        error: errorMessage,
        canRetry: true,
        fallbackAvailable: true,
      },
    };
  }
}

export function handleTutorSolution(payload) {
  const { sessionState: rawState = {} } = payload || {};
  const sessionState = normalizeSessionState(rawState);

  if (sessionState.sessionComplete || sessionState.turnCount >= MAX_TURNS) {
    return {
      status: 400,
      body: {
        ok: false,
        code: 'SESSION_COMPLETE',
        error: 'This learning run is already complete. Start a new run to practice again.',
      },
    };
  }

  const outcome = applyShowSolution(sessionState);
  return { status: 200, body: { ok: true, ...outcome } };
}
