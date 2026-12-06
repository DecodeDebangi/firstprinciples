import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "s1 = \"go go\", s2 = \"stop\". Which words are uncommon?", options: ["stop", "go and stop", "go"], answer: 0, why: "\"go\" appears twice in s1, so it isn't uncommon even though s2 lacks it." },
  { q: "Why can both sentences be counted together?", options: ["Uncommon means exactly once in both sentences combined", "The sentences are always equal", "To save a loop"], answer: 0, why: "Once in one sentence and never in the other is the same as once overall." },
  { q: "What does the map-based version cost for w words?", options: ["O(w)", "O(w²)", "O(w log w)"], answer: 0, why: "One update per word, then one pass over the map." },
];
