import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why are envelopes of equal width sorted taller first?", options: ["So two of the same width can never be chained", "To find the tallest quickly", "It doesn't matter"], answer: 0, why: "After sorting, the height chain must strictly increase; taller-first means a same-width envelope after it is never taller, so it can't wrongly nest inside." },
  { q: "Envelopes 2×3, 3×4 and 3×5. How many nest?", options: ["2", "3", "1"], answer: 0, why: "2×3 fits in either 3-wide one, but 3×4 doesn't fit inside 3×5: widths must be strictly smaller too." },
  { q: "After sorting, what's left to find?", options: ["The longest strictly increasing run of heights, in order", "The tallest envelope", "The widest envelope"], answer: 0, why: "Widths already increase along the list (equal widths can't chain), so only the heights decide." },
];
