import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "How many cuts does \"abcba\" need?", options: ["0", "1", "4"], answer: 0, why: "It's already a palindrome, so it can stay one piece." },
  { q: "How many cuts does \"xyxz\" need?", options: ["1", "2", "0"], answer: 0, why: "\"xyx\" | \"z\": two pieces, one cut." },
  { q: "Why is the palindrome table filled from i = n - 1 upwards?", options: ["pal[i][j] needs pal[i + 1][j - 1], from the row below", "The answer is in the last row", "Palindromes can only end at n - 1"], answer: 0, why: "A range is a palindrome if its ends match and its inside is one, and the inside starts one letter later." },
];
