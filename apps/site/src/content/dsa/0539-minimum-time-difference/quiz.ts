import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "How far apart are 23:55 and 00:10?", options: ["15 minutes", "1425 minutes", "45 minutes"], answer: 0, why: "Going forward across midnight: 5 minutes to 00:00, then 10 more." },
  { q: "After sorting, which pair is easy to forget?", options: ["The last time and the first, across midnight", "The first two", "The middle two"], answer: 0, why: "The clock wraps, so the latest time is also next to the earliest." },
  { q: "Why can 1440 slots replace sorting?", options: ["Times only take 1440 values, so marking them and walking the slots visits them in order", "1440 is a power of two", "Slots compare faster"], answer: 0, why: "It's a counting sort over the minutes of the day." },
];
