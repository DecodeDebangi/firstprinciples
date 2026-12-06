import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "In the branch version, why must the 15 check come first?", options: ["A multiple of 15 is also a multiple of 3, so the Fizz branch would catch it", "15 is the biggest", "It's faster"], answer: 0, why: "Branches are tried in order, and only the first match runs." },
  { q: "What is entry 10?", options: ["Buzz", "Fizz", "10"], answer: 0, why: "10 is divisible by 5 but not by 3." },
  { q: "Why is building the word easier to extend?", options: ["A new rule is one more check that adds a piece", "It uses less memory", "It skips numbers"], answer: 0, why: "Combinations like FizzBuzz come for free from adding pieces." },
];
