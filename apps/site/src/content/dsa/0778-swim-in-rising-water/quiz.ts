import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "A route passes cells 0, 3, 2, 6, 5. When can it be swum?", options: ["At time 6", "At time 16", "At time 5"], answer: 0, why: "When the water covers its highest cell." },
  { q: "Why is the earliest time at least grid[0][0]?", options: ["You must be under water to start", "Time starts at 1", "It's the smallest value"], answer: 0, why: "The start cell has to be covered too." },
  { q: "If time 5 works, does time 6?", options: ["Yes: more cells are under water", "Not always", "Only if 6 is on the route"], answer: 0, why: "Rising water only opens more cells, which is why binary search works." },
  { q: "What's the time of a route through a cell, given time so far 4 and the next cell at 2?", options: ["4", "2", "6"], answer: 0, why: "max(4, 2)." },
];
