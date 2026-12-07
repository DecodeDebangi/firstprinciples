import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why flood from the border instead of from each land cell?", options: ["Land that can walk off is exactly the land connected to the border, found in one pass", "Border cells are always water", "It visits fewer border cells"], answer: 0, why: "One flood per border region removes everything that can leave; each cell is visited once." },
  { q: "A land cell touches another only diagonally, and that one is on the border. Can it walk off?", options: ["No: moves are only up, down, left and right", "Yes", "Only if it's on the border too"], answer: 0, why: "Diagonal neighbours aren't connected." },
  { q: "Map 111 / 111 / 111. How many cells can't walk off?", options: ["0: the middle connects to the border", "1", "9"], answer: 0, why: "The centre's neighbours are border land, so the whole map can walk off." },
];
