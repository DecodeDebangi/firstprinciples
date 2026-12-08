import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "How many ways can a 2 × 2 board be tiled with dominoes and L-shaped trominoes?", options: ["2", "1", "4"], answer: 0, why: "Two upright dominoes or two flat ones. An L covers 3 of the 4 cells and leaves one cell no piece can fill." },
  { q: "Why does filling from the left need a second state, jag, besides full?", options: ["An L can leave one cell sticking out, an edge that isn't flat", "Dominoes can be placed upright", "The board has two rows"], answer: 0, why: "After an L, the filled part ends with one extra cell; the count of such edges must be tracked separately." },
  { q: "Why is jag[i − 2] counted twice in full[i]?", options: ["The cell can stick out at the top or the bottom, and both cases have the same count", "Each L covers two columns", "To count the dominoes too"], answer: 0, why: "jag counts the top version; the bottom version is its mirror image, so it adds the same number again." },
];
