import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Does the pattern \"b*a\" match the text \"a\"?", options: ["Yes", "No"], answer: 0, why: "b* can match zero b's, leaving a to match a." },
  { q: "Does \".*\" match \"xyz\"?", options: ["Yes", "No"], answer: 0, why: "'.' matches any letter and '*' repeats it, so \".*\" matches any text at all." },
  { q: "After a starred letter takes one text letter, where does the pattern go next?", options: ["It stays on the same star", "It moves past the star", "Back to the start"], answer: 0, why: "Staying lets the star take another letter; skipping the pair is the other, separate choice." },
  { q: "Why isn't the table's row 0 (empty text) all false?", options: ["Starred pairs can match nothing, so \"a*b*\" matches the empty text", "Because '.' can match nothing", "It is all false"], answer: 0, why: "Each x* can be used zero times, so a pattern made only of such pairs matches the empty text." },
];
