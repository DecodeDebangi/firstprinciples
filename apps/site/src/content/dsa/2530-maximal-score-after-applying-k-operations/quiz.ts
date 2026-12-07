import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "ceil(10 / 3) is…", options: ["4", "3", "10"], answer: 0, why: "10 / 3 = 3.33…, rounded up to 4." },
  { q: "Why is taking the largest number every time safe?", options: ["Numbers only shrink, so the biggest now is worth at least as much as later", "It's the rule", "Small numbers can't be taken"], answer: 0, why: "Delaying the biggest never makes it bigger." },
  { q: "What does each operation cost with a max-heap?", options: ["O(log n)", "O(n)", "O(k)"], answer: 0, why: "One pop and one push." },
];
