import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Intervals are [1, 3] and [5, 7]. 4 is added. What happens?", options: ["They merge into [1, 7]", "A new interval [4, 4]", "[1, 4] and [5, 7]"], answer: 0, why: "3 and 5 are both in, so 4 joins both runs." },
  { q: "Which neighbours does a new number v need to check?", options: ["Only v − 1 and v + 1", "Every number seen", "The lowest and highest seen"], answer: 0, why: "A run can only touch v through the numbers right next to it." },
  { q: "What does each root store besides its parent?", options: ["The lowest and highest number of its run", "The count of numbers seen", "Every number in the run"], answer: 0, why: "lo and hi at the root are all getIntervals needs." },
];
