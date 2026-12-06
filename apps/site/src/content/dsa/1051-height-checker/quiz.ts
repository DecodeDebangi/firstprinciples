import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why can counting sort beat O(n log n) here?", options: ["Heights only take 100 values, so counting them replaces comparing them", "The list is always short", "Counting sort compares faster"], answer: 0, why: "With a small value range, reading counts from low to high gives the sorted order in O(n + range)." },
  { q: "heights = [1, 1, 4, 2, 1, 3]. How many are out of place?", options: ["3", "2", "4"], answer: 0, why: "Sorted is [1, 1, 1, 2, 3, 4]; positions 2, 4 and 5 differ." },
  { q: "What does the problem count?", options: ["Positions where the actual height differs from the sorted order", "The swaps needed to sort", "People taller than their neighbours"], answer: 0, why: "It compares position by position with the sorted line-up." },
];
