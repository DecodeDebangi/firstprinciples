import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Cost to raise 3, 6, 7 all to 7?", options: ["5", "16", "21"], answer: 0, why: "7 × 3 - (3 + 6 + 7) = 21 - 16 = 5." },
  { q: "Why raise the closest smaller numbers, not any numbers?", options: ["They cost the least to bring up to the target", "They are bigger than the target", "Order doesn't matter"], answer: 0, why: "After sorting, the numbers just below the target are the cheapest to raise." },
  { q: "Why does the window's left edge never move back?", options: ["A bigger right end only makes raising the same numbers cost more", "Sorting forbids it", "k shrinks"], answer: 0, why: "If a number was too expensive for one target, it's too expensive for every larger one." },
];
