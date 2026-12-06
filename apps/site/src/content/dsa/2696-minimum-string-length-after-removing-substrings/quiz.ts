import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "What's left of \"CABD\"?", options: ["Nothing", "\"CD\"", "\"CABD\""], answer: 0, why: "Cutting AB brings C and D together, and CD goes too." },
  { q: "Why does a stack fit this problem?", options: ["Each cut joins the letter before it with the next one, like popping the top", "It sorts the letters", "It counts the letters"], answer: 0, why: "After a cancel, the new top is the letter that now sits next to what comes after." },
  { q: "The top is B and the next letter is A. What happens?", options: ["Push A: \"BA\" isn't a pair", "Pop B", "Pop and push"], answer: 0, why: "Only \"AB\" and \"CD\", in that order, cancel." },
];
