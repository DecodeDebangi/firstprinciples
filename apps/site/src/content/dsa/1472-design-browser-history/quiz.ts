import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "History home, news, blog with cur on news. visit mail. Where can forward go now?", options: ["Nowhere: blog was dropped", "To blog", "To home"], answer: 0, why: "Visiting clears all forward history." },
  { q: "cur = 1, back 5. Where does cur land?", options: ["0: it can't go past the first page", "-4", "It stays at 1"], answer: 0, why: "back stops at the homepage." },
  { q: "In the array version, why keep last instead of deleting forward pages?", options: ["Overwriting later is O(1); deleting could take O(n)", "Deleting is impossible", "It sorts the pages"], answer: 0, why: "Pages after last are simply ignored." },
];
