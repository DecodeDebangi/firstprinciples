import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "How long is a shortest common supersequence of \"ab\" and \"ba\"?", options: ["3", "4", "2"], answer: 0, why: "\"aba\" (or \"bab\") contains both. Two letters can't, since the words need different orders." },
  { q: "a has 5 letters, b has 4, and their longest common subsequence has 3. How long is the answer?", options: ["6", "9", "3"], answer: 0, why: "The 3 shared letters are written once: 5 + 4 - 3 = 6." },
  { q: "In the walk, a[i] ≠ b[j] and the cell to the right is shorter than the cell below. What happens?", options: ["Write b[j] and move right", "Write a[i] and move down", "Write both and move diagonally"], answer: 0, why: "Moving right means b[j] has been written; that side needs fewer letters to finish." },
];
