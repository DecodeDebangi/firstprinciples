import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "Why can a project stay in the heap once it's affordable?", options: ["Capital never goes down", "The heap is sorted", "Projects can be repeated"], answer: 0, why: "Finishing projects only adds capital." },
  { q: "Each round, which project is taken?", options: ["The most profitable affordable one", "The cheapest", "The first in the list"], answer: 0, why: "More capital opens more projects." },
  { q: "What happens when the heap is empty?", options: ["Stop: nothing is affordable now or later", "Take the cheapest anyway", "Skip one round"], answer: 0, why: "Capital can't grow without a project." },
  { q: "Why sort by capital needed?", options: ["So one pointer adds projects as capital grows", "To sort the profits", "The heap needs it"], answer: 0, why: "Each project is looked at once." },
];
