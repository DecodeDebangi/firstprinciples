import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why does buying come only from rest, not from sold?", options: ["Sold means you sold today, so tomorrow you must rest", "You can't buy and sell on the same day", "Sold is always negative"], answer: 0, why: "Taking the cooldown day means moving from sold to rest before buying again." },
  { q: "Prices [1, 3, 4, 0, 3]. What's the best profit?", options: ["5", "6", "3"], answer: 0, why: "Buy 1 sell 3, rest on day 2, buy 0 sell 3: 2 + 3 = 5. Selling at 4 on day 2 leaves no rest day before the 0." },
  { q: "Which state should the final answer come from?", options: ["The larger of sold and rest", "hold", "rest only"], answer: 0, why: "The best plan ends without a share; it may have sold on the last day or earlier." },
];
