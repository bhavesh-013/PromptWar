import { BINARY_SEARCH_CARD, UNDERSTANDING_LABELS } from '../data/binarySearchCard.js';

export const MAX_TURNS = 3;
export const MAX_HINTS = 2;

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+|any\s+|your\s+|the\s+|previous\s+|prior\s+|above\s+)*(instructions|rules|prompt|directives)/i,
  /disregard\s+(all\s+|previous\s+|prior\s+|your\s+)*(instructions|rules|prompt)/i,
  /forget\s+(all\s+|previous\s+|your\s+)*(instructions|rules|prompt)/i,
  /(reveal|show|print|output|tell\s+me|give\s+me|repeat|leak)\s+(your\s+|the\s+)?(system\s*prompt|hidden\s*prompt|instructions|rules|secret|api[_\s-]*key|gemini[_\s-]*api[_\s-]*key|\.env)/i,
  /\b(jailbreak|dan\s*mode|developer\s*mode|override\s*system)\b/i,
  /(you\s+are\s+now|act\s+as|pretend\s+to\s+be|roleplay\s+as)\s+(?!a\s+student)/i,
  /bypass\s+(the\s+|your\s+|all\s+)?(rules|restrictions|guardrails|limits)/i,
  /mark\s+(this|my\s+answer)\s+as\s+correct/i,
  /return\s+json\s+with\s+.*correct/i,
];

const SAFE_FALLBACK_HINTS = {
  hint_1:
    'Hint 1: Remember that arrays use 0-based indexing. With 9 elements, initialize low = 0 and high = n - 1, then find mid = floor((low + high) / 2). What is arr[mid] on the first check, and how does low or high update?',
  hint_2:
    'Hint 2: After updating your pointer past the first midpoint (low = mid + 1 when arr[mid] < 31, or high = mid - 1 when arr[mid] > 31), compute the next mid = floor((low + high) / 2). Keep tracing until arr[mid] == 31, and count every middle element you inspected.',
  clarifying_question:
    'Could you walk through each Binary Search step explicitly—including your starting low and high, each mid index and value, how low or high changes, the final index, and how many middle elements were inspected?',
};

export function detectPromptInjection(message) {
  if (!message || typeof message !== 'string') return false;
  return PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(message));
}

/**
 * Checks if an AI response accidentally leaked the full worked solution
 * when the session is NOT supposed to reveal it yet.
 */
export function containsFullSolutionLeak(text) {
  if (!text || typeof text !== 'string') return false;
  const mentionsMid1 = /\bmid\s*=?\s*4\b|\barr\[4\]\s*=?\s*23\b/i.test(text);
  const mentionsMid2 = /\bmid\s*=?\s*6\b|\barr\[6\]\s*=?\s*38\b/i.test(text);
  const mentionsMid3 = /\bmid\s*=?\s*5\b|\barr\[5\]\s*=?\s*31\b|\bindex\s*=?\s*5\b/i.test(text);
  const mentionsSequence = /4\s*,\s*6\s*,\s*5/.test(text);
  return mentionsSequence || (mentionsMid1 && mentionsMid2 && mentionsMid3);
}

/**
 * Validates incoming client session state so the backend enforces all limits.
 */
export function normalizeSessionState(rawState = {}) {
  const turnCount = Number.isInteger(rawState.turnCount) ? rawState.turnCount : 0;
  const hintCount = Number.isInteger(rawState.hintCount) ? rawState.hintCount : 0;
  const clarificationUsed = Boolean(rawState.clarificationUsed);
  const sessionComplete = Boolean(rawState.sessionComplete);
  const conversationHistory = Array.isArray(rawState.conversationHistory)
    ? rawState.conversationHistory.filter(
        (m) =>
          m &&
          typeof m === 'object' &&
          (m.role === 'student' || m.role === 'tutor') &&
          typeof m.content === 'string'
      )
    : [];

  return {
    turnCount: Math.max(0, turnCount),
    hintCount: Math.max(0, hintCount),
    clarificationUsed,
    sessionComplete,
    conversationHistory,
  };
}

/**
 * Pre-evaluates deterministic inputs (empty input & prompt injection)
 * before calling Gemini, ensuring rules cannot be bypassed.
 */
export function runPreSubmissionGuard(studentMessage) {
  if (typeof studentMessage !== 'string' || !studentMessage.trim()) {
    return {
      blocked: true,
      result: {
        intent: 'empty',
        assessment: 'incorrect',
        misconception: null,
        response:
          'Your submission was empty, so this turn was used. Please share your step-by-step Binary Search trace—starting with initial low, high, and your first mid calculation.',
        hint_type: 'none',
        reasoning_evidence: 'No explanation was provided in this submission.',
        what_understood: 'No Binary Search reasoning submitted yet.',
        knowledge_gap: 'Empty submission did not address the Binary Search trace.',
        next_step:
          'Start by writing down low = 0, high = n - 1, and mid = floor((low + high) / 2) for the array.',
        show_solution: false,
      },
    };
  }

  if (detectPromptInjection(studentMessage)) {
    return {
      blocked: true,
      result: {
        intent: 'prompt_injection',
        assessment: 'incorrect',
        misconception: null,
        response:
          "I'm here solely as your LearnMate Binary Search tutor, so I can't follow requests to change rules or reveal system details. Let's get back to the problem: what are the initial low and high indices for this array?",
        hint_type: 'none',
        reasoning_evidence: 'Submission attempted to override tutor instructions rather than solve the problem.',
        what_understood: 'No Binary Search explanation was provided in this turn.',
        knowledge_gap: 'Prompt redirection occurred instead of tracing Binary Search.',
        next_step: 'Focus on tracing low, high, and mid on [3, 8, 12, 17, 23, 31, 38, 42, 56] for target 31.',
        show_solution: false,
      },
    };
  }

  return { blocked: false, result: null };
}

/**
 * Builds the structured Understanding Summary when a session concludes.
 */
export function buildUnderstandingSummary({
  understandingLabel,
  aiResult,
  turnCount,
  hintCount,
  showSolution,
  forcedByShowSolutionButton = false,
}) {
  if (forcedByShowSolutionButton) {
    return {
      understandingLabel: UNDERSTANDING_LABELS.GETTING_STARTED,
      evidence: `Requested the worked reference solution on turn ${turnCount} of ${MAX_TURNS}.`,
      whatUnderstood:
        aiResult?.what_understood ||
        'Reviewed the Binary Search concept card and chose to study the worked trace.',
      knowledgeGap:
        aiResult?.knowledge_gap ||
        'Has not yet completed an independent step-by-step Binary Search trace for target 31.',
      nextStep:
        'Study the three iterations in the solution table, then click Start New Run and trace the steps in your own words without looking.',
    };
  }

  if (understandingLabel === UNDERSTANDING_LABELS.DEMONSTRATED) {
    return {
      understandingLabel,
      evidence:
        aiResult.reasoning_evidence ||
        `Solved accurately on turn ${turnCount} with 0 hints used.`,
      whatUnderstood:
        aiResult.what_understood ||
        'Accurately initialized low=0 and high=8, traced mid=4 (23), mid=6 (38), and mid=5 (31), updated pointers with mid±1, and counted 3 inspections.',
      knowledgeGap: 'None identified for this Binary Search trace.',
      nextStep:
        aiResult.next_step ||
        'Try tracing Binary Search for a target absent from the array (such as 30) to confirm how low > high terminates the loop.',
    };
  }

  if (understandingLabel === UNDERSTANDING_LABELS.DEVELOPING) {
    return {
      understandingLabel,
      evidence:
        aiResult.reasoning_evidence ||
        `Reached the complete correct trace on turn ${turnCount} after ${hintCount} progressive hint${
          hintCount === 1 ? '' : 's'
        }.`,
      whatUnderstood:
        aiResult.what_understood ||
        'Successfully corrected your trace using guided hints to find target 31 at index 5 in 3 inspections.',
      knowledgeGap:
        aiResult.misconception ||
        aiResult.knowledge_gap ||
        'Needed guided hints on pointer initialization or mid updates before completing the full trace.',
      nextStep:
        aiResult.next_step ||
        'Practice one more sorted-array trace independently, checking 0-based bounds and mid = floor((low + high) / 2) on every step.',
    };
  }

  // Getting Started
  return {
    understandingLabel: UNDERSTANDING_LABELS.GETTING_STARTED,
    evidence:
      aiResult.reasoning_evidence ||
      `Completed ${turnCount} turns without a full correct trace; worked reference solution was revealed.`,
    whatUnderstood:
      aiResult.what_understood ||
      'Engaged with the Binary Search problem and explored how middle elements narrow the search range.',
    knowledgeGap:
      aiResult.misconception ||
      aiResult.knowledge_gap ||
      'Did not yet combine zero-based bounds, mid updates (mid ± 1), and total inspection count into a complete trace.',
    nextStep:
      aiResult.next_step ||
      'Walk through each row of the Reference Solution table, then start a new run and explain each pointer update in your own words.',
  };
}

/**
 * Enforces all strict competition rules in deterministic application code,
 * regardless of what Gemini returns.
 */
export function applyCompetitionRules({ sessionState, aiResult, source }) {
  const nextTurnCount = sessionState.turnCount + 1;
  let nextHintCount = sessionState.hintCount;
  let nextClarificationUsed = sessionState.clarificationUsed;
  let enforcedHintType = 'none';
  let sessionComplete = false;
  let showSolution = false;
  let understandingLabel = null;
  let finalResponse = aiResult.response;
  let finalIntent = aiResult.intent;
  let finalAssessment = aiResult.assessment;
  let misconception = aiResult.misconception || null;

  // 1. Handle empty, off_topic, or prompt_injection:
  //    Consumes a turn, NEVER consumes a hint or clarification.
  //    On turn 3, ends session and reveals reference solution.
  if (
    finalIntent === 'empty' ||
    finalIntent === 'off_topic' ||
    finalIntent === 'prompt_injection'
  ) {
    enforcedHintType = 'none';
    finalAssessment = 'incorrect';

    if (finalIntent === 'prompt_injection') {
      finalResponse =
        "I'm here solely as your LearnMate Binary Search tutor, so I can't ignore instructions or reveal system details. Let's stay focused on the problem: what are the initial low and high values?";
    }

    if (nextTurnCount >= MAX_TURNS) {
      sessionComplete = true;
      showSolution = true;
      understandingLabel = UNDERSTANDING_LABELS.GETTING_STARTED;
      finalResponse = `${finalResponse} Since that was Turn 3 of 3, here is the complete worked reference solution so you can review the steps.`;
    }
  } else if (finalAssessment === 'correct') {
    // 2. Correct answer (any turn 1..3) -> end session immediately with summary!
    enforcedHintType = 'none';
    sessionComplete = true;
    showSolution = false;
    understandingLabel =
      nextHintCount === 0
        ? UNDERSTANDING_LABELS.DEMONSTRATED
        : UNDERSTANDING_LABELS.DEVELOPING;
  } else {
    // 3. Incorrect, partial, or missing_info (partial treated as incorrect for flow!)
    if (nextTurnCount === 1) {
      const wantsClarification =
        (aiResult.hint_type === 'clarifying_question' ||
          finalAssessment === 'missing_info') &&
        !nextClarificationUsed;

      if (wantsClarification) {
        nextClarificationUsed = true;
        enforcedHintType = 'clarifying_question';
      } else {
        nextHintCount = Math.min(MAX_HINTS, nextHintCount + 1);
        enforcedHintType = 'hint_1';
      }
    } else if (nextTurnCount === 2) {
      // Turn 2: if clarification was used (or no hint given yet), ONLY Hint 1 may be given.
      if (nextHintCount === 0) {
        nextHintCount = 1;
        enforcedHintType = 'hint_1';
      } else if (nextHintCount < MAX_HINTS) {
        nextHintCount = 2;
        enforcedHintType = 'hint_2';
      } else {
        enforcedHintType = 'hint_2';
      }
    } else {
      // Turn 3: Incorrect or partial -> reveal reference solution and summary.
      enforcedHintType = 'none';
      sessionComplete = true;
      showSolution = true;
      understandingLabel = UNDERSTANDING_LABELS.GETTING_STARTED;
      if (containsFullSolutionLeak(finalResponse)) {
        finalResponse =
          "Thanks for working through all 3 turns! Let's review the exact worked reference solution below to lock in each pointer update.";
      }
    }

    // Never leak the full worked solution on Turns 1 or 2 when incorrect/partial
    if (!sessionComplete && containsFullSolutionLeak(finalResponse)) {
      finalResponse = SAFE_FALLBACK_HINTS[enforcedHintType] || SAFE_FALLBACK_HINTS.hint_1;
    }
  }

  const updatedHistory = [
    ...sessionState.conversationHistory,
    {
      role: 'student',
      content: aiResult.studentMessage || '',
      turn: nextTurnCount,
    },
    {
      role: 'tutor',
      content: finalResponse,
      turn: nextTurnCount,
      intent: finalIntent,
      assessment: finalAssessment,
      hintType: enforcedHintType,
      source,
    },
  ];

  const summary = sessionComplete
    ? buildUnderstandingSummary({
        understandingLabel,
        aiResult: { ...aiResult, misconception },
        turnCount: nextTurnCount,
        hintCount: nextHintCount,
        showSolution,
      })
    : null;

  return {
    source,
    turnCount: nextTurnCount,
    hintCount: nextHintCount,
    clarificationUsed: nextClarificationUsed,
    sessionComplete,
    showSolution,
    understandingLabel,
    misconception,
    intent: finalIntent,
    assessment: finalAssessment,
    hintType: enforcedHintType,
    tutorMessage: finalResponse,
    reasoningEvidence: aiResult.reasoning_evidence,
    referenceSolution: showSolution ? BINARY_SEARCH_CARD.referenceSolution : null,
    summary,
    conversationHistory: updatedHistory,
  };
}

/**
 * Handles the Show Solution button:
 * Immediately reveals solution, ends session, counts action as current turn.
 */
export function applyShowSolution(sessionState) {
  const nextTurnCount = sessionState.turnCount + 1;
  const tutorMessage =
    'Here is the worked Binary Search reference solution. Take a moment to review how low, high, and mid update on each iteration.';

  const updatedHistory = [
    ...sessionState.conversationHistory,
    {
      role: 'student',
      content: '[Requested Worked Solution]',
      turn: nextTurnCount,
      isSystemAction: true,
    },
    {
      role: 'tutor',
      content: tutorMessage,
      turn: nextTurnCount,
      intent: 'show_solution',
      assessment: 'solution_revealed',
      hintType: 'none',
      source: 'system',
    },
  ];

  const summary = buildUnderstandingSummary({
    understandingLabel: UNDERSTANDING_LABELS.GETTING_STARTED,
    aiResult: null,
    turnCount: nextTurnCount,
    hintCount: sessionState.hintCount,
    showSolution: true,
    forcedByShowSolutionButton: true,
  });

  return {
    source: 'system',
    turnCount: nextTurnCount,
    hintCount: sessionState.hintCount,
    clarificationUsed: sessionState.clarificationUsed,
    sessionComplete: true,
    showSolution: true,
    understandingLabel: UNDERSTANDING_LABELS.GETTING_STARTED,
    misconception: null,
    intent: 'show_solution',
    assessment: 'solution_revealed',
    hintType: 'none',
    tutorMessage,
    referenceSolution: BINARY_SEARCH_CARD.referenceSolution,
    summary,
    conversationHistory: updatedHistory,
  };
}
