import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "In the one-pass version, what does run hold?", options: ["The length of the run of 1s ending at the current number", "The longest run so far", "How many 1s there are in total"], answer: 0, why: "best holds the longest so far; run is only the current streak, and a 0 resets it." },
  { q: "For [1, 0, 1, 1, 0], what is the answer?", options: ["2", "3", "1"], answer: 0, why: "The runs of 1s have lengths 1 and 2, so the longest is 2." },
  { q: "Why is counting from every start O(n²) on a list of all 1s?", options: ["Each start counts all the way to the end", "It sorts the list first", "It stores every run"], answer: 0, why: "Start 0 counts n ones, start 1 counts n − 1, and so on: about n²/2 checks." },
];
