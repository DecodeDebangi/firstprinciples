import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "In Fisher–Yates, why must j be allowed to equal i?", options: ["Otherwise the number at i could never stay put, so some orders would be impossible", "To avoid an empty swap", "It isn't allowed"], answer: 0, why: "Each slot must be able to receive any remaining number, itself included." },
  { q: "Why is \"swap every i with a random j from 0 to n − 1\" unfair?", options: ["It has nⁿ equally likely runs, which can't split evenly over n! orders", "It's too slow", "It never moves the first number"], answer: 0, why: "For n = 3 that's 27 runs over 6 orders, so some orders come up more often." },
  { q: "Why is drawing from a bag O(n²)?", options: ["Each draw deletes from the middle of a list, shifting the rest", "It draws n² times", "It sorts the bag"], answer: 0, why: "n deletions, each shifting up to n numbers." },
];
