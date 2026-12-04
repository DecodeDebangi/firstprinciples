import { ArrayPlayer } from "@firstprinciples/ui";
import * as mx from "../../dsa/0239-sliding-window-maximum/steps";
import * as md from "../../dsa/0480-sliding-window-median/steps";

export default function Viz({ approach }: { approach: "max" | "median" }) {
  if (approach === "max") return <ArrayPlayer approach={mx.approaches.heap} initialInput={mx.example} fields={mx.fields} prepare={mx.prepare} />;
  return <ArrayPlayer approach={md.approaches.heaps} initialInput={md.example} fields={md.fields} prepare={md.prepare} />;
}
