import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Stones [1, 2, 4]. What's the lightest possible last stone?", options: ["1", "0", "3"], answer: 0, why: "The total is 7. The best split is {1, 2} and {4}: 4 − 3 = 1. An odd total can never reach 0." },
  { q: "The total is 20 and the heaviest reachable pile up to 10 weighs 8. What's the answer?", options: ["4", "2", "12"], answer: 0, why: "The other pile weighs 12, and 12 − 8 = 4: total − 2 × best." },
  { q: "Why does the inner loop go from half down to x?", options: ["So each stone is added at most once", "To find the answer sooner", "Because the table is filled right to left by convention"], answer: 0, why: "Going down, can[s − x] still describes the stones before this one, so x isn't added twice." },
];
