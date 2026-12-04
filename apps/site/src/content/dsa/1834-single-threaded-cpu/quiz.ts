import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "The CPU is free and nothing has arrived. What happens?", options: ["The time jumps to the next arrival", "It picks the shortest task anyway", "It stops"], answer: 0, why: "It can't run what hasn't arrived." },
  { q: "Two waiting tasks take 2 units each. Which runs?", options: ["The one with the smaller index", "The one that arrived first", "Either"], answer: 0, why: "That's the problem's tie rule." },
  { q: "What is the heap keyed by?", options: ["(length, index)", "Arrival time", "Index only"], answer: 0, why: "Shortest first, smaller index on a tie." },
  { q: "Why sort by arrival?", options: ["So one pointer adds tasks as the time passes", "To run them in arrival order", "The heap needs it"], answer: 0, why: "Each task is looked at once to join the heap." },
];
