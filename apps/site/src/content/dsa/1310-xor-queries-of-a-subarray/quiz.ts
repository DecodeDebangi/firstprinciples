import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Which prefixes give the XOR of arr[2..5]?", options: ["pre[6] xor pre[2]", "pre[5] xor pre[2]", "pre[6] xor pre[3]"], answer: 0, why: "pre[6] covers arr[0..5] and pre[2] covers arr[0..1]; the shared arr[0..1] cancels." },
  { q: "Why does the shared front part cancel?", options: ["x xor x = 0 for any x", "XOR always gives 0 or 1", "XOR is the same as subtraction"], answer: 0, why: "Each number in the shared part is XOR-ed in twice, and a number XOR itself is 0." },
  { q: "What is 6 xor 3?", options: ["5", "9", "3"], answer: 0, why: "110 xor 011 = 101, which is 5." },
];
