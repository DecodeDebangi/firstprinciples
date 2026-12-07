import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "A one-row grid is 1 1 0. What are the distances?", options: ["2 1 0", "1 1 0", "0 1 2"], answer: 0, why: "The first cell is two steps from the 0, the second one step, and the 0 is 0." },
  { q: "After pass 1, why can a cell still hold ∞?", options: ["No 0 is above it or to its left", "It is a 0", "It is on the bottom row"], answer: 0, why: "Pass 1 only follows paths that go up and left, so a cell with all its 0s below or to the right isn't reached yet." },
  { q: "A 1 has neighbours with distances 3, 2, 4 and 2. What is its distance?", options: ["3", "2", "5"], answer: 0, why: "1 + the smallest neighbour, 1 + 2 = 3." },
];
