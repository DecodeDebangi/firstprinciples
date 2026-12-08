import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "How many turns does \"aba\" take?", options: ["2", "3", "1"], answer: 0, why: "Print \"aaa\", then a 'b' over the middle." },
  { q: "How many turns does \"abab\" take?", options: ["3", "2", "4"], answer: 0, why: "Print \"aaa\" over the first three, then 'b' in the middle and 'b' at the end: 3. Two strokes can't make two separate b's and two separate a's." },
  { q: "When s[i] = s[k], why is turns(i, j) at most turns(i + 1, k − 1) + turns(k, j)?", options: ["The stroke that prints s[k] can start at i, so s[i] costs nothing extra", "Equal letters never need printing", "The middle part is always empty"], answer: 0, why: "Stretch s[k]'s stroke left to cover i first, then print the middle on top of it." },
];
