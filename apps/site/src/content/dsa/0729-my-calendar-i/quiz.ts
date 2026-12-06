import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Do [2, 6) and [6, 9) overlap?", options: ["No: the first ends as the second starts", "Yes, at 6", "Only if they're the same length"], answer: 0, why: "End times aren't included." },
  { q: "When do [a, b) and [c, d) overlap?", options: ["a < d and c < b", "a < c", "b > d"], answer: 0, why: "Each must start before the other ends." },
  { q: "Why are the two neighbours enough to check?", options: ["Accepted bookings don't overlap, so sorted by start they also end in order", "Only two bookings exist", "Bookings are short"], answer: 0, why: "Anything earlier ends before the previous neighbour does." },
];
