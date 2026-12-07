import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Place v's best time is 6 with 2 ways. Place u (time 4, 3 ways) has a road to v taking 2. What is v's count now?", options: ["5", "3", "2"], answer: 0, why: "4 + 2 = 6 ties the best, so the 3 ways through u add to the 2: 5." },
  { q: "Same v (time 6, 2 ways), but the road from u takes 1. What is v's count now?", options: ["3", "5", "2"], answer: 0, why: "4 + 1 = 5 is faster, so the old count is thrown away and v takes u's 3 ways." },
  { q: "Why is ways[u] final when u comes out of the heap?", options: ["Every fastest route into u comes from a nearer place, and those came out first", "Because u has no more roads", "Because the heap is sorted by count"], answer: 0, why: "With positive road times, a fastest route's previous place is closer to 0, so it was finished before u." },
];
