import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "With nums[i] fixed, what must the other two add up to?", options: ["−nums[i]", "nums[i]", "0"], answer: 0, why: "nums[i] + x + y = 0 means x + y = −nums[i]." },
  { q: "The sum is too small. Which pointer moves?", options: ["lo, to the right", "hi, to the left", "i"], answer: 0, why: "The list is sorted, so only a bigger left number can raise the sum." },
  { q: "Why skip an i equal to the one before it?", options: ["It would produce the same triples again", "It's always zero", "It breaks the sort"], answer: 0, why: "The answer may not contain the same triple twice." },
];
