import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "What comes after [1, 3, 2]?", options: ["[2, 1, 3]", "[2, 3, 1]", "[3, 1, 2]"], answer: 0, why: "Pivot 1, swap with 2 to get [2, 3, 1], then reverse the tail: [2, 1, 3]." },
  { q: "Why reverse the tail after the swap?", options: ["It's falling, and reversing makes it the smallest tail", "To undo the swap", "To sort the whole list"], answer: 0, why: "The new pivot value makes the ordering larger; the tail should then be as small as possible." },
  { q: "What if no pivot exists?", options: ["The list is the largest ordering: reverse it all", "Return it unchanged", "Swap the first two"], answer: 0, why: "It wraps round to the smallest ordering." },
];
