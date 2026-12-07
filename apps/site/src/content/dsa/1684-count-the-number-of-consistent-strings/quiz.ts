import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "allowed = \"abc\". Which word is consistent?", options: ["\"cab\"", "\"bad\"", "\"ace\""], answer: 0, why: "c, a and b are all allowed; \"bad\" has d and \"ace\" has e." },
  { q: "With a as bit 0, b as bit 1, c as bit 2, what number stands for the letters {a, c}?", options: ["5", "3", "6"], answer: 0, why: "Bits 0 and 2 are 1 + 4 = 5." },
  { q: "Why is bits & ~mask = 0 the test, not bits = mask?", options: ["A word may use only some of the allowed letters", "Because ~ flips the word", "Because repeated letters add up"], answer: 0, why: "\"a\" is consistent with \"tea\" though it doesn't use t or e; the test only rules out letters outside mask." },
];
