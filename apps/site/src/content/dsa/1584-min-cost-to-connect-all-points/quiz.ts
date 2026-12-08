import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Points (0, 0), (0, 3) and (5, 0). What's the cheapest way to connect them?", options: ["8", "11", "13"], answer: 0, why: "The links cost 3, 5 and 8. Take the two cheapest, 3 + 5 = 8; they already join all three points." },
  { q: "Kruskal's algorithm reaches a link whose two points are already joined. What does it do?", options: ["Skips it: it would close a loop", "Takes it if it's cheap", "Stops"], answer: 0, why: "The two points are already connected, so the link adds cost without connecting anything new." },
  { q: "Why does Prim's version here use an array instead of a heap?", options: ["Every pair of points can be linked, so there are about n² links anyway", "Heaps can't hold distances", "Arrays sort themselves"], answer: 0, why: "With about n² links, scanning n nears per round (O(n²) in all) is as fast as it gets and simpler than a heap." },
];
