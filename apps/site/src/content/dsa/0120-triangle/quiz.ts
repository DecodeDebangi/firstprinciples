import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Rows 2, 5 1, 1 9 9. What's the smallest path sum?", options: ["8", "12", "10"], answer: 0, why: "2 → 5 → 1 = 8. Taking the smaller number first (2 → 1) leaves only 9s below, for 12." },
  { q: "Working upwards, b = [4, 6, 2] holds the row below. The next row up is 3 5. What are b[0] and b[1] after it?", options: ["7 and 7", "9 and 11", "7 and 11"], answer: 0, why: "b[0] = 3 + min(4, 6) = 7 and b[1] = 5 + min(6, 2) = 7." },
  { q: "Why can't you simply take the smaller of the two numbers below at each step?", options: ["A small number can lead to large numbers further down", "The triangle may hold negative numbers", "It only works when the triangle has an odd number of rows"], answer: 0, why: "The choice must account for the whole path below, which is exactly what the cheapest path from each cell captures." },
];
