import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Servers 0-1, 1-2, 2-0 and 2-3. Which connections are critical?", options: ["Only 2-3", "All four", "None"], answer: 0, why: "0, 1 and 2 form a loop, so each of their connections has a way round; 2-3 is the only way to reach 3." },
  { q: "The search returns from v to u with low[v] = 2 and tin[u] = 2. Is u–v critical?", options: ["No: v's side reaches u another way", "Yes", "Only if v has no other neighbours"], answer: 0, why: "Critical needs low[v] > tin[u]; equal means something below v connects back to u itself." },
  { q: "Why is the connection the search arrived by skipped?", options: ["Otherwise every child would seem to reach back to its parent", "It was already counted as critical", "It would make the search loop forever"], answer: 0, why: "Using it would give low[v] ≤ tin[u] for every connection, so none would ever be critical." },
];
