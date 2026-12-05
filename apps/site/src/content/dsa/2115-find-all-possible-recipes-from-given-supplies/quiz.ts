import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "Supplies: flour, sugar. Recipe cake needs flour, egg. Can cake be made?", options: ["No: egg is missing", "Yes", "Only after a second pass"], answer: 0, why: "Egg is neither a supply nor a recipe." },
  { q: "Recipe a needs b, and recipe b needs a. What happens in the queue version?", options: ["Neither count ever reaches zero, so neither is made", "Both are made", "It loops forever"], answer: 0, why: "Each waits for the other." },
  { q: "What starts the queue?", options: ["The supplies", "The recipes", "Recipes with one ingredient"], answer: 0, why: "They're available from the start." },
  { q: "Why does a made recipe go into the queue?", options: ["Other recipes may use it as an ingredient", "To be made again", "To count it twice"], answer: 0, why: "It's now an available item like any supply." },
];
