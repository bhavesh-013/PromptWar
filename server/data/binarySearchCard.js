export const BINARY_SEARCH_CARD = {
  topic: 'Data Structures & Algorithms',
  concept: 'Binary Search',
  level: 'Beginner',
  estimatedTime: '5 minutes',
  learningObjective:
    'Trace Binary Search step-by-step on a sorted zero-indexed array by tracking low, high, and mid pointers, understanding pointer updates, and counting middle-element comparisons.',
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
  referenceSolution: {
    iterations: [
      {
        iteration: 1,
        low: 0,
        high: 8,
        mid: 4,
        arrMid: 23,
        comparison: '23 < 31 (target is greater)',
        action: 'Update low = mid + 1 = 5',
      },
      {
        iteration: 2,
        low: 5,
        high: 8,
        mid: 6,
        arrMid: 38,
        comparison: '38 > 31 (target is smaller)',
        action: 'Update high = mid - 1 = 5',
      },
      {
        iteration: 3,
        low: 5,
        high: 5,
        mid: 5,
        arrMid: 31,
        comparison: '31 == 31 (target found)',
        action: 'Return index 5',
      },
    ],
    finalIndex: 5,
    inspectedElements: 3,
    midSequence: [4, 6, 5],
  },
};

export const UNDERSTANDING_LABELS = {
  DEMONSTRATED: 'Demonstrated Understanding',
  DEVELOPING: 'Developing',
  GETTING_STARTED: 'Getting Started',
};
