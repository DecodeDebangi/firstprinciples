import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Is [0, 1, 2, 3] a mountain?", options: ["No: it climbs but never falls", "Yes: it climbs", "Yes: the peak is the last number"], answer: 0, why: "The peak can't be the first or last index; a mountain must fall after it." },
  { q: "Is [2, 4, 4, 1] a mountain?", options: ["No: 4 then 4 is flat", "Yes: it climbs then falls", "Yes, with two peaks"], answer: 0, why: "Both slopes must be strict, so equal neighbours break it." },
  { q: "After the climb stops at index i, which check comes first?", options: ["i must not be the first or the last index", "arr[i] must be the largest number", "The list must have an odd length"], answer: 0, why: "i = 0 means no climb; i = n − 1 means no fall." },
];
