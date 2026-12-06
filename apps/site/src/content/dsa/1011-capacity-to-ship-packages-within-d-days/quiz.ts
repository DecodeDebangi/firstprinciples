import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why does the search start at the heaviest package?", options: ["A smaller ship couldn't carry that package at all", "It's the average", "To save a step"], answer: 0, why: "Packages can't be split." },
  { q: "Why does binary search work here?", options: ["If a capacity works, every bigger one works too", "The weights are sorted", "The days are sorted"], answer: 0, why: "That turns the capacities into \"fail, fail, …, work, work\"." },
  { q: "Can the packages be shipped out of order to fit better?", options: ["No, they ship in the given order", "Yes, any order", "Only the heaviest first"], answer: 0, why: "That's why daysNeeded fills each day greedily in order." },
];
