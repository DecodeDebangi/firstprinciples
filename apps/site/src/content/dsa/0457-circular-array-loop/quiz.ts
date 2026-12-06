import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "nums = [2, 2] (length 2). Is there a valid loop?", options: ["No: each spot jumps to itself", "Yes: 0 → 0", "Yes: 0 → 1 → 0"], answer: 0, why: "0 + 2 wraps to 0 and 1 + 2 wraps to 1. One-spot loops don't count." },
  { q: "Why is it safe to set a failed path to 0?", options: ["Any walk reaching it would fail the same way", "Zeros speed up the sort", "The problem asks for it"], answer: 0, why: "From those spots the path is fixed and already broke a rule, so no loop can go through them." },
  { q: "What does a loop need besides coming back?", options: ["All jumps in one direction, and more than one spot", "An even length", "To include index 0"], answer: 0, why: "Those are the two rules for a valid cycle here." },
];
