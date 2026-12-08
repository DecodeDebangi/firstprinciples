import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "A polygon has 6 corners. How many triangles does every way of cutting it make?", options: ["4", "6", "3"], answer: 0, why: "Each triangulation of an n-cornered polygon has n − 2 triangles." },
  { q: "Corners with values 2, 3, 4 form a triangle. What does it score?", options: ["24", "9", "12"], answer: 0, why: "A triangle scores the product of its three corner values: 2 × 3 × 4 = 24." },
  { q: "Why does best(i, j) try every k between i and j?", options: ["The edge from i to j belongs to exactly one triangle, and k is its third corner", "Every corner must touch corner i", "To try every starting corner"], answer: 0, why: "Whatever the cutting, the edge i-j is in one triangle; fixing its third corner k splits the rest into the pieces i..k and k..j." },
];
