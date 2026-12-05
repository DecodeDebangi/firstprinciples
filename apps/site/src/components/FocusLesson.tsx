import { useEffect, useState } from "react";
import { ArrayPlayer, ComparePlayer, type Approach, type InputField, type Prepared } from "@firstprinciples/ui";

/** A problem's steps.ts, loaded only when its page opens. */
type StepsModule = {
  approaches: Record<string, Approach<never>>;
  example: never;
  fields: InputField[];
  prepare?: (raw: never) => Prepared<never>;
};
const modules = import.meta.glob<StepsModule>("../content/dsa/*/steps.ts");

export interface LessonTab { id: string; name: string; time: string; space: string }

const RACE = "race";

/**
 * The animation-first lesson: one tab per approach plus a race, the player (guess-first on, code behind a
 * toggle), and two small cards under it: the key idea (hidden until tapped) and the chosen approach's cost.
 */
export default function FocusLesson({ folder, tabs, insight, best }: { folder: string; tabs: LessonTab[]; insight?: string; best: string }) {
  const [mod, setMod] = useState<StepsModule | null>(null);
  const [failed, setFailed] = useState(false);
  // Open on the first approach that reaches the best time, unless a shared link names another.
  const [tab, setTab] = useState(() => (tabs.find((t) => t.time === best) ?? tabs[0]).id);
  const [reveal, setReveal] = useState(false);

  useEffect(() => {
    const load = modules[`../content/dsa/${folder}/steps.ts`];
    if (!load) { setFailed(true); return; }
    load().then(setMod, () => setFailed(true));
    const q = new URLSearchParams(window.location.search).get("approach");
    if (q && tabs.some((t) => t.id === q)) setTab(q);
  }, [folder, tabs]);

  const current = tabs.find((t) => t.id === tab);

  return (
    <div className="fl">
      <div className="fl-tabs" role="tablist" aria-label="Approaches">
        {tabs.map((t, k) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? "is-on" : ""} onClick={() => setTab(t.id)}>
            <span className="fl-tabs__n">{k + 1}</span>
            <span className="fl-tabs__name">{t.name}</span>
            <code className={t.time === best ? "is-best" : ""}>{t.time}</code>
          </button>
        ))}
        <button type="button" role="tab" aria-selected={tab === RACE} className={`fl-tabs__race${tab === RACE ? " is-on" : ""}`} onClick={() => setTab(RACE)}>
          <span className="fl-tabs__name">Race them</span>
        </button>
      </div>

      <div className="fl-stage" role="tabpanel">
        {failed ? (
          <p className="fl-wait">The animation couldn't load. Reload the page to try again.</p>
        ) : !mod ? (
          <p className="fl-wait">Loading the animation…</p>
        ) : tab === RACE ? (
          <ComparePlayer approaches={Object.values(mod.approaches)} initialInput={mod.example} fields={mod.fields} prepare={mod.prepare} />
        ) : (
          <ArrayPlayer key={tab} study codeToggle approach={mod.approaches[tab]} initialInput={mod.example} fields={mod.fields} prepare={mod.prepare} />
        )}
      </div>

      <div className="fl-cards">
        {insight && (
          <button type="button" className={`fl-card fl-card--idea${reveal ? " is-open" : ""}`} aria-expanded={reveal} onClick={() => setReveal(!reveal)}>
            <span className="fl-card__label">Key idea{reveal ? "" : " · tap to reveal"}</span>
            <span className="fl-card__body">{reveal ? insight : "Try the animation first, guessing as you go. Then check your idea here."}</span>
          </button>
        )}
        <div className="fl-card">
          <span className="fl-card__label">{current ? "This approach" : "The race"}</span>
          {current ? (
            <span className="fl-card__body">
              <code>{current.time}</code> time · <code>{current.space}</code> space
              {current.time === best ? <span className="fl-best"> · the fastest here</span> : <span className="fl-slow"> · slower: see the next tab</span>}
            </span>
          ) : (
            <span className="fl-card__body">Pick two approaches above the lanes. The best here is <code>{best}</code>.</span>
          )}
        </div>
      </div>
    </div>
  );
}
