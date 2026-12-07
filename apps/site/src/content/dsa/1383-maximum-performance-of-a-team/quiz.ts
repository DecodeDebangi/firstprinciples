import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why go through the engineers from most to least efficient?", options: ["Each new engineer then has the lowest efficiency so far, so it sets the team's efficiency", "So the fastest come first", "So the heap stays sorted"], answer: 0, why: "Fixing the minimum makes the rest a simple 'pick the fastest' question." },
  { q: "The heap holds speeds 4 and 9 with k = 2. Speed 6 joins. What leaves?", options: ["4", "6", "9"], answer: 0, why: "Pop the slowest to keep the k fastest." },
  { q: "Speeds 3 and 10 with efficiencies 9 and 1. Which team scores more with k = 2?", options: ["Speed 3 alone: 27", "Both: 13 × 1 = 13", "Speed 10 alone: 10"], answer: 0, why: "Adding a low-efficiency engineer can lower the score, so smaller teams count too." },
];
