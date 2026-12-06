import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "aL = 9, aR = 12, bL = 4, bR = 5. Which way does the cut in a move?", options: ["Left: 9 > 5, so a gave too many big numbers", "Right: 4 < 12", "Nowhere: the cut is right"], answer: 0, why: "A left number bigger than a right number means a's cut is too far right." },
  { q: "Why search the shorter array?", options: ["It needs fewer steps, and b's cut always lands inside b", "The longer one isn't sorted", "It avoids averaging"], answer: 0, why: "j = half - i stays between 0 and n when i ranges over the shorter array." },
  { q: "With 10 numbers in all, the median is…", options: ["The average of the 5th and 6th smallest", "The 5th smallest", "The 6th smallest"], answer: 0, why: "An even count has two middle numbers." },
];
