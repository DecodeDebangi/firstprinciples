import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "s = \"robot\", t = \"rot\". How many letters must be appended?", options: ["0", "1", "2"], answer: 0, why: "r, o, then the final t: \"rot\" is already in \"robot\" in order." },
  { q: "s = \"cab\", t = \"abc\". How many letters must be appended?", options: ["1", "0", "3"], answer: 0, why: "a and b are found in order; the c in s comes before them, so c must be appended." },
  { q: "On a mismatch, which pointer moves?", options: ["The one in s", "The one in t", "Both"], answer: 0, why: "The letter t needs is still needed; only the letter of s is used up." },
];
