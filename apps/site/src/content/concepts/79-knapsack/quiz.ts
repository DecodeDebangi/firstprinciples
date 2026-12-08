import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page, and part of the question bank on /practice/. */
export const questions: QuizQuestion[] = [
  { q: "In a one-row knapsack table, each item may be used at most once. Which way should the capacity loop run?", options: ["From high capacities down", "From low capacities up", "Either way gives the same answer"], answer: 0, why: "Going down, the smaller capacity it reads hasn't been updated for this item yet, so the item can't be added twice." },
  { q: "Coins can be reused as often as you like. Which way should the amount loop run?", options: ["From low amounts up", "From high amounts down", "It must use a full 2D table"], answer: 0, why: "Going up, ways[a − c] may already include coin c, so adding c again is allowed, which is what reuse means." },
  { q: "What does the full knapsack table cost for n items and capacity C?", options: ["O(n · C) time", "O(2ⁿ) time", "O(n + C) time"], answer: 0, why: "One cell per item per capacity, each filled in constant time." },
  { q: "To count how many sets of items fill a capacity exactly, what is the starting value at capacity 0?", options: ["1", "0", "∞"], answer: 0, why: "Taking nothing is the one way to fill capacity 0; every other count is built from it." },
  { q: "Items in the outer loop and capacities inside: what does the count include?", options: ["Each mix of items once, in one order", "Every order separately", "Only single items"], answer: 0, why: "An item is only ever added after the items before it in the list, so each mix appears in one order." },
];
