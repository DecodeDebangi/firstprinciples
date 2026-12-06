import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why start at the top-right corner?", options: ["Left gets smaller and down gets bigger, so each comparison has one answer", "It's the largest value", "Any corner works"], answer: 0, why: "From the top-left both moves increase, so you can't tell which to take." },
  { q: "The current value is bigger than the target. What's ruled out?", options: ["The rest of its column", "The rest of its row", "Nothing"], answer: 0, why: "Everything below it in that column is bigger still." },
  { q: "How many steps can the staircase take at most?", options: ["rows + columns", "rows × columns", "log(rows × columns)"], answer: 0, why: "Each step drops a row or a column." },
];
