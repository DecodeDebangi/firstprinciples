import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Can [1, 2, 3, 5] be split into two groups with equal sums?", options: ["No, the total is odd", "Yes: 1 + 5 and 2 + 3", "Yes: 5 and 1 + 2 + 3"], answer: 0, why: "The total is 11. Two equal whole sums would add up to an even number, so it can't be done." },
  { q: "Why does the loop go from half down to x, not up?", options: ["So each number is used at most once", "So the answer is found sooner", "So the array never goes out of range"], answer: 0, why: "Going down, can[s - x] still holds the value from before x was added. Going up, it might already include x." },
  { q: "Half is 8 and the reachable sums are 0, 2, 3 and 5. Which new sums does the number 5 add?", options: ["7 and 8", "5, 7 and 8", "8 only"], answer: 0, why: "0 + 5 = 5 was already reachable, 2 + 5 = 7 and 3 + 5 = 8 are new, and 5 + 5 = 10 is past 8." },
];
