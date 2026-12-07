import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Which of these graphs can't be split into two sides?", options: ["A triangle 0-1, 1-2, 2-0", "A square 0-1, 1-2, 2-3, 3-0", "A line 0-1, 1-2"], answer: 0, why: "Any cycle of odd length forces two neighbours onto the same side." },
  { q: "Why must the search start again from every uncoloured node?", options: ["The graph may have several separate pieces", "To double-check the colours", "Because the queue may skip nodes"], answer: 0, why: "Each piece is coloured on its own; one search only reaches its own piece." },
  { q: "In the union-find version, what gets joined?", options: ["All the neighbours of each node", "Each node with its neighbours", "Nodes with the same number of edges"], answer: 0, why: "A node's neighbours all sit on the side opposite it, so they belong together." },
];
