import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "a is 97 and b is 98. What does it cost to make \"ab\" and \"b\" equal?", options: ["97", "98", "195"], answer: 0, why: "Delete the a from \"ab\"; the b's match and stay." },
  { q: "Why can the cheapest plan delete more letters than the fewest-deletions plan?", options: ["It keeps the most valuable common letters, not the most of them", "Because each deletion costs 1", "It can't"], answer: 0, why: "Keeping one letter worth 122 can beat keeping two worth 97 each, since every letter not kept is paid for on both sides." },
  { q: "On a mismatch, what does dp[i][j] take?", options: ["The cheaper of above + code(a's letter) and left + code(b's letter)", "The up-left value", "Above + left"], answer: 0, why: "One of the two last letters is deleted, at its own code, and the rest is the smaller problem." },
];
