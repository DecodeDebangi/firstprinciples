import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "What does \"cats eat fish\" become?", options: ["\"stac tae hsif\"", "\"fish eat cats\"", "\"hsif tae stac\""], answer: 0, why: "Each word's letters reverse; the words stay in their places." },
  { q: "When does a word end during the scan?", options: ["At a space or at the end of the text", "Only at a space", "After every letter"], answer: 0, why: "The last word has no space after it, so the end of the text closes it." },
  { q: "Why work on a list of characters?", options: ["Strings usually can't be changed in place", "Lists are always faster", "To sort the letters"], answer: 0, why: "In most languages a string is fixed, so you swap inside a character list and join it at the end." },
];
