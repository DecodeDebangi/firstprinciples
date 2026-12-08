import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "With nums = [1, 2], how many sequences add to 3?", options: ["3", "2", "4"], answer: 0, why: "1+1+1, 1+2 and 2+1: order matters, so 1+2 and 2+1 both count." },
  { q: "What changes if the numbers go in the outer loop and the totals in the inner one?", options: ["Each mix is counted once, ignoring order", "Nothing", "It counts each sequence twice"], answer: 0, why: "Then a number is only ever added after the ones before it in the list, so each mix appears in one order: that's Coin Change II." },
  { q: "Why is dp[0] = 1?", options: ["The empty sequence is the one way to make 0", "To avoid an empty table", "Because 0 is in nums"], answer: 0, why: "When x = a, dp[a − x] = dp[0] must count the sequence that is just x, once." },
];
