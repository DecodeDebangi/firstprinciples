import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "When is a window of k numbers all different?", options: ["When the count map has k keys", "When the sum is largest", "When the map has one key"], answer: 0, why: "Each different value is one key; a repeat makes fewer than k." },
  { q: "What is returned if no window is all different?", options: ["0", "-1", "The biggest sum anyway"], answer: 0, why: "No valid window, so the best stays 0." },
  { q: "Why remove a value from the map when its count hits 0?", options: ["Otherwise the key count overstates the different values", "To save time", "Maps can't hold zeros"], answer: 0, why: "The check relies on the number of keys." },
];
