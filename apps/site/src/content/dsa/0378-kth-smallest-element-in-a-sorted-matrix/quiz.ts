import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "What does the heap hold?", options: ["One candidate per row: its smallest untaken value", "Every value", "One value per column"], answer: 0, why: "Each row is sorted, so that's the only one that can be next." },
  { q: "After popping a row's value, what joins the heap?", options: ["The next value in that row", "The value below it", "Nothing"], answer: 0, why: "It becomes that row's new candidate." },
  { q: "Why at most n items in the heap?", options: ["One per row", "k is at most n", "The matrix is square"], answer: 0, why: "A row never has two candidates at once." },
  { q: "Another way to solve it?", options: ["Binary search on the value, counting how many are ≤ it", "Two pointers on one row", "Sorting each column"], answer: 0, why: "Counting values ≤ x takes O(n) by walking from a corner." },
];
