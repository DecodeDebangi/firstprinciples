import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Tickets JFK-BOS, JFK-SEA, SEA-JFK. What's the trip?", options: ["JFK SEA JFK BOS", "JFK BOS JFK SEA", "JFK BOS SEA JFK"], answer: 0, why: "Going to BOS first strands the other two tickets, since BOS has no way out. So SEA comes first, then back to JFK and on to BOS." },
  { q: "In Hierholzer's algorithm, when is an airport added to the route?", options: ["When it has no unused tickets left", "As soon as you arrive", "When it's the smallest airport"], answer: 0, why: "Only then is everything that leaves it already on the route, so it belongs before all of that in the reversed list." },
  { q: "Why is the route reversed at the end?", options: ["Airports are added from the last one to the first", "To make it alphabetical", "Because the tickets were sorted backwards"], answer: 0, why: "The first airport to run out of tickets is the trip's final stop." },
];
