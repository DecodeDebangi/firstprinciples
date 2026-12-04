import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "When does the heap version add a stop?", options: ["When the reach falls short of what's needed", "At every station", "At the first station"], answer: 0, why: "Only then is a stop necessary." },
  { q: "Which station does it choose?", options: ["The one with the most fuel among those passed", "The nearest", "The last one passed"], answer: 0, why: "It extends the reach the most." },
  { q: "Why can the choice be made in hindsight?", options: ["Only which stations are used matters, not when", "Fuel tanks are unlimited", "Stations can be revisited"], answer: 0, why: "All the passed fuel would be in the tank by now." },
  { q: "When does it return −1?", options: ["The fuel runs out and no unused passed station is left", "After n stops", "When a station is empty"], answer: 0, why: "Nothing can extend the reach." },
];
