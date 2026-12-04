import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "Holding 3, 2 and 5 (one per list), what range do they cover?", options: ["[2, 5]", "[3, 5]", "[2, 3]"], answer: 0, why: "From the smallest held to the largest." },
  { q: "Which held value is replaced next?", options: ["The smallest", "The largest", "Any"], answer: 0, why: "Only that can raise the start." },
  { q: "When does the heap version stop?", options: ["When the smallest held value is the last of its list", "After k steps", "When the range is 0"], answer: 0, why: "That list can't move on." },
  { q: "Why is the heap only size k?", options: ["It holds one value per list", "k is small", "Values are removed in pairs"], answer: 0, why: "Each pop is followed by one push from the same list." },
];
