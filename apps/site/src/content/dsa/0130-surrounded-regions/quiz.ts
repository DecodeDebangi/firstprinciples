import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Which O's survive?", options: ["Those joined (up, down, left, right) to an O on the border", "Those next to any X", "Only O's on the border itself"], answer: 0, why: "A group touching the border can't be surrounded." },
  { q: "Why mark safe O's with a third letter instead of flipping straight away?", options: ["So the final pass can tell safe O's from captured ones", "Because X and O look alike", "To save memory"], answer: 0, why: "After marking, any O left is captured and any S goes back to O." },
  { q: "Board XXX / XOX / XXX. What happens to the middle O?", options: ["It becomes X", "It stays O", "It becomes S"], answer: 0, why: "It doesn't touch the border, so it's captured." },
];
