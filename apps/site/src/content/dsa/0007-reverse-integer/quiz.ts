import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why check rev before computing rev × 10 + d?", options: ["Computing it first could already go past 32 bits", "To skip zeros", "It makes the loop faster"], answer: 0, why: "If the result overflows, the damage is done; the check keeps every number in range." },
  { q: "What does 120 reverse to?", options: ["21", "021", "0"], answer: 0, why: "The trailing zero becomes a leading zero, which a number doesn't keep." },
  { q: "What does x mod 10 give?", options: ["The last digit of x", "The first digit of x", "x with its last digit removed"], answer: 0, why: "The remainder after dividing by 10 is the ones digit; floor(x / 10) removes it." },
];
