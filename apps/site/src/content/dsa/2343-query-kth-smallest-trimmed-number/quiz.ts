import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why is it fine to compare \"071\" and \"220\" as strings?", options: ["They have the same length, so string order matches number order", "Strings always compare like numbers", "Leading zeros are removed first"], answer: 0, why: "Equal-length digit strings compare digit by digit from the left, just like the numbers." },
  { q: "In the size-k max-heap, which number is popped when the heap holds k + 1?", options: ["The biggest: it can't be among the k smallest", "The smallest", "The newest"], answer: 0, why: "Removing the biggest leaves exactly the k smallest." },
  { q: "Why must each radix pass be stable?", options: ["Ties on the current digit must keep the order from the earlier passes", "So it runs in linear time", "So the buckets stay small"], answer: 0, why: "The earlier passes sorted the lower digits; a stable pass keeps that for ties." },
];
