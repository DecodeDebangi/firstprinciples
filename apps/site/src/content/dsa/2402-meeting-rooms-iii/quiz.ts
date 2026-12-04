import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "Every room is busy. Which room does the meeting get?", options: ["The one that frees up first, lowest number on a tie", "Room 0", "The least used room"], answer: 0, why: "It waits for the earliest free room." },
  { q: "A delayed meeting of length 5 gets a room free at 10. When does it end?", options: ["15", "Its original end", "10"], answer: 0, why: "It keeps its length." },
  { q: "What decides between two free rooms?", options: ["The lower number", "Which freed up first", "How many meetings each held"], answer: 0, why: "The lowest-numbered free room." },
  { q: "Why two heaps?", options: ["One answers 'lowest free room', the other 'first to free up'", "To sort the meetings", "One per end of the list"], answer: 0, why: "Each question is a heap's top." },
];
