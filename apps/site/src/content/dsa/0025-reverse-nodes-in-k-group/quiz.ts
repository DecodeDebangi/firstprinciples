import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "1 → 2 → 3 → 4 → 5 with k = 2 becomes…", options: ["2 → 1 → 4 → 3 → 5", "1 → 2 → 3 → 4 → 5", "5 → 4 → 3 → 2 → 1"], answer: 0, why: "Full pairs flip; the lone 5 stays." },
  { q: "After reversing a group, which node becomes groupPrev?", options: ["The group's old first node, now its last", "The group's new first node", "The dummy"], answer: 0, why: "It sits right before the next group." },
  { q: "Why check for k nodes before reversing?", options: ["A short final group must stay in order", "To count the list", "Reversing needs the length"], answer: 0, why: "Reversing first would need undoing for a short group." },
];
