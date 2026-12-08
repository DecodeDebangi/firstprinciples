import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why is it enough to count words by their last letter?", options: ["Which letter may come next depends only on the last letter", "Every word ends in a vowel", "The first letter never matters"], answer: 0, why: "Two words with the same last letter can be extended in exactly the same ways, so only how many there are matters." },
  { q: "Words of length 2: 3 end in a, 2 in e, 2 in i, 1 in o, 2 in u. Only e may follow a, so how many length-3 words come from the ones ending in a?", options: ["3", "1", "15"], answer: 0, why: "Each of the 3 words ending in a has exactly one way to continue: add e." },
  { q: "How much memory does counting by last letter need, however long the words are?", options: ["Five numbers: O(1)", "One number per word", "O(n) rows that must all be kept"], answer: 0, why: "Each length only needs the five counts of the length before it." },
];
