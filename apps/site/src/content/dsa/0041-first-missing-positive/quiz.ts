import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "With n numbers, what's the largest possible answer?", options: ["n + 1", "n", "The largest number in the list plus 1"], answer: 0, why: "If 1..n are all present, the answer is n + 1; otherwise one of 1..n is missing." },
  { q: "Why can numbers like -3 or 100 be ignored when n = 6?", options: ["They can't be in slots 1..6, so they never prove anything is present", "They are always the answer", "They break the swap"], answer: 0, why: "Only values 1..n matter: they're the only candidates below n + 1." },
  { q: "Why does the swap loop also stop when slot v already holds v?", options: ["Otherwise two equal values would swap forever", "To save memory", "It never happens"], answer: 0, why: "A repeated value has nowhere new to go." },
  { q: "Why is the swapping O(n) overall, despite the nested loop?", options: ["Each swap puts one value in its final slot, so there are at most n swaps", "The inner loop runs once", "Swaps are free"], answer: 0, why: "A settled value is never moved again." },
];
