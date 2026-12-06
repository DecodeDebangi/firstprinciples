import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "What is the answer for x = 8?", options: ["2", "3", "2.83"], answer: 0, why: "2² = 4 ≤ 8 but 3² = 9 > 8, and the answer is rounded down." },
  { q: "Why does mid round up here?", options: ["With lo ← mid, rounding down could loop forever when hi = lo + 1", "It's faster", "To avoid negative numbers"], answer: 0, why: "If mid = lo and it works, lo never moves." },
  { q: "On LeetCode x can be about 2 billion. What can go wrong with mid * mid?", options: ["It can overflow a 32-bit integer", "It's always too small", "Nothing"], answer: 0, why: "Use a 64-bit type, or compare mid with x / mid." },
];
