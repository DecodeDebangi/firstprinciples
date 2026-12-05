import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page, and part of the question bank on /practice/. */
export const questions: QuizQuestion[] = [
  { q: "In a state-space search, what is a node?", options: ["One complete situation, like a lock's combination", "One letter or digit", "One move"], answer: 0, why: "Moves are the edges between situations." },
  { q: "Why is breadth-first search the right choice for 'fewest moves'?", options: ["It reaches everything k moves away before anything k + 1 away", "It uses less memory", "It never revisits a state"], answer: 0, why: "So the first time it reaches the goal is by a shortest route." },
  { q: "When should a state be marked as seen?", options: ["When it's added to the queue", "When it's taken out of the queue", "Only at the goal"], answer: 0, why: "Marking late lets the same state be queued many times." },
  { q: "A word list has 5,000 words of length 5. Which way of finding neighbours is cheaper?", options: ["Changing each letter: 5 × 26 lookups per word", "Comparing against all 5,000 words", "They're the same"], answer: 0, why: "130 lookups beat 5,000 comparisons." },
  { q: "What does searching from both ends save?", options: ["Each side only goes about half the depth, so far fewer states are visited", "It finds a shorter path", "Nothing, it's just tidier"], answer: 0, why: "The number of states grows fast with depth, so halving the depth twice is much smaller." },
  { q: "Searching from the goal backwards needs what?", options: ["Moves that can be undone, so the edges work both ways", "A sorted list of states", "Weights on the moves"], answer: 0, why: "Otherwise the backward search follows moves that don't exist forwards." },
];
