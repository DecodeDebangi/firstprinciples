import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Do [-3, 5] ever collide?", options: ["No: -3 flies left, 5 flies right, away from each other", "Yes, 5 wins", "Yes, both explode"], answer: 0, why: "Only a right-flyer followed by a left-flyer can meet." },
  { q: "-5 meets 3 on top of the stack. What next?", options: ["Pop 3, then check -5 against the new top", "Push -5", "Stop"], answer: 0, why: "-5 survives and keeps flying left into whatever's next." },
  { q: "What's [8, -8]?", options: ["[]", "[8]", "[-8]"], answer: 0, why: "Equal sizes: both explode." },
];
