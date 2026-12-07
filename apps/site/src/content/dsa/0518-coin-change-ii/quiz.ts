import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Coins [2, 3], amount 7. How many ways?", options: ["1", "2", "3"], answer: 0, why: "Only two 2s and a 3. Seven 1s aren't possible, and 2 + 2 + 3 in any order is still one way." },
  { q: "With the amount loop outside and the coin loop inside, what would be counted?", options: ["Orders: 1 + 3 and 3 + 1 count as two ways", "Only ways that use each coin once", "The same answer"], answer: 0, why: "Each amount would try every coin as the last one, so different orders of the same coins are counted separately." },
  { q: "Coins [1, 3], amount 5. After both coins, what is ways[5]?", options: ["2", "3", "1"], answer: 0, why: "Five 1s, or a 3 and two 1s." },
];
