import { ArrayPlayer } from "@firstprinciples/ui";
import * as cs from "../../dsa/0210-course-schedule-ii/steps";
import * as safe from "../../dsa/0802-find-eventual-safe-states/steps";

export default function Viz({ approach }: { approach: "kahn" | "dfs" | "peel" }) {
  if (approach === "peel") return <ArrayPlayer approach={safe.approaches.peel} initialInput={safe.example} fields={safe.fields} prepare={safe.prepare} />;
  return <ArrayPlayer approach={cs.approaches[approach]} initialInput={cs.example} fields={cs.fields} prepare={cs.prepare} />;
}
