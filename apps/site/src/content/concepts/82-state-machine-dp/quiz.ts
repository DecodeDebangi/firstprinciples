import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page, and part of the question bank on /practice/. */
export const questions: QuizQuestion[] = [
  { q: "When does a DP need a few states per step instead of one number?", options: ["When what's allowed next depends on something besides the position, like whether you hold a share", "Whenever the input is long", "Only when the answer is a count"], answer: 0, why: "The extra state records exactly what the next choice depends on; one number per position can't tell those situations apart." },
  { q: "Why must all the new state values be computed from the old ones before any is overwritten?", options: ["Otherwise one update reads a value from the current step that should still be the previous step's", "To save memory", "Because the states are sorted"], answer: 0, why: "Every transition goes from one step to the next; mixing in an already-updated value takes two steps at once." },
  { q: "A problem has 3 states and n steps, and each update is a fixed few operations. What does it cost?", options: ["O(n) time, O(1) space", "O(3ⁿ) time", "O(n²) time, O(n) space"], answer: 0, why: "A constant amount of work per step, and only the current values of the 3 states need to be kept." },
  { q: "In Best Time to Buy and Sell Stock with Cooldown, which state can buying start from?", options: ["Rest: no share and not sold yesterday", "Sold: sold today", "Hold: already owning a share"], answer: 0, why: "After a sale comes a forced rest day, so a purchase must come from the rest state." },
];
