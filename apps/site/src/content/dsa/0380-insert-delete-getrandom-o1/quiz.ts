import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why can't a hash set alone give an O(1) getRandom?", options: ["It has no positions, so reaching its k-th number means walking it", "Hash sets can't hold numbers", "Random numbers are slow"], answer: 0, why: "A random index needs a list; a set only answers membership." },
  { q: "The list is [4, 9, 2] and you remove 4. What does it become?", options: ["[2, 9]", "[9, 2]", "[_, 9, 2]"], answer: 0, why: "The last number, 2, moves into index 0, and the end is dropped." },
  { q: "After moving the last number into the gap, what else must change?", options: ["The map entry of the moved number, to its new index", "Every map entry", "Nothing"], answer: 0, why: "Only the moved number changed position." },
];
