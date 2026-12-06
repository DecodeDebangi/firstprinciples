import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why check both 2x and x/2?", options: ["The smaller number of the pair might come first or second", "To double-count", "Only 2x is needed"], answer: 0, why: "In [6, 3], 3 sees 6 as its double; in [3, 6], 6 sees 3 as its half." },
  { q: "Does [0] count as true?", options: ["No: you need two different positions", "Yes: 0 = 2 × 0", "Only for [0, 0]"], answer: 0, why: "One 0 alone has no partner; [0, 0] is true." },
  { q: "x = 7. Which number in the set would match?", options: ["14", "3.5", "7"], answer: 0, why: "7 is odd, so only its double can be in a list of whole numbers." },
];
