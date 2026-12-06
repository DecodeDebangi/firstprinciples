import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "With 5 buckets, keys 4, 9 and 14 all land in…", options: ["Bucket 4", "Buckets 4, 9 and 14", "Bucket 0"], answer: 0, why: "Each leaves remainder 4 when divided by 5." },
  { q: "add(4) when 4 is already in the set does what?", options: ["Nothing: a set holds each key once", "Adds a second 4", "Removes 4"], answer: 0, why: "Check the bucket first." },
  { q: "What does a call cost with buckets?", options: ["The length of one bucket's list", "The number of buckets", "Always n"], answer: 0, why: "Only key mod B's bucket is searched." },
];
