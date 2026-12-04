import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "The two tops are equal. Who is hired?", options: ["The one from the front", "The one from the back", "Either"], answer: 0, why: "The front one has the lower position." },
  { q: "After hiring from the back, what happens?", options: ["The back heap takes the next worker in from the middle", "Both heaps refill", "Nothing"], answer: 0, why: "Only the side that lost a worker refills." },
  { q: "When do the pointers stop refilling?", options: ["When lo passes hi: everyone is already in a heap", "After k sessions", "Never"], answer: 0, why: "Otherwise a worker would be in both heaps." },
  { q: "Why two heaps rather than one?", options: ["The candidates come from two separate ends that refill separately", "To sort the costs", "One per session"], answer: 0, why: "Each end's block changes on its own." },
];
