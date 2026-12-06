import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "If s[3..6] has all three letters, does s[1..6]?", options: ["Yes: it contains s[3..6]", "Not always", "Only if s[1] is a"], answer: 0, why: "Adding letters can't remove a letter already there." },
  { q: "After shrinking, left = 4 for this end. How many substrings end here and count?", options: ["4", "1", "5"], answer: 0, why: "Starts 0, 1, 2 and 3 all keep the three letters." },
  { q: "Why is the window approach O(n)?", options: ["Both edges only move forward", "There are only 3 letters", "It skips substrings"], answer: 0, why: "Each letter enters and leaves the window once." },
];
