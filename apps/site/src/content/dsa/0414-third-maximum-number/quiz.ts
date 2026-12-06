import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "For [5, 5, 4, 4], what's returned?", options: ["5", "4", "None"], answer: 0, why: "Only two different values, so the maximum is returned." },
  { q: "Why mark empty slots as none instead of a very small number?", options: ["The list itself may contain the smallest possible number", "None is faster", "To skip negatives"], answer: 0, why: "If the third maximum is that small number, a sentinel couldn't tell it apart from empty." },
  { q: "A new number beats first place. What happens to the old first?", options: ["It moves to second, and old second moves to third", "It's thrown away", "It moves to third"], answer: 0, why: "Everyone on the podium shifts down one place." },
];
