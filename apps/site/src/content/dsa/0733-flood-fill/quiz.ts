import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why check whether the new colour equals the old one first?", options: ["Otherwise painted pixels still match the old colour and the fill never stops", "To save one pixel", "Because the start pixel can't change"], answer: 0, why: "A painted pixel must stop matching, or the recursion revisits it forever." },
  { q: "Which pixels change?", options: ["Those with the start's colour joined to it up, down, left or right", "Every pixel with the start's colour", "The start and its four neighbours"], answer: 0, why: "Same-coloured pixels elsewhere, or joined only diagonally, are untouched." },
  { q: "In the breadth-first version, why paint a pixel as it joins the queue?", options: ["So it isn't queued a second time by another neighbour", "To show the order", "Because the queue needs colours"], answer: 0, why: "Painting marks it as handled at once." },
];
