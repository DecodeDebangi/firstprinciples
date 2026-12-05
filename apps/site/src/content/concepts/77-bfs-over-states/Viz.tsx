import { ArrayPlayer } from "@firstprinciples/ui";
import * as lock from "../../dsa/0752-open-the-lock/steps";
import * as wl from "../../dsa/0127-word-ladder/steps";

export default function Viz({ approach }: { approach: "bfs" | "both" | "letters" }) {
  if (approach === "letters") return <ArrayPlayer approach={wl.approaches.letters} initialInput={wl.example} fields={wl.fields} prepare={wl.prepare} />;
  return <ArrayPlayer approach={lock.approaches[approach]} initialInput={lock.example} fields={lock.fields} prepare={lock.prepare} />;
}
