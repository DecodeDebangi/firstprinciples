import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "cost = [10, 15, 5]. What's the cheapest way to the top?", options: ["15", "10", "20"], answer: 0, why: "Start on step 0 is 10 then 5 = 15, or start on step 1 for 15 and climb 2 to the top. Both give 15." },
  { q: "best[2] = 4 and best[3] = 6, cost[2] = 3, cost[3] = 1. What's best[4]?", options: ["7", "6", "10"], answer: 0, why: "From step 3: 6 + 1 = 7. From step 2: 4 + 3 = 7. Either way, 7." },
  { q: "Why is best[0] = best[1] = 0?", options: ["You may start on either step without paying", "Their costs are always 0", "The top is step 0"], answer: 0, why: "Costs are paid when leaving a step, and you may begin standing on step 0 or 1." },
];
