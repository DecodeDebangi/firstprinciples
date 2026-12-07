import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Two accounts both named Jo share no email. Are they merged?", options: ["No: only a shared email proves it's one person", "Yes: same name", "Only if a third account links them"], answer: 0, why: "Names can repeat; emails decide. (A third account sharing an email with each would link them, though.)" },
  { q: "What does the owner map remember?", options: ["The first account that listed each email", "Every account for each email", "Each account's name"], answer: 0, why: "One owner per email is enough: later accounts with that email are unioned with it." },
  { q: "Accounts #0 {a, b}, #1 {c}, #2 {b, c}. How many people?", options: ["1", "2", "3"], answer: 0, why: "#2 shares b with #0 and c with #1, linking all three." },
];
