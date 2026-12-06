import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Which node is the middle of a 6-node list here?", options: ["Index 3 (the 4th node)", "Index 2", "Index 5"], answer: 0, why: "The middle is index floor(n / 2) = 3." },
  { q: "Why does fast start two nodes ahead?", options: ["So slow stops one node before the middle, ready to unlink it", "To finish faster", "Because the head can't move"], answer: 0, why: "Unlinking needs the node before the target." },
  { q: "What happens to a one-node list?", options: ["It becomes empty", "It stays the same", "It's an error"], answer: 0, why: "Its only node is the middle." },
];
