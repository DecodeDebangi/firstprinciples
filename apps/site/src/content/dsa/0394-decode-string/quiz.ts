import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "What does 3[a2[b]] decode to?", options: ["abbabbabb", "ababab", "abbb"], answer: 0, why: "2[b] is bb, so a2[b] is abb, written 3 times." },
  { q: "What's saved on [?", options: ["The repeat count and the text built so far", "Only the count", "The whole input"], answer: 0, why: "After the group closes, its result goes after the saved text." },
  { q: "Why can a count have more than one digit?", options: ["12[a] means a written twelve times", "It can't", "Digits are letters"], answer: 0, why: "That's why k builds up as k × 10 + digit." },
];
