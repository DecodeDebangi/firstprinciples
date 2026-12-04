import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "A pile of 9 is halved. How many stones are left?", options: ["5", "4", "4.5"], answer: 0, why: "It loses floor(9 / 2) = 4." },
  { q: "Why always halve the largest pile?", options: ["It removes the most stones this move, and that never hurts later", "To keep piles equal", "It's the rule of the problem"], answer: 0, why: "A greedy choice that's always safe here." },
  { q: "Can the same pile be halved twice?", options: ["Yes, if it's still the largest", "No", "Only if k is even"], answer: 0, why: "It goes back into the heap." },
  { q: "What does building the heap cost?", options: ["O(n)", "O(n log n)", "O(k)"], answer: 0, why: "Bottom-up heapify." },
];
