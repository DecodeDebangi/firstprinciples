import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "A stick of length 10 has one mark, at 4. What does cutting it cost?", options: ["10", "4", "6"], answer: 0, why: "The only cut is made on the whole stick, so it costs 10." },
  { q: "n = 6, marks at 1 and 2. What's the cheapest total?", options: ["8", "11", "6"], answer: 0, why: "Cut at 2 first (6), then the 0-to-2 piece at 1 (2): 8. Cutting at 1 first costs 6 + 5 = 11." },
  { q: "Why are 0 and n added to the marks?", options: ["So every piece has a mark at both ends", "To make the table square", "Because cuts at 0 and n are free"], answer: 0, why: "Each piece is then \"between c[a] and c[b]\", including the whole stick and the pieces at its ends." },
];
