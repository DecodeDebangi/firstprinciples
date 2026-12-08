import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page, and part of the question bank on /practice/. */
export const questions: QuizQuestion[] = [
  { q: "A minimum spanning tree connects 6 nodes. How many edges does it have?", options: ["5", "6", "15"], answer: 0, why: "A spanning tree of n nodes always has n − 1 edges: fewer can't connect them, more would make a loop." },
  { q: "Why does the cheapest way to connect every node never contain a loop?", options: ["Removing any edge of the loop keeps everything connected for less", "Loops are slower to search", "Edges in a loop all cost the same"], answer: 0, why: "Every node on a loop can still be reached the other way round, so one of its edges is wasted cost." },
  { q: "Kruskal's algorithm reaches an edge whose ends are already connected. What does it do?", options: ["Skips it", "Takes it if it's the cheapest left", "Starts over"], answer: 0, why: "Taking it would close a loop without connecting anything new." },
  { q: "What does Prim's algorithm add each round?", options: ["The cheapest edge from the tree to a node outside it", "The cheapest edge left anywhere", "The edge to the nearest node from the start"], answer: 0, why: "It grows one tree, always by the cheapest edge leaving it." },
  { q: "The nodes are split into two groups. Which edge is always safe to put in a minimum spanning tree?", options: ["The cheapest edge crossing between the groups", "The cheapest edge inside the bigger group", "Any edge touching the smaller group"], answer: 0, why: "That's the cut property: any network without it can swap a pricier crossing edge for it." },
  { q: "Every pair of 1,000 points can be linked. Which is the better fit?", options: ["Prim's with an array, O(n²)", "Kruskal's, sorting all the links", "Dijkstra's algorithm"], answer: 0, why: "With about n² edges, sorting them costs more than Prim's n rounds of scanning n values." },
  { q: "Does a minimum spanning tree give the shortest path between two nodes?", options: ["No: it minimises the total of all edges, not one route", "Yes, always", "Only when all edges cost the same"], answer: 0, why: "The tree's route between two nodes can be far longer than their shortest path in the full graph." },
];
