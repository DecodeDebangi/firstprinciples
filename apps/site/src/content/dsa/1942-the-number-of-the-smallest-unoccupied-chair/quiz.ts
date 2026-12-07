import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Chair 2 frees at time 5 and a friend arrives at time 5. Can they take chair 2?", options: ["Yes: chairs are given back before the arrival", "No: it frees one moment too late", "Only if chairs 0 and 1 are taken"], answer: 0, why: "A chair whose owner leaves at x is free for anyone arriving at x." },
  { q: "What is the taken heap ordered by?", options: ["Leave time", "Chair number", "Arrival time"], answer: 0, why: "The chairs that free up first must be the first to come back." },
  { q: "Why does the free heap start with chairs 0 to n − 1?", options: ["n friends never need more than n chairs", "Every chair must be used", "So the heap is balanced"], answer: 0, why: "At most n people sit at once." },
];
