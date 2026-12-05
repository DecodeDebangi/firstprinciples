import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page, and part of the question bank on /practice/. */
export const questions: QuizQuestion[] = [
  { q: "What is a topological order of a directed graph?", options: ["An order of all nodes where every arrow points from earlier to later", "The nodes sorted by value", "The order a breadth-first search visits nodes"], answer: 0, why: "Every arrow a → b puts a before b." },
  { q: "When does a directed graph have a topological order?", options: ["Exactly when it has no cycle", "Only when it's a tree", "Always"], answer: 0, why: "A cycle has no node that can go first; without one, some node always has no arrows coming in." },
  { q: "In Kahn's algorithm, which nodes start in the queue?", options: ["Nodes with in-degree 0: no arrows coming in", "Nodes with no arrows going out", "Node 0"], answer: 0, why: "Nothing has to come before them." },
  { q: "Kahn's algorithm takes 5 of 7 nodes and the queue is empty. What does that tell you?", options: ["The graph has a cycle", "The order is finished", "Two nodes were skipped by mistake"], answer: 0, why: "Nodes on or after a cycle never reach in-degree 0." },
  { q: "Why is the depth-first finish order reversed to get a topological order?", options: ["A node finishes only after everything it points to has finished", "Depth-first search visits nodes backwards", "To break ties"], answer: 0, why: "So the finish order puts later nodes first." },
  { q: "In a graph with no cycles, how do you find the longest path ending at each node?", options: ["Go through nodes in topological order, taking 1 + the best of the nodes pointing in", "Breadth-first search from every node", "It needs trying every path"], answer: 0, why: "By the time a node is reached, every node before it is final." },
];
