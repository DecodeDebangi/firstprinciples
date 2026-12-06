import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why sort equal starts by end, longest first?", options: ["So [1, 9] comes before [1, 4] and covers it", "To keep the list stable", "It doesn't matter"], answer: 0, why: "With [1, 4] first, [1, 9] would reach further and both would be kept." },
  { q: "After sorting, when is an interval covered?", options: ["When its end is no further than the furthest end so far", "When it overlaps the previous one", "When its start equals the previous start"], answer: 0, why: "Every earlier interval starts no later, so reaching as far right means containing it." },
  { q: "Is [2, 5] covered by [2, 5]?", options: ["The intervals are all different, so it doesn't come up", "Yes, always", "No, never"], answer: 0, why: "The problem gives distinct intervals." },
];
