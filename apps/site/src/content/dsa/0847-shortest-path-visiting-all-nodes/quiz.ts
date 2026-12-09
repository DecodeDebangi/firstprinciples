import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why can't the BFS just mark nodes as visited, as a normal BFS does?", options: ["The walk often has to pass back through a node, which a visited mark would block", "Because the graph has weights", "Because nodes are numbered from 0"], answer: 0, why: "In a path with a branch, the walk must return through the branching node; only the pair (node, visited set) must not repeat." },
  { q: "With 5 nodes you stand on node 2 with mask 00101 and step to node 1. What is the new state?", options: ["(1, 00111)", "(1, 00101)", "(2, 00111)"], answer: 0, why: "You now stand on 1, and bit 1 joins the set: 00101 with bit 1 set is 00111." },
  { q: "Why does the BFS start with every node in the queue?", options: ["The walk may start anywhere, so every (v, only bit v) is a step-0 state", "To make the queue longer", "Because node 0 might not exist"], answer: 0, why: "Each starting node gives a walk of 0 steps; putting them all in round 0 lets BFS find the best start on its own." },
  { q: "About how many states are there with n nodes?", options: ["n · 2ⁿ", "n!", "n²"], answer: 0, why: "n places to stand times 2ⁿ possible visited sets." },
];
