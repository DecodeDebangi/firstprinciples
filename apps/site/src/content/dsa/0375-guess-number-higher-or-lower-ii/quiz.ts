import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "The number is 3 or 4. How much money guarantees a win?", options: ["3", "4", "7"], answer: 0, why: "Guess 3: if it's wrong you pay 3 and the answer must be 4, which you then say for free." },
  { q: "Why does a first guess k cost k + max(left side, right side)?", options: ["You must be ready for the unluckier answer, higher or lower", "You always pay for both sides", "Wrong guesses are free after the first"], answer: 0, why: "The amount must cover every possible number, so plan for whichever side costs more." },
  { q: "For 1 to 5, why isn't guessing the middle (3) first the best plan?", options: ["It risks 3 + 4 = 7, while guessing 2 first risks only 6", "3 is never the answer", "It needs more guesses"], answer: 0, why: "Higher guesses cost more, so the best first guess sits below the middle: 2 + max(0, 4) = 6." },
];
