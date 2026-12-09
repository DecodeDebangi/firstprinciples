import { ArrayPlayer } from "@firstprinciples/ui";
import * as part from "../../dsa/0698-partition-to-k-equal-sum-subsets/steps";
import * as walk from "../../dsa/0847-shortest-path-visiting-all-nodes/steps";

export default function Viz({ approach }: { approach: "masks" | "walk" }) {
  if (approach === "masks") return <ArrayPlayer approach={part.approaches.masks} initialInput={part.example} fields={part.fields} prepare={part.prepare} />;
  return <ArrayPlayer approach={walk.approaches.bfs} initialInput={walk.example} fields={walk.fields} prepare={walk.prepare} />;
}
