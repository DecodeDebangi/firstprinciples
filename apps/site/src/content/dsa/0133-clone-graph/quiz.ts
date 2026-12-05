import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "What does the map store?", options: ["Each original node's copy", "Each node's value", "The edges"], answer: 0, why: "It answers both have I copied this? and where is the copy?" },
  { q: "Why record the copy before visiting the neighbours?", options: ["So a cycle leading back finds it instead of copying it again", "It's faster", "To keep the order"], answer: 0, why: "Otherwise the recursion loops forever." },
  { q: "In the example, how many nodes and edges does the copy have?", options: ["4 nodes and 4 edges", "4 nodes and 3 edges", "3 nodes and 4 edges"], answer: 0, why: "The same as the original: a triangle plus one edge to node 4." },
  { q: "When the walk reaches a node that's already in the map, what happens?", options: ["Its copy is linked; no new node is made", "A second copy is made", "The walk stops"], answer: 0, why: "That's how the cycle closes in the copy." },
];
