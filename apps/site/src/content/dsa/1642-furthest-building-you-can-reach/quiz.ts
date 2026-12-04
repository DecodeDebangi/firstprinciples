import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "Why do ladders belong on the biggest climbs?", options: ["A ladder saves as many bricks as the climb's height", "Ladders are free", "Small climbs can't use ladders"], answer: 0, why: "Spending them on small climbs wastes their value." },
  { q: "The heap holds more climbs than ladders. Which climb gets bricks?", options: ["The smallest one in the heap", "The newest one", "The largest one"], answer: 0, why: "Bricks are cheapest on the smallest climb." },
  { q: "Why is it fine to move a ladder from an earlier climb?", options: ["Only which climbs get ladders matters, not when it was decided", "Ladders can be reused", "It isn't"], answer: 0, why: "The total bricks only depend on the set of climbs paid in bricks." },
  { q: "How big can the heap get?", options: ["Ladders + 1", "n", "The number of bricks"], answer: 0, why: "It's trimmed back after every push." },
];
