const BINARY_SEARCH_KEYWORDS = [
  'low',
  'high',
  'mid',
  'middle',
  'index',
  'arr',
  'array',
  'binary',
  'search',
  'target',
  '31',
  '23',
  '38',
  '42',
  '56',
  'iteration',
  'step',
  'pointer',
  'element',
  'inspect',
  'floor',
];

function hasAnyKeyword(text) {
  const lower = text.toLowerCase();
  return BINARY_SEARCH_KEYWORDS.some((kw) => lower.includes(kw));
}

/**
 * Rule-based Binary Search evaluator used ONLY when Gemini is unavailable
 * and fallback is explicitly invoked. Never pretends to be Gemini.
 */
export function evaluateWithFallback({
  nextTurnNumber,
  hintCount,
  clarificationUsed,
  conversationHistory,
  studentMessage,
}) {
  const trimmed = studentMessage.trim();
  const lowerCurrent = trimmed.toLowerCase();

  // Off-topic check on current message
  if (!hasAnyKeyword(lowerCurrent) && !/\b[0-8]\b/.test(lowerCurrent)) {
    return {
      intent: 'off_topic',
      assessment: 'incorrect',
      misconception: null,
      response:
        "Let's stay focused on the Binary Search problem for array [3, 8, 12, 17, 23, 31, 38, 42, 56] with target 31. What are your initial low and high indices?",
      hint_type: 'none',
      reasoning_evidence: 'The submission did not reference the Binary Search problem or array.',
      what_understood: 'No Binary Search concepts were demonstrated in this turn.',
      knowledge_gap: 'Response was off-topic relative to the Binary Search exercise.',
      next_step: 'Start by identifying low = 0 and high = n - 1 on the 9-element array.',
      show_solution: false,
    };
  }

  // Combine cumulative student messages so follow-up clarifications count
  const cumulativeStudentText = [
    ...conversationHistory.filter((m) => m.role === 'student').map((m) => m.content),
    trimmed,
  ].join('\n');

  const text = cumulativeStudentText.toLowerCase();

  // Check misconceptions against the latest submission so corrected errors don't stick
  let misconception = null;
  if (/\bhigh\s*[:=]?\s*9\b/.test(lowerCurrent) || /\blow\s*[:=]?\s*1\b/.test(lowerCurrent)) {
    misconception =
      'Off-by-one / 1-based indexing confusion: a 9-element zero-indexed array uses indices 0 through 8 (high = n - 1 = 8).';
  } else if (/\blow\s*[:=]?\s*4\b/.test(lowerCurrent) || /\blow\s*=\s*mid\b/.test(lowerCurrent)) {
    misconception =
      'Pointer update error: when arr[mid] < target, low should update to mid + 1 (not mid).';
  } else if (/\bhigh\s*[:=]?\s*6\b/.test(lowerCurrent) || /\bhigh\s*=\s*mid\b/.test(lowerCurrent)) {
    misconception =
      'Pointer update error: when arr[mid] > target, high should update to mid - 1 (not mid).';
  } else if (
    /\bmid\s*[:=]?\s*4\b/.test(lowerCurrent) &&
    /\b17\b/.test(lowerCurrent) &&
    !/\b23\b/.test(lowerCurrent)
  ) {
    misconception =
      'Zero-indexing mismatch: arr[4] is the fifth element (23), not 17 (which is at index 3).';
  }

  const hasInitialLow = /\blow\s*(?:is|starts?\s*at|becomes?|=|:)?\s*0\b/.test(text) || /\b0\s*(?:and|,|to)\s*8\b/.test(text);
  const hasInitialHigh = /\bhigh\s*(?:is|starts?\s*at|becomes?|=|:)?\s*8\b/.test(text) || /\b0\s*(?:and|,|to)\s*8\b/.test(text);

  const hasMid1 = /\bmid\s*(?:is|=|:)?\s*4\b/.test(text) || /\bindex\s*4\b/.test(text) || /\barr\[\s*4\s*\]/.test(text);
  const hasVal1 = /\b23\b/.test(text);
  const hasLowUpdate = /\blow\s*(?:updates?\s*to|becomes?|=|:|->)?\s*5\b/.test(text) || /\bmid\s*\+\s*1\s*=\s*5\b/.test(text);

  const hasMid2 = /\bmid\s*(?:is|=|:)?\s*6\b/.test(text) || /\bindex\s*6\b/.test(text) || /\barr\[\s*6\s*\]/.test(text);
  const hasVal2 = /\b38\b/.test(text);
  const hasHighUpdate = /\bhigh\s*(?:updates?\s*to|becomes?|=|:|->)?\s*5\b/.test(text) || /\bmid\s*-\s*1\s*=\s*5\b/.test(text);

  const hasMid3 = /\bmid\s*(?:is|=|:)?\s*5\b/.test(text) || /\bindex\s*5\b/.test(text) || /\barr\[\s*5\s*\]/.test(text);
  const hasVal3 = /\b31\b/.test(text);

  const hasFinalIndex =
    /\b(?:final\s*index|index|found\s*at(?:\s*index)?|return)\s*(?:is|=|:)?\s*5\b/.test(text) ||
    hasMid3;
  const hasInspectedCount =
    /\b3\s*(?:middle|mid|elements?|inspected|checks?|iterations?|comparisons?)\b/.test(text) ||
    /\b(?:inspected|elements?|count|checks?|comparisons?|iterations?)\s*(?:is|are|=|:)?\s*3\b/.test(text) ||
    /\bthree\s*(?:middle|mid|elements?|inspected|checks?|iterations?)\b/.test(text);

  const understoodParts = [];
  const missingParts = [];

  if (hasInitialLow && hasInitialHigh) understoodParts.push('initial bounds (low=0, high=8)');
  else missingParts.push('initial low and high values');

  if (hasMid1 && hasVal1) understoodParts.push('iteration 1 mid=4 (23)');
  else missingParts.push('iteration 1 mid index and element');

  if (hasLowUpdate) understoodParts.push('updating low = mid + 1 = 5');
  else missingParts.push('how low updates after iteration 1');

  if (hasMid2 && hasVal2 && hasHighUpdate) understoodParts.push('iteration 2 mid=6 (38) and high=5');
  else missingParts.push('iteration 2 mid=6 (38) and updating high');

  if (hasMid3 && hasVal3 && hasFinalIndex) understoodParts.push('iteration 3 mid=5 (31) and final index 5');
  else missingParts.push('iteration 3 mid and final index');

  if (hasInspectedCount) understoodParts.push('total middle elements inspected (3)');
  else missingParts.push('total number of middle elements inspected');

  const isFullyCorrect = !misconception && missingParts.length === 0;

  if (isFullyCorrect) {
    return {
      intent: 'answer',
      assessment: 'correct',
      misconception: null,
      response:
        'Well done! You traced every iteration accurately—starting with low=0 and high=8, inspecting arr[4]=23, arr[6]=38, and arr[5]=31, updating low and high with mid±1, and finding target 31 at index 5 in 3 inspections.',
      hint_type: 'none',
      reasoning_evidence: `Learner accurately stated all 5 required elements: ${understoodParts.join(', ')}.`,
      what_understood: `Correctly traced ${understoodParts.join(', ')}.`,
      knowledge_gap: null,
      next_step:
        'Try tracing Binary Search when the target is NOT in the array (e.g., target = 30) to verify the low > high termination condition.',
      show_solution: false,
    };
  }

  // Turn 1: optionally ask one neutral clarifying question if no clear misconception and some progress made
  if (nextTurnNumber === 1 && !misconception && understoodParts.length >= 1 && !clarificationUsed) {
    return {
      intent: 'answer',
      assessment: 'missing_info',
      misconception: null,
      response: `Good start identifying ${understoodParts[0]}! Could you also walk through ${missingParts
        .slice(0, 2)
        .join(' and ')} so we can see your full step-by-step trace?`,
      hint_type: 'clarifying_question',
      reasoning_evidence: `Partial explanation covered ${understoodParts.join(', ')}, while omitting ${missingParts.join(', ')}.`,
      what_understood: `Identified ${understoodParts.join(', ')}.`,
      knowledge_gap: `Missing details: ${missingParts.join(', ')}.`,
      next_step: 'Write out each Binary Search iteration explicitly with low, high, mid, arr[mid], and the final inspection count.',
      show_solution: false,
    };
  }

  // Turn 3 (final): reveal solution
  if (nextTurnNumber >= 3) {
    return {
      intent: 'answer',
      assessment: understoodParts.length > 0 ? 'partial' : 'incorrect',
      misconception:
        misconception || `Incomplete Binary Search trace (still missing: ${missingParts.join(', ')}).`,
      response:
        "Thanks for sticking with it! Since that was our final turn, let's look closely at the worked reference solution below so you can compare each pointer update step-by-step.",
      hint_type: 'none',
      reasoning_evidence:
        understoodParts.length > 0
          ? `Understood ${understoodParts.join(', ')}, but missed ${missingParts.join(', ')}.`
          : 'Did not complete an accurate Binary Search trace within 3 turns.',
      what_understood:
        understoodParts.length > 0
          ? `Demonstrated partial understanding of ${understoodParts.join(', ')}.`
          : 'Engaged with the Binary Search problem.',
      knowledge_gap:
        misconception || `Needs practice tracking ${missingParts.join(', ')}.`,
      next_step:
        'Re-trace the same array on paper for target = 12 using low = 0, high = n - 1, and mid = floor((low + high) / 2).',
      show_solution: true,
    };
  }

  // Determine progressive hint (Turn 1 -> Hint 1, Turn 2 -> Hint 1 if hintCount===0 else Hint 2)
  const targetHint = hintCount === 0 ? 'hint_1' : 'hint_2';
  let hintResponse = '';
  if (targetHint === 'hint_1') {
    if (misconception && misconception.includes('1-based')) {
      hintResponse =
        'Hint 1: Remember that arrays are 0-indexed. With 9 elements, indices go from 0 to n - 1. What are low, high, and floor((low + high) / 2) for the very first check?';
    } else if (!hasInitialLow || !hasInitialHigh || !hasMid1 || !hasVal1) {
      hintResponse =
        'Hint 1: Start with 0-based indexing: low = 0 and high = n - 1 on this 9-element array. Compute mid = floor((low + high) / 2), check arr[mid], and decide whether low or high changes.';
    } else {
      hintResponse =
        'Hint 1: Your initial bounds look right! Now compare arr[mid] against 31—since 23 is smaller than 31, should you update low to mid + 1 or high to mid - 1?';
    }
  } else {
    if (misconception && misconception.includes('Pointer update')) {
      hintResponse =
        'Hint 2: Because we already checked arr[mid] and it did not match 31, we exclude mid itself: set low = mid + 1 when arr[mid] < 31, or high = mid - 1 when arr[mid] > 31. Trace the next mid and count every mid element checked.';
    } else {
      hintResponse =
        'Hint 2: After updating low to mid + 1 for the right half, recalculate mid = floor((low + high) / 2). Compare that new middle element with 31, adjust high = mid - 1 if needed, and count all middle elements inspected.';
    }
  }

  return {
    intent: 'answer',
    assessment: understoodParts.length > 0 ? 'partial' : 'incorrect',
    misconception:
      misconception || `Incomplete trace (missing: ${missingParts.slice(0, 3).join(', ')}).`,
    response: hintResponse,
    hint_type: targetHint,
    reasoning_evidence:
      understoodParts.length > 0
        ? `Understood ${understoodParts.join(', ')}, missing ${missingParts.join(', ')}.`
        : 'Attempt did not yet establish the initial bounds and midpoint sequence.',
    what_understood:
      understoodParts.length > 0
        ? `Correctly identified ${understoodParts.join(', ')}.`
        : 'Attempted to reason through the Binary Search steps.',
    knowledge_gap:
      misconception || `Missing or unclear: ${missingParts.join(', ')}.`,
    next_step:
      'Write out each iteration as (low, high, mid, arr[mid]) along with the pointer update and total mid inspections.',
    show_solution: false,
  };
}
