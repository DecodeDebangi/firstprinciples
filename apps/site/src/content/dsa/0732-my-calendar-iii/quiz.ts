import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Booking [3, 9) adds what to the change map?", options: ["+1 at 3 and -1 at 9", "+1 at every time from 3 to 8", "-1 at 3 and +1 at 9"], answer: 0, why: "One more booking is running from 3, one fewer from 9." },
  { q: "Changes in time order: +1, +1, -1, +1, -1, -1. What is the peak?", options: ["2", "3", "1"], answer: 0, why: "Running totals: 1, 2, 1, 2, 1, 0." },
  { q: "Why does the sweep beat counting every unit?", options: ["Its work depends on the number of bookings, not their length", "It skips bookings", "It never sorts"], answer: 0, why: "Only the 2n start and end points are visited." },
];
