import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "A route's height changes are 2, 5 and 1. What's its effort?", options: ["5", "8", "1"], answer: 0, why: "The largest single change." },
  { q: "Effort so far is 3, and the next step climbs 2. What's the effort after it?", options: ["3", "5", "2"], answer: 0, why: "max(3, 2)." },
  { q: "Why does binary search on the effort work?", options: ["If effort L is enough, any bigger L is too", "Efforts are sorted", "The grid is sorted"], answer: 0, why: "So the answers that work form a range starting at the answer." },
  { q: "Why can a popped cell's effort be trusted?", options: ["Later steps can only keep or raise the worst step", "It was the first one pushed", "Its neighbours are higher"], answer: 0, why: "So nothing still in the heap can beat it." },
];
