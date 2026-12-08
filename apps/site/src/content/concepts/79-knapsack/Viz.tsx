import { ArrayPlayer } from "@firstprinciples/ui";
import * as split from "../../dsa/0416-partition-equal-subset-sum/steps";
import * as coins from "../../dsa/0518-coin-change-ii/steps";

export default function Viz({ approach }: { approach: "once" | "reuse" }) {
  if (approach === "once") return <ArrayPlayer approach={split.approaches.sums} initialInput={split.example} fields={split.fields} prepare={split.prepare} />;
  return <ArrayPlayer approach={coins.approaches.oneRow} initialInput={coins.example} fields={coins.fields} prepare={coins.prepare} />;
}
