import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "In a 6-node list, which node is returned?", options: ["The 4th (the second middle)", "The 3rd", "The 6th"], answer: 0, why: "With two middles, the problem asks for the second." },
  { q: "Why is slow in the middle when fast stops?", options: ["fast moved twice as far, so slow covered half the list", "slow skips nodes", "fast moves backwards"], answer: 0, why: "Same number of rounds, half the speed." },
  { q: "What does the fast/slow version save over counting?", options: ["One walk instead of two", "Memory: O(1) instead of O(n)", "It sorts the list"], answer: 0, why: "Both use O(1) space; fast/slow finds it in a single pass." },
];
