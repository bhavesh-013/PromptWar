export const LESSON_DATA = {
  topic: 'Data Structures & Algorithms',
  concept: 'Binary Search',
  level: 'Beginner',
  estimatedTime: '5 minutes',
  learningObjective:
    'Trace Binary Search step-by-step on a sorted zero-indexed array by tracking low, high, and mid pointers, explaining pointer updates, and counting middle-element inspections.',
  problem: {
    array: [3, 8, 12, 17, 23, 31, 38, 42, 56],
    target: 31,
    requirements: [
      'Initial low and high values.',
      'Mid index and corresponding array element in every iteration.',
      'How low or high changes.',
      'Final index.',
      'Number of middle elements inspected.',
    ],
  },
  conceptNotes: [
    'Binary Search works on sorted arrays.',
    'Initialize low = 0 and high = n - 1.',
    'mid = floor((low + high) / 2).',
    'If arr[mid] equals target, found.',
    'If arr[mid] is smaller, low = mid + 1.',
    'If arr[mid] is greater, high = mid - 1.',
    'Repeat while low <= high.',
    'If low > high, target is absent.',
    'Time complexity: O(log n).',
    'Iterative auxiliary space: O(1).',
    'Array indexing starts at zero.',
    'Assume distinct elements.',
  ],
};

export const INITIAL_TUTOR_MESSAGE = {
  role: 'tutor',
  turn: 0,
  hintType: 'none',
  source: 'system',
  content:
    'Welcome! Before checking any solution, walk me through how Binary Search finds 31 in the sorted array [3, 8, 12, 17, 23, 31, 38, 42, 56]. Include your initial low and high values, each mid index and arr[mid], how low or high updates, the final index, and how many middle elements were inspected.',
};

export function createInitialSessionState() {
  return {
    turnCount: 0,
    hintCount: 0,
    clarificationUsed: false,
    conversationHistory: [],
    sessionComplete: false,
    understandingLabel: null,
    misconception: null,
    showSolution: false,
    referenceSolution: null,
    summary: null,
  };
}
