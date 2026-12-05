import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "Which nodes are safe from the start?", options: ["Dead ends, with no arrows out", "Nodes with no arrows in", "Node 0"], answer: 0, why: "Every path from a dead end has already ended." },
  { q: "A node has 3 arrows out and 2 lead to safe nodes. Is it safe?", options: ["Not yet: the third might lead to a loop", "Yes", "No, never"], answer: 0, why: "All of its ways out must be safe." },
  { q: "In the DFS, a node's search meets a node that is still open. What does that mean?", options: ["A loop: the nodes on the current path are unsafe", "That node is safe", "Nothing"], answer: 0, why: "Open means it's on the current path, so the path loops back." },
  { q: "Why are the arrows reversed in the peeling approach?", options: ["Safety spreads from a node to the nodes that point to it", "To find dead ends faster", "Reversing removes loops"], answer: 0, why: "When a node becomes safe, the nodes pointing at it each have one fewer unknown way out." },
];
