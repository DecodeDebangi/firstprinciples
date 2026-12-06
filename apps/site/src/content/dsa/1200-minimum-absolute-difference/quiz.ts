import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "After sorting, why only compare neighbours?", options: ["A number's closest value is next to it in sorted order", "Neighbours are always equal", "To keep the pairs sorted"], answer: 0, why: "Anything further away has a neighbour in between that's closer." },
  { q: "For [1, 4, 7, 8, 11], what's returned?", options: ["[[7, 8]]", "[[1, 4], [4, 7], [8, 11]]", "[[1, 4]]"], answer: 0, why: "Gaps are 3, 3, 1, 3; the smallest is 1." },
  { q: "Why two passes over the sorted list?", options: ["The smallest gap is only known after the first pass", "To sort the pairs", "One pass can't read neighbours"], answer: 0, why: "Pairs can be collected in one pass too, by clearing the list when a smaller gap appears." },
];
