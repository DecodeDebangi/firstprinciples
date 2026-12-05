import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "Are cold and cord neighbours?", options: ["Yes: only the third letter differs", "No", "Only if both are in the list"], answer: 0, why: "Exactly one position differs." },
  { q: "The sequence is cold, cord, card. What's its length as the problem counts it?", options: ["3", "2", "4"], answer: 0, why: "It counts words, including the start." },
  { q: "For a 4-letter word, how many candidates does the generating approach try?", options: ["4 × 26 = 104", "26", "Every word in the list"], answer: 0, why: "Each position, each letter." },
  { q: "Why is breadth-first search the right search?", options: ["Every change counts the same, and it finds the fewest", "It uses less memory", "It visits words in alphabetical order"], answer: 0, why: "It reaches all words k changes away before any k + 1 away." },
];
