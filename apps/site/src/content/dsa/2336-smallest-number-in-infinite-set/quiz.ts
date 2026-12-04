import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "next is 4 and the heap holds 2. What does pop return?", options: ["2", "4", "1"], answer: 0, why: "The heap holds numbers below next." },
  { q: "next is 4. What does add 6 do?", options: ["Nothing: 6 was never taken out", "Pushes 6", "Moves next to 6"], answer: 0, why: "Everything from next upward is already in." },
  { q: "Why the extra set beside the heap?", options: ["To avoid pushing the same number twice", "To sort the heap", "To store next"], answer: 0, why: "A heap can't check membership quickly." },
  { q: "What does the counter next describe?", options: ["Every number from next upward is still in the set", "How many pops so far", "The largest number added back"], answer: 0, why: "That's the untouched part." },
];
