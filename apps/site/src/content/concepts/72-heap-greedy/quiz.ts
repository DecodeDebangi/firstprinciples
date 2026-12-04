import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page, and part of the question bank on /practice/. */
export const questions: QuizQuestion[] = [
  { q: "What does a heap add to a greedy algorithm?", options: ["The best choice among those available, in O(log n), as the choices change", "A way to sort once", "Backtracking"], answer: 0, why: "Greedy keeps asking for the best option; a heap keeps it on top." },
  { q: "In Furthest Building, when there are more climbs than ladders, which climb loses its ladder?", options: ["The smallest climb that has one", "The newest climb", "The biggest climb"], answer: 0, why: "Bricks are cheapest spent on the smallest climb." },
  { q: "In Refueling Stops, when do you decide to have stopped at a station?", options: ["Only when the fuel runs out, choosing the biggest station passed", "At every station", "At the first station"], answer: 0, why: "Deciding late, in hindsight, lets you pick the best one." },
  { q: "Why is deciding in hindsight allowed?", options: ["Any station passed could have been a stop, and the order of stops doesn't change the fuel", "Because the heap is sorted", "It isn't always"], answer: 0, why: "Only which stations, not when, affects how far you get." },
];
