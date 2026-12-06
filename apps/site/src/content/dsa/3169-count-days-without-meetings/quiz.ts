import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "The latest busy day is 4 and the next meeting is 8–9. How many free days are in between?", options: ["3", "4", "5"], answer: 0, why: "Days 5, 6 and 7." },
  { q: "Why keep last as a maximum instead of the previous meeting's end?", options: ["A long earlier meeting can end after a later, shorter one", "Meetings never overlap", "To count meetings"], answer: 0, why: "With 1–10 then 2–3, the busy stretch still reaches day 10." },
  { q: "Why is marking days too slow in general?", options: ["Its work grows with the number of days, which can be huge", "It sorts the days", "It counts meetings twice"], answer: 0, why: "Sorting the meetings costs only O(m log m), independent of the number of days." },
];
