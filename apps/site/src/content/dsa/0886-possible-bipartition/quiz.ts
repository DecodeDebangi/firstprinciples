import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "4 people, dislikes 1-2, 2-3, 3-4, 4-1. Can they be split?", options: ["Yes: {1, 3} and {2, 4}", "No", "Yes: {1, 2} and {3, 4}"], answer: 0, why: "Each dislike joins an odd-numbered person to an even-numbered one, so those two groups work. {1, 2} fails because 1 and 2 dislike each other." },
  { q: "Person 3 is in group A and dislikes person 5, who has no group yet. What happens to 5?", options: ["5 is painted B", "5 is painted A", "5 is skipped"], answer: 0, why: "Someone 3 dislikes can't share 3's group, so 5 is forced into the other one." },
  { q: "Why can person 1 always be put in group A?", options: ["Swapping the two groups gives an equally good split", "Person 1 has the fewest dislikes", "Group A must not be empty"], answer: 0, why: "Any valid split stays valid with the group names swapped, so one of them has person 1 in A." },
];
