import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Target 5 minutes. How many minutes does a 9-minute battery give?", options: ["5", "9", "4"], answer: 0, why: "It can only power one computer at a time, so at most 5 minutes of it help." },
  { q: "n = 2, batteries [3, 3, 3]. What's the answer?", options: ["4", "3", "9"], answer: 0, why: "Usable minutes at T = 4: 9 ≥ 8. At T = 5: 9 < 10." },
  { q: "Why is the check enough, with no plan for who uses which battery?", options: ["When each battery is capped at T, the minutes can always be shared out", "It isn't always enough", "Because n is small"], answer: 0, why: "Capped batteries can be laid out in rows of length T without one running two computers at once." },
];
