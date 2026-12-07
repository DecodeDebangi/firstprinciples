import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "A trip (3, 2, 6) is written into a difference array. What changes?", options: ["+3 at km 2 and −3 at km 6", "+3 at every km from 2 to 5", "+3 at km 2 and −3 at km 5"], answer: 0, why: "They get on at 2 and off at 6, so only those two entries change." },
  { q: "Why is the heap keyed by drop-off km?", options: ["So whoever gets off next is on top, ready to pop", "So the trips stay sorted by pick-up", "So the heap holds the most people"], answer: 0, why: "Before each pick-up, pop everyone who has already got off." },
  { q: "Someone gets off at km 4 and someone else gets on at km 4. Do they ever share the car?", options: ["No: the first leaves before the second gets on", "Yes, for one kilometre", "Only if there's a free seat"], answer: 0, why: "A trip covers from up to to − 1, so the seat is free at km 4." },
];
