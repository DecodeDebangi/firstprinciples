import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "s = \"aacecaaa\". What is the longest palindrome s starts with?", options: ["aacecaa", "aa", "aaa"], answer: 0, why: "aacecaa reads the same backwards; only the last a is left over, so the answer is a + s." },
  { q: "Why put # between s and reverse(s)?", options: ["So a matched start can't run past the end of s", "To mark the middle of a palindrome", "Because the table needs odd lengths"], answer: 0, why: "# appears nowhere else, so no start longer than s can match." },
  { q: "What does lps[i] hold?", options: ["The length of the longest start of t that also ends at position i", "Whether t[i] is a palindrome", "The index of the last #"], answer: 0, why: "It's the KMP prefix table: the longest proper prefix that is also a suffix of t[0..i]." },
];
