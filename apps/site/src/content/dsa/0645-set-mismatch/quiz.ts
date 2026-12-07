import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "XOR of [1, 2, 2] with 1, 2 and 3 gives which value?", options: ["1 (2 xor 3)", "0", "2"], answer: 0, why: "Every value cancels in pairs except the duplicate 2 and the missing 3: 2 xor 3 = 1." },
  { q: "x = dup xor missing is 6 (110). What is x & -x?", options: ["2 (010)", "4 (100)", "6 (110)"], answer: 0, why: "x & -x keeps only the lowest 1 bit of x, which is the 2s place." },
  { q: "After splitting, the piles give 2 and 4, and 2 isn't in nums. What's the answer?", options: ["[4, 2]", "[2, 4]"], answer: 0, why: "The number not in nums is the missing one; the other is the duplicate, which comes first." },
];
