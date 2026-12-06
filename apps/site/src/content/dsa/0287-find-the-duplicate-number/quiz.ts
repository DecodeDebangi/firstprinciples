import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "With nums = [1, 3, 4, 2, 2], how many numbers are ≤ 2?", options: ["3", "2", "4"], answer: 0, why: "1, 2 and 2: more than 2, so the repeat is ≤ 2." },
  { q: "Why does following i → nums[i] from 0 reach a cycle?", options: ["Two positions link to the repeated value, so the path must loop", "nums is sorted", "Because 0 is never a value"], answer: 0, why: "Every value is a valid position, and the repeated value has two links pointing to it." },
  { q: "Why is the seen set not allowed here?", options: ["The problem asks for O(1) extra space", "It's wrong for repeats", "It's O(n²)"], answer: 0, why: "It's correct and O(n), but stores up to n values." },
];
