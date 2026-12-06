import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "How many cuts for 8 equal slices?", options: ["4", "8", "3"], answer: 0, why: "8 is even: 4 diameters at equal angles make 8 slices." },
  { q: "How many cuts for 5 equal slices?", options: ["5", "3", "2"], answer: 0, why: "Diameters always make an even count, so an odd count needs one radius per slice." },
  { q: "Why does n = 1 need 0 cuts, not 1?", options: ["The whole circle is already one slice", "One cut makes one slice", "n = 1 isn't allowed"], answer: 0, why: "One radius alone doesn't split the circle, and nothing needs splitting anyway." },
];
