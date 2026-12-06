import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "jewels = \"a\", stones = \"aAa\". How many jewels?", options: ["2", "3", "1"], answer: 0, why: "Letters are case-sensitive, so \"A\" isn't a jewel." },
  { q: "Why build the set from the jewels, not the stones?", options: ["Each stone needs a membership check against the jewel types", "Stones are never repeated", "Sets can only hold jewels"], answer: 0, why: "We count stones, so we look each stone up among the jewel types." },
  { q: "At most how many different letters can the set hold?", options: ["52", "26", "As many as there are stones"], answer: 0, why: "26 lowercase and 26 uppercase letters." },
];
