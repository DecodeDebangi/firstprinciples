import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "arr = [1, 3, 5, 11]. Which fractions start in the heap?", options: ["1/3, 1/5, 1/11", "1/3, 3/5, 5/11", "Only 1/11"], answer: 0, why: "Each denominator's smallest fraction has numerator 1." },
  { q: "2/11 is popped from arr = [1, 2, 3, 11]. What is pushed?", options: ["3/11", "2/3", "1/11"], answer: 0, why: "The next fraction in the same row: one bigger numerator, same denominator." },
  { q: "How do you compare 2/7 and 1/3 without dividing?", options: ["2·3 = 6 < 1·7 = 7, so 2/7 is smaller", "2 + 3 < 1 + 7", "7 > 3, so 2/7 is bigger"], answer: 0, why: "a/b < c/d exactly when a·d < c·b, for positive numbers." },
];
