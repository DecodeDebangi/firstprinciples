import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why cross-multiply instead of dividing?", options: ["It needs no special case for vertical lines and no fractions", "It's asymptotically faster", "It sorts the points"], answer: 0, why: "dy × (x − x0) = dx × (y − y0) stays true for vertical lines, where dx = 0, and uses only whole numbers." },
  { q: "Points (2, 1), (2, 5), (2, 9). Straight line?", options: ["Yes, the vertical line x = 2", "No, the slope is undefined", "Only if sorted"], answer: 0, why: "dx = 0, so the test becomes dy × (x − 2) = 0: every point needs x = 2." },
  { q: "Why compare every point with point 0, not with its neighbour?", options: ["Either works; a fixed point keeps the formula simple", "Neighbours give wrong answers", "Point 0 is always the smallest"], answer: 0, why: "If each point lies on the line through points 0 and 1, all of them do." },
];
