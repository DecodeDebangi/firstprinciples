import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page, and part of the question bank on /practice/. */
export const questions: QuizQuestion[] = [
  { q: "Why doesn't plain breadth-first search find shortest paths when edges have different weights?", options: ["It counts edges, not their total weight", "It can't handle cycles", "It visits nodes twice"], answer: 0, why: "Two cheap edges can beat one expensive edge." },
  { q: "Why is the closest unfinished node's distance final in Dijkstra's algorithm?", options: ["Any other route to it passes through a node at least as far, and weights can't be negative", "Because the heap is sorted", "Because it was pushed first"], answer: 0, why: "Every other route already costs at least as much before it even arrives." },
  { q: "A node comes out of the heap with a time larger than its recorded best. What should happen?", options: ["Skip it: it's an old entry", "Update the best", "Stop the search"], answer: 0, why: "A faster entry for the same node came out earlier." },
  { q: "Which graphs break Dijkstra's algorithm?", options: ["Graphs with negative edge weights", "Graphs with cycles", "Undirected graphs"], answer: 0, why: "A negative edge can make a finished node cheaper later." },
  { q: "A path's cost is its single worst step, not the sum. Can Dijkstra's algorithm still be used?", options: ["Yes: extending a path never lowers its worst step", "No: only sums work", "Only with binary search"], answer: 0, why: "All it needs is that costs never go down as a path gets longer." },
  { q: "How long does Dijkstra's algorithm with a binary heap take?", options: ["O(E log V)", "O(V × E)", "O(V + E)"], answer: 0, why: "Each edge may push one heap entry, at O(log) each." },
];
