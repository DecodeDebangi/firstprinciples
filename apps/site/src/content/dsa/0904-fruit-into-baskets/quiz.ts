import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "What is the problem asking for, in other words?", options: ["The longest run of trees with at most two types", "The two most common types", "The number of types"], answer: 0, why: "Each basket holds one type, and you can't skip a tree." },
  { q: "Window [1, 2, 1] and the next tree is type 3. What happens?", options: ["Shrink from the left until type 1 or 2 is gone", "Start a new window at the 3", "Skip the 3"], answer: 0, why: "Shrinking keeps every tree that can still be in a valid window." },
  { q: "Why is the window approach O(n) despite the inner while loop?", options: ["left only moves forward, at most n times in all", "The while loop runs once", "Maps are O(1)"], answer: 0, why: "Each tree leaves the window at most once." },
];
