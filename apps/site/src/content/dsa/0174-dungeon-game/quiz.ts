import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "The next rooms need 4 (down) and 7 (right), and this room takes 3 health. What's needed on entering it?", options: ["7", "1", "10"], answer: 0, why: "Take the cheaper next room, 4, and add back the 3 this room takes: 4 − (−3) = 7." },
  { q: "The next room needs 2 and this room gives 6 health. What's needed on entering it?", options: ["1", "-4", "8"], answer: 0, why: "2 − 6 is −4, but the knight must have at least 1 health to be alive, so max(1, −4) = 1." },
  { q: "Why is the table filled from the bottom-right corner?", options: ["Each room's need depends on the rooms after it", "Because the knight starts there", "It's the same either way"], answer: 0, why: "Health needed on entering depends on what comes next, so the later rooms must be worked out first." },
];
