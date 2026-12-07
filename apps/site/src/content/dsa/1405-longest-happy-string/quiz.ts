import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "s ends in \"cc\". Counts left: c 5, a 2, b 1. What goes next?", options: ["a", "c", "b"], answer: 0, why: "c is blocked, so take the next most: a." },
  { q: "Why place the letter with the most left first?", options: ["It's the hardest to fit in later, so it needs the most separators", "It makes the string sorted", "It uses fewer heap operations"], answer: 0, why: "Putting off the big pile leaves it stuck at the end with nothing to split it." },
  { q: "With 1 a, 0 b and 9 c's, how long is the longest happy string?", options: ["5", "10", "3"], answer: 0, why: "One a can separate two pairs of c's: ccacc." },
];
