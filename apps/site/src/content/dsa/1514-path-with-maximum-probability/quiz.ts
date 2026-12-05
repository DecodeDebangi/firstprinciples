import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "A path's edges have chances 0.5 and 0.8. What's the path's chance?", options: ["0.4", "1.3", "0.65"], answer: 0, why: "Chances along a path multiply." },
  { q: "Why can the likeliest node in the heap be finished?", options: ["More edges can only lower a chance, never raise it", "It was pushed first", "Its edges are likelier"], answer: 0, why: "Every chance is at most 1." },
  { q: "When can the search stop early?", options: ["When end comes out of the heap", "When end is first pushed", "When the heap has one entry"], answer: 0, why: "A pushed value may still improve; a popped one can't." },
  { q: "What's returned if end can't be reached?", options: ["0", "-1", "1"], answer: 0, why: "A chance of zero." },
];
