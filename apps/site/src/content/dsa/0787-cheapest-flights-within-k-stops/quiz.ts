import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "At most 2 stops allows how many flights?", options: ["3", "2", "4"], answer: 0, why: "Stops are the cities in between." },
  { q: "After round 2, cost[c] is…", options: ["The cheapest fare to c using at most 2 flights", "The cheapest fare to c overall", "The fare of the second flight"], answer: 0, why: "Each round allows one more flight." },
  { q: "In round 1, city 1 just got a fare of 100 in next. Flight 1 → 2 costs 50. Is 2 updated in round 1?", options: ["No: cost[1] is still ∞ in this round", "Yes, to 150", "Yes, to 50"], answer: 0, why: "Two flights can't be chained in one round." },
  { q: "Why can the cheapest route overall be the wrong answer?", options: ["It may have more stops than allowed", "It may not reach dst", "It may repeat a city"], answer: 0, why: "The limit on stops comes first." },
];
