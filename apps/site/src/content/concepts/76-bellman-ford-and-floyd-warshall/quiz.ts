import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page, and part of the question bank on /practice/. */
export const questions: QuizQuestion[] = [
  { q: "After round r of Bellman-Ford, what do the distances guarantee?", options: ["Each is at least as good as the best path using at most r edges", "Each is final", "Each uses exactly r edges"], answer: 0, why: "Each round can extend every path by one more edge." },
  { q: "Why does the 'at most k stops' version copy the distances at the start of each round?", options: ["So one round can't chain two new flights together", "To save memory", "To sort them"], answer: 0, why: "Judging every flight from the start-of-round values adds at most one flight per round." },
  { q: "How can Bellman-Ford detect a negative cycle?", options: ["If an extra round after V − 1 still improves something", "If a distance becomes 0", "If the heap is empty"], answer: 0, why: "Without a negative cycle, V − 1 rounds are always enough." },
  { q: "In Floyd-Warshall, what does the table hold after the loop for via = k?", options: ["Shortest distances using only cities 0 to k as stops in between", "Distances from city k", "Paths with k edges"], answer: 0, why: "Each new via city is allowed as a stop on the way." },
  { q: "Why must 'via' be the outermost loop in Floyd-Warshall?", options: ["Each via step relies on the table being complete for all smaller vias", "It's faster", "The order doesn't matter"], answer: 0, why: "Put it inside and some pairs are combined before their parts are final." },
  { q: "When is Floyd-Warshall a good choice?", options: ["You need distances between all pairs of a small or dense graph", "You need one shortest path in a huge sparse graph", "Edges have no weights"], answer: 0, why: "It costs O(V³) no matter how many edges there are." },
];
