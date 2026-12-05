import { ArrayPlayer } from "@firstprinciples/ui";
import * as cf from "../../dsa/0787-cheapest-flights-within-k-stops/steps";
import * as city from "../../dsa/1334-find-the-city-with-the-smallest-number-of-neighbors-at-a-threshold-distance/steps";

export default function Viz({ approach }: { approach: "rounds" | "floyd" }) {
  if (approach === "floyd") return <ArrayPlayer approach={city.approaches.floyd} initialInput={city.example} fields={city.fields} prepare={city.prepare} />;
  return <ArrayPlayer approach={cf.approaches.rounds} initialInput={cf.example} fields={cf.fields} prepare={cf.prepare} />;
}
