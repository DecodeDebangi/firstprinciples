import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "nums add up to 10 and target is 4. What must the + numbers add up to?", options: ["7", "4", "3"], answer: 0, why: "P + M = 10 and P − M = 4, so P = 14 / 2 = 7." },
  { q: "nums add up to 9 and target is 2. How many ways are there?", options: ["0, because 9 + 2 is odd", "2", "It depends on the numbers"], answer: 0, why: "P would be 11 / 2, not a whole number." },
  { q: "Why does the inner loop go from want down to x?", options: ["So each number is added to a subset at most once", "So the answer comes first", "It's faster than going up"], answer: 0, why: "Going down, ways[s − x] still holds the count from before x was considered." },
];
