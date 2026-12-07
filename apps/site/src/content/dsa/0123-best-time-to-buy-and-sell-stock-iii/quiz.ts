import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Prices [1, 5, 2, 9]. Best with at most two trades?", options: ["11", "8", "12"], answer: 0, why: "1 → 5 (4) and 2 → 9 (7) make 11; one trade 1 → 9 makes only 8." },
  { q: "Prices [1, 3, 5, 7]. Best with at most two trades?", options: ["6", "4", "12"], answer: 0, why: "Prices only rise, so one trade 1 → 7 = 6 is best; splitting it can't add anything." },
  { q: "Where does the second trade's 'profit before' come from?", options: ["The one-trade row, up to the buy day", "The two-trade row", "Always 0"], answer: 0, why: "Before the second trade, at most one trade has been made." },
];
