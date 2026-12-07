import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "nums = [5, 5, 6]. What's the most you can earn?", options: ["10", "11", "16"], answer: 0, why: "Taking 5s earns 10 and deletes the 6; taking the 6 earns 6 and deletes both 5s. 10 is more." },
  { q: "Why take every copy of a value at once?", options: ["Its neighbours are already deleted, so the other copies cost nothing", "Copies must be taken together by the rules", "It makes the list shorter"], answer: 0, why: "After the first x, x - 1 and x + 1 are gone, so more x's only add points." },
  { q: "nums = [2, 2, 4]. What is earn[2]?", options: ["4", "2", "0"], answer: 0, why: "earn[v] is v times its count: 2 × 2 = 4." },
];
