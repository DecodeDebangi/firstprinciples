import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Which slots do the negatives fill?", options: ["1, 3, 5, …", "0, 2, 4, …", "The second half"], answer: 0, why: "The answer starts with a positive, so positives take the even slots." },
  { q: "Why not swap numbers in place?", options: ["Swaps would break the original order inside each sign", "Swaps are slower than copies", "The list is read-only"], answer: 0, why: "The positives must keep their order, and so must the negatives." },
  { q: "nums = [-2, 5, -7, 3]. What's the answer?", options: ["[5, -2, 3, -7]", "[5, -7, 3, -2]", "[-2, 5, -7, 3]"], answer: 0, why: "Positives 5, 3 and negatives −2, −7, alternating from a positive." },
];
