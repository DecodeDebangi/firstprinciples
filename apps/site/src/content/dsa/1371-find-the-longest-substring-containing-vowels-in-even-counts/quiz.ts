import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "The mask after position 3 and after position 9 are the same. What does that say about positions 4 to 9?", options: ["Every vowel appears an even number of times there", "They contain no vowels", "They are the same letters"], answer: 0, why: "Each vowel's flag flipped an even number of times between the two, so its count there is even." },
  { q: "Why does mask 0 start at index -1?", options: ["It stands for the empty prefix, so substrings starting at 0 can be measured", "Indexes start at -1", "To skip the first letter"], answer: 0, why: "Before any letter every count is 0 (even); i - (-1) = i + 1 is the length from the start." },
  { q: "How many different masks can there be?", options: ["32", "5", "26"], answer: 0, why: "Five yes/no flags give 2^5 = 32 combinations." },
];
