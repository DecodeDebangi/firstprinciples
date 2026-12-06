import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Booked: [1,6) and [3,9). Can [5,7) be added?", options: ["No: time 5 is already covered twice", "Yes: it ends before 9", "Yes: only two bookings exist"], answer: 0, why: "[3,6) is doubled, and [5,7) touches it at 5." },
  { q: "What goes into the doubled list when [3,9) joins [1,6)?", options: ["[3,6)", "[1,9)", "[1,3)"], answer: 0, why: "The overlap runs from the later start to the earlier end." },
  { q: "Why is counting every time unit impractical in general?", options: ["Times can be huge, so one booking covers millions of units", "Counts can't go above 2", "It rejects valid bookings"], answer: 0, why: "Its work grows with the length of a booking, not the number of bookings." },
];
