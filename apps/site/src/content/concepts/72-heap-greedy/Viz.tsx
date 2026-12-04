import { ArrayPlayer } from "@firstprinciples/ui";
import * as fb from "../../dsa/1642-furthest-building-you-can-reach/steps";
import * as rf from "../../dsa/0871-minimum-number-of-refueling-stops/steps";

export default function Viz({ approach }: { approach: "ladders" | "refuel" }) {
  if (approach === "ladders") return <ArrayPlayer approach={fb.approaches.heap} initialInput={fb.example} fields={fb.fields} prepare={fb.prepare} />;
  return <ArrayPlayer approach={rf.approaches.heap} initialInput={rf.example} fields={rf.fields} prepare={rf.prepare} />;
}
