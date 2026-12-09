import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "The frog just jumped 3 units. Which jump lengths may it try next?", options: ["2, 3 or 4", "1, 2 or 3", "Any length up to 4"], answer: 0, why: "After a jump of k the next must be k − 1, k or k + 1: 2, 3 or 4." },
  { q: "Why does the table keep a set of jump lengths per stone instead of one number?", options: ["Different arriving jumps allow different next jumps, so each must be remembered", "Because the stones are sorted", "To count the ways across"], answer: 0, why: "Reaching stone 6 with a jump of 1 allows 1 or 2 next; with a jump of 3 it allows 2, 3 or 4. Losing one could lose the only way across." },
  { q: "Stones at 0, 2, 3. Can the frog cross?", options: ["No: the first jump is 1 and there's no stone at 1", "Yes: jump 2, then 1", "Yes: jump 3"], answer: 0, why: "The first jump must be exactly 1 unit, which lands in the water." },
  { q: "Why is it safe to process the stones from left to right?", options: ["Jumps only go forwards, so every way of reaching a stone comes from stones before it", "Because the last stone is the farthest", "Because sets are sorted"], answer: 0, why: "By the time a stone is processed, every stone that could jump to it has already been processed." },
];
