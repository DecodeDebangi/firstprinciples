import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "What's the largest divisible subset of [2, 3, 6, 12]?", options: ["{2, 6, 12} or {3, 6, 12}", "{2, 3, 6, 12}", "{6, 12}"], answer: 0, why: "2 and 3 don't divide each other, so they can't both be in; either one with 6 and 12 works." },
  { q: "Why is it enough to check that each number divides the next, after sorting?", options: ["Dividing carries along: if a divides b and b divides c, a divides c", "Because sorted numbers always divide", "It isn't enough"], answer: 0, why: "Every pair in the chain is linked through the numbers between them." },
  { q: "What is prev[i] for?", options: ["Rebuilding the actual subset at the end", "Sorting the numbers", "Counting the pairs"], answer: 0, why: "Following prev back from the best ending lists the chain, number by number." },
];
