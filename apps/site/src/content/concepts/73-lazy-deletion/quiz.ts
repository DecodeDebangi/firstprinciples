import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page, and part of the question bank on /practice/. */
export const questions: QuizQuestion[] = [
  { q: "Why can't a heap remove any value cheaply?", options: ["Finding a value that isn't on top takes O(n)", "Removing always costs O(n²)", "Heaps can't hold duplicates"], answer: 0, why: "A heap only orders parents above children, so a value can be anywhere below the top." },
  { q: "What does lazy deletion do with a value that should be removed?", options: ["Marks it, and pops it only when it reaches the top", "Searches for it and removes it", "Rebuilds the heap"], answer: 0, why: "Only the top is ever read, so a stale value lower down does no harm." },
  { q: "Why is it safe to leave stale values inside the heap?", options: ["Answers only ever come from the top, which is cleaned before it's used", "They're deleted on the next push", "It isn't safe"], answer: 0, why: "A stale value is popped the moment it would be read." },
  { q: "What does lazy deletion cost?", options: ["The heap can grow larger than the live data", "Wrong answers sometimes", "O(n) per pop"], answer: 0, why: "Stale values take up room until they surface." },
];
