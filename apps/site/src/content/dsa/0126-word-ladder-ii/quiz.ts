import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why must a word keep every parent from the layer before, not just the first one found?", options: ["Each parent starts a different shortest sequence", "To avoid visiting it twice", "The first parent might be wrong"], answer: 0, why: "Two words one layer back both lead to it in the fewest changes; dropping one loses those sequences." },
  { q: "Why stop the layer search once the end word is reached?", options: ["Later layers only give longer sequences", "The queue is empty", "The end has no neighbours"], answer: 0, why: "Every layer is one more change, so the first layer holding the end word sets the shortest length." },
  { q: "Why mark a whole layer as seen only after building it?", options: ["So two words in the same layer can both record the same next word as a child", "To save memory", "So the search goes deeper first"], answer: 0, why: "Marking too early would stop the second parent from being recorded." },
];
