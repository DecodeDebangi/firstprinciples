import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "s = \"cab\", and positions 0-1 and 1-2 can be swapped. What's the smallest string?", options: ["\"abc\"", "\"acb\"", "\"bac\""], answer: 0, why: "The pairs chain all three positions into one group, so its letters can be fully sorted." },
  { q: "Pairs 0-2 and 2-4 are allowed. Can the letters at positions 0 and 4 trade places?", options: ["Yes: through position 2", "No: there's no pair 0-4", "Only if they're equal"], answer: 0, why: "Swapping 0 with 2, then 2 with 4, then 0 with 2 again moves the letters between 0 and 4." },
  { q: "Why isn't \"swap a pair whenever it makes the string smaller\" enough?", options: ["It can stop before every group is sorted", "It is too slow but always right", "It swaps letters between groups"], answer: 0, why: "With pairs 0-1 and 0-2 and s = \"acb\", neither swap helps on its own, yet \"abc\" is reachable." },
];
