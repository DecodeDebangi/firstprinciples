import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Where do [2, 9] and [5, 12] overlap?", options: ["[5, 9]", "[2, 12]", "They don't"], answer: 0, why: "max of starts = 5, min of ends = 9." },
  { q: "[1, 4] and [3, 7] are current. Which pointer moves?", options: ["The first list's: [1, 4] ends first", "The second list's", "Both"], answer: 0, why: "Nothing later in the second list starts before 7, so [1, 4] can't overlap it." },
  { q: "Why is dropping the interval that ends first safe?", options: ["Everything after the other one starts too late to reach it", "It's always shorter", "It never overlaps anything"], answer: 0, why: "The lists are sorted with no overlaps, so later intervals start after the current one ends." },
];
