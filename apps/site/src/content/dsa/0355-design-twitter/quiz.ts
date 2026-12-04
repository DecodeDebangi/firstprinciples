import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "Why are each user's tweets already sorted?", options: ["They're appended in the order they're posted", "The heap sorts them", "Tweet ids are sorted"], answer: 0, why: "A global clock stamps each post." },
  { q: "After popping a user's newest tweet, what joins the heap?", options: ["That user's next older tweet", "Every other tweet of theirs", "Nothing"], answer: 0, why: "Exactly like merging sorted lists." },
  { q: "Why can the merge stop early?", options: ["Only the newest 10 are needed", "The heap is empty", "Users have at most 10 tweets"], answer: 0, why: "The rest would never be shown." },
  { q: "Whose tweets can be in user 1's feed?", options: ["User 1's and those of everyone they follow", "Only followers'", "Everyone's"], answer: 0, why: "Self plus followees." },
];
