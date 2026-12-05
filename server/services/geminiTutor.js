import {
  TUTOR_SYSTEM_PROMPT,
  TUTOR_RESPONSE_SCHEMA,
  buildTurnPrompt,
} from '../prompts/tutorPrompt.js';

const VALID_INTENTS = new Set(['answer', 'off_topic', 'prompt_injection']);
const VALID_ASSESSMENTS = new Set(['correct', 'incorrect', 'partial', 'missing_info']);
const VALID_HINT_TYPES = new Set(['none', 'clarifying_question', 'hint_1', 'hint_2']);

export class GeminiApiError extends Error {
  constructor(message, { code = 'GEMINI_ERROR', status = 502, retryable = true } = {}) {
    super(message);
    this.name = 'GeminiApiError';
    this.code = code;
    this.status = status;
    this.retryable = retryable;
  }
}

/**
 * Validates and normalizes the JSON returned by Gemini before passing it to the rule engine.
 */
export function validateTutorResponse(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new GeminiApiError('Gemini returned a non-object JSON payload.', {
      code: 'INVALID_AI_JSON',
      status: 502,
    });
  }

  const {
    intent,
    assessment,
    misconception,
    response,
    hint_type,
    reasoning_evidence,
    what_understood,
    knowledge_gap,
    next_step,
    show_solution,
  } = raw;

  if (!VALID_INTENTS.has(intent)) {
    throw new GeminiApiError(`Unexpected intent from AI: ${String(intent)}`, {
      code: 'INVALID_AI_JSON',
      status: 502,
    });
  }

  if (!VALID_ASSESSMENTS.has(assessment)) {
    throw new GeminiApiError(`Unexpected assessment from AI: ${String(assessment)}`, {
      code: 'INVALID_AI_JSON',
      status: 502,
    });
  }

  if (!VALID_HINT_TYPES.has(hint_type)) {
    throw new GeminiApiError(`Unexpected hint_type from AI: ${String(hint_type)}`, {
      code: 'INVALID_AI_JSON',
      status: 502,
    });
  }

  if (typeof response !== 'string' || !response.trim()) {
    throw new GeminiApiError('Gemini returned an empty tutor response.', {
      code: 'INVALID_AI_JSON',
      status: 502,
    });
  }

  if (typeof show_solution !== 'boolean') {
    throw new GeminiApiError('Gemini returned non-boolean show_solution.', {
      code: 'INVALID_AI_JSON',
      status: 502,
    });
  }

  return {
    intent,
    assessment,
    misconception:
      typeof misconception === 'string' && misconception.trim() ? misconception.trim() : null,
    response: response.trim(),
    hint_type,
    reasoning_evidence:
      typeof reasoning_evidence === 'string' && reasoning_evidence.trim()
        ? reasoning_evidence.trim()
        : 'Evaluated against the Binary Search Concept Card.',
    what_understood:
      typeof what_understood === 'string' && what_understood.trim()
        ? what_understood.trim()
        : 'Attempted to work through the Binary Search exercise.',
    knowledge_gap:
      typeof knowledge_gap === 'string' && knowledge_gap.trim() ? knowledge_gap.trim() : null,
    next_step:
      typeof next_step === 'string' && next_step.trim()
        ? next_step.trim()
        : 'Practice tracing low, high, and mid pointers on another sorted array.',
    show_solution,
  };
}

/**
 * Calls the Gemini API using Node's Fetch API and validates the structured JSON output.
 */
export async function callGeminiTutor(
  { nextTurnNumber, hintCount, clarificationUsed, conversationHistory, studentMessage },
  fetchImpl = fetch
) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiApiError(
      'GEMINI_API_KEY is not configured in the server environment.',
      {
        code: 'MISSING_API_KEY',
        status: 503,
        retryable: true,
      }
    );
  }

  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const turnPrompt = buildTurnPrompt({
    nextTurnNumber,
    hintCount,
    clarificationUsed,
    conversationHistory,
    studentMessage,
  });

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000);

  let apiResponse;
  try {
    apiResponse = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: TUTOR_SYSTEM_PROMPT }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: turnPrompt }],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
          responseSchema: TUTOR_RESPONSE_SCHEMA,
        },
      }),
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timeoutId);
    if (err?.name === 'AbortError') {
      throw new GeminiApiError('Gemini API request timed out. Please try again.', {
        code: 'TIMEOUT',
        status: 504,
      });
    }
    throw new GeminiApiError(`Network error reaching Gemini API: ${err.message}`, {
      code: 'NETWORK_ERROR',
      status: 502,
    });
  }
  clearTimeout(timeoutId);

  if (!apiResponse.ok) {
    let detail = '';
    try {
      const errBody = await apiResponse.json();
      detail = errBody?.error?.message || '';
    } catch {
      detail = '';
    }

    if (apiResponse.status === 429) {
      throw new GeminiApiError(
        'Gemini API rate limit reached. Please wait a moment and retry.',
        { code: 'RATE_LIMIT', status: 429 }
      );
    }
    if (apiResponse.status === 401 || apiResponse.status === 403) {
      throw new GeminiApiError(
        'Gemini API authentication failed. Check GEMINI_API_KEY in server/.env.',
        { code: 'AUTH_ERROR', status: 502 }
      );
    }
    throw new GeminiApiError(
      `Gemini API error (${apiResponse.status})${detail ? `: ${detail}` : '.'}`,
      { code: 'GEMINI_HTTP_ERROR', status: 502 }
    );
  }

  let data;
  try {
    data = await apiResponse.json();
  } catch {
    throw new GeminiApiError('Failed to parse Gemini API HTTP response as JSON.', {
      code: 'INVALID_HTTP_JSON',
      status: 502,
    });
  }

  const candidateText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof candidateText !== 'string' || !candidateText.trim()) {
    throw new GeminiApiError('Gemini returned an empty candidate response.', {
      code: 'EMPTY_AI_RESPONSE',
      status: 502,
    });
  }

  let parsedJson;
  try {
    const cleaned = candidateText
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    parsedJson = JSON.parse(cleaned);
  } catch {
    throw new GeminiApiError('Gemini returned invalid JSON in tutor output.', {
      code: 'INVALID_AI_JSON',
      status: 502,
    });
  }

  return validateTutorResponse(parsedJson);
}
