import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "What is a course's in-degree here?", options: ["How many prerequisites it still waits for", "How many courses need it", "Its position in the order"], answer: 0, why: "Arrows point into a course from each of its prerequisites." },
  { q: "Kahn's algorithm stops with 4 of 6 courses taken. What should it return?", options: ["An empty list: the other 2 wait on each other", "The 4 courses taken", "Any order of all 6"], answer: 0, why: "Courses that never reach count zero form or depend on a cycle." },
  { q: "In the depth-first version, when does a course get added to the finished list?", options: ["After every course that comes after it has finished", "When it's first visited", "When its count reaches zero"], answer: 0, why: "So the finish order is a valid order backwards." },
  { q: "Why does the rescanning version do extra work?", options: ["It rechecks blocked courses every round", "It sorts the courses", "It visits each arrow twice"], answer: 0, why: "Nothing remembers which courses were close to ready." },
];
