import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "What is the answer for [2, 2, 2]?", options: ["3", "1", "0"], answer: 0, why: "Strictly increasing means no two equal numbers, so the longest length is 1, and each of the three 2s is one such subsequence." },
  { q: "The longest length is 4. Two indexes end runs of length 4, with counts 2 and 3. What's the answer?", options: ["5", "3", "6"], answer: 0, why: "The runs end at different places, so their counts add: 2 + 3 = 5." },
  { q: "a[j] < a[i] and len[j] + 1 is greater than len[i]. What happens to cnt[i]?", options: ["It becomes cnt[j]", "cnt[j] is added to it", "It stays the same"], answer: 0, why: "A longer length was found, so the shorter runs counted before no longer matter; only the runs through a[j] reach the new length." },
];
