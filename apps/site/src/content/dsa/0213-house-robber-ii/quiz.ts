import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Houses in a circle: [2, 3, 2]. What's the most you can rob?", options: ["3", "4", "5"], answer: 0, why: "Houses 0 and 2 are neighbours in the circle, so the best is the single house with 3." },
  { q: "Why solve two straight rows?", options: ["At least one of the first and last house is skipped, and without it the circle is a row", "Because a circle has two directions", "To rob each house twice"], answer: 0, why: "The only new rule is not both ends; dropping one end removes the circle." },
  { q: "In a straight row, the best two back is 9 and one back is 11. The next house holds 3. What's the best now?", options: ["12", "11", "14"], answer: 0, why: "Rob it: 9 + 3 = 12, or skip it: 11. The larger is 12." },
];
