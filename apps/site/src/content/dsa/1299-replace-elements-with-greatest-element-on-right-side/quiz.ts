import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why walk from the right end?", options: ["The right side of each position is already seen, so its biggest number is known", "Arrays are faster backwards", "To avoid writing -1"], answer: 0, why: "Going right to left, everything to the right has been passed, so one running maximum answers each position." },
  { q: "Why save arr[i] in x before writing?", options: ["Writing best over arr[i] would lose it, and it must join best", "To print it", "It isn't needed"], answer: 0, why: "The old value belongs to the right side of the next position to the left." },
  { q: "What does [4, 2] become?", options: ["[2, -1]", "[4, -1]", "[-1, 2]"], answer: 0, why: "Right of 4 is only 2; nothing is right of 2, so -1." },
];
