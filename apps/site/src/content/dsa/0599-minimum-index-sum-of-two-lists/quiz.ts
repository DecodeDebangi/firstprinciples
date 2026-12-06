import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "A common word ties the best sum. What happens?", options: ["It's added to the result", "It replaces the result", "It's skipped"], answer: 0, why: "Every word with the smallest sum belongs in the answer." },
  { q: "A common word beats the best sum. What happens to the result?", options: ["It becomes just this word", "This word is added", "Nothing"], answer: 0, why: "Earlier words had a bigger sum, so they no longer qualify." },
  { q: "Which list goes into the map?", options: ["Either works; then scan the other one", "Always the longer one", "Both"], answer: 0, why: "Mapping the shorter list saves memory, but both give the same answer." },
];
