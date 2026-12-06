import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why count ends < t and not ends ≤ t?", options: ["A flower ending on day t is still in bloom that day", "To avoid zero", "Ends are exclusive"], answer: 0, why: "Both start and end days count as blooming." },
  { q: "Why can starts and ends be sorted separately?", options: ["Only the counts matter, not which start goes with which end", "Every flower has the same length", "They can't"], answer: 0, why: "started − finished is the same however they're paired." },
  { q: "A flower blooms on days 4–4. Who sees it?", options: ["Only someone arriving on day 4", "Nobody", "Everyone after day 4"], answer: 0, why: "It starts and ends on day 4." },
];
