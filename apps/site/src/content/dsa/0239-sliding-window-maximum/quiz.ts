import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "8 arrives and the deque's back holds 3. What happens to 3?", options: ["It's removed: it can never be a maximum again", "It stays", "It moves to the front"], answer: 0, why: "8 outlasts it and is bigger." },
  { q: "Where is the window's maximum in the deque?", options: ["At the front", "At the back", "In the middle"], answer: 0, why: "The values decrease from front to back." },
  { q: "Why does the deque store positions?", options: ["To tell when the front has left the window", "To sort the values", "To save memory"], answer: 0, why: "Values alone don't say where they are." },
  { q: "What does the heap version do with values that left the window but aren't on top?", options: ["Leaves them until they reach the top", "Removes them right away", "Moves them to the back"], answer: 0, why: "That's lazy deletion." },
];
