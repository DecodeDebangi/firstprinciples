import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why can the way back be treated as a second path going down?", options: ["A left/up walk, read backwards, is a right/down walk between the same corners", "Because the grid is square", "Because cherries grow back"], answer: 0, why: "Reversing the return trip turns every left move into right and every up move into down, so it's another right/down path." },
  { q: "After 3 moves, a walker is in row 1. Which column is it in?", options: ["2", "3", "1"], answer: 0, why: "Each move adds 1 to the row or the column, so row + column = 3, and the column is 3 − 1 = 2." },
  { q: "Both walkers are in row 2 after the same number of moves. What does that mean?", options: ["They're on the same cell, so its cherry counts once", "They're in different columns", "One of them is on a thorn"], answer: 0, why: "Same moves and same row means the same column too: one cell, one cherry." },
  { q: "Why does taking the best path and then the best path on what's left fail?", options: ["The first path can take cherries in a way that leaves the second with little, while a different pair gets more", "It doesn't fail; it's always optimal", "Because thorns move"], answer: 0, why: "The two paths share the grid, so they must be chosen together; in the example greedy gets 6 and the best pair gets 7." },
];
