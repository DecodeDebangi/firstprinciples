import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "What is row 4?", options: ["[1, 4, 6, 4, 1]", "[1, 4, 4, 1]", "[1, 3, 3, 1]"], answer: 0, why: "Row 3 is 1, 3, 3, 1; adding neighbours gives 1, 4, 6, 4, 1." },
  { q: "Updating one array in place, which direction works?", options: ["Right to left", "Left to right", "Either"], answer: 0, why: "Right to left keeps row[i - 1] unchanged until row[i] has used it." },
  { q: "In row 6, entry 1 is 6. What is entry 2, using row[i] = row[i - 1] × (k - i + 1) / i?", options: ["15", "12", "30"], answer: 0, why: "6 × (6 - 2 + 1) / 2 = 6 × 5 / 2 = 15." },
];
