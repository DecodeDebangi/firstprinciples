import { useEffect, useState, type MouseEvent } from "react";
import { ArrayPlayer, ComparePlayer, type Approach, type InputField, type Prepared, type QuizQuestion } from "@firstprinciples/ui";
import ProgressToggle from "./ProgressToggle.tsx";

/** A problem's steps.ts, loaded only when its page opens. */
type StepsModule = {
  approaches: Record<string, Approach<never>>;
  example: never;
  fields: InputField[];
  prepare?: (raw: never) => Prepared<never>;
};
const modules = import.meta.glob<StepsModule>("../content/dsa/*/steps.ts");

export interface LessonTab { id: string; name: string; time: string; space: string }
export interface LessonInfo {
  folder: string;
  slug: string;
  title: string;
  difficulty: string;
  brief: string;
  leetcode: { number: number; url: string };
  /** A video walkthrough (YouTube), when the practice plan has one. */
  video?: string;
  tabs: LessonTab[];
  best: string;
  /** Best space, to pick the opening tab when several approaches reach the best time. */
  bestSpace?: string;
  insight?: string;
  questions?: QuizQuestion[];
  next?: { title: string; href: string; sub: string };
}

const RACE = "race";

/** "Check yourself" one question at a time, then "your turn" and the next problem. Fills the side column. */
function EndPanel({ info, again }: { info: LessonInfo; again: () => void }) {
  const qs = info.questions ?? [];
  const [k, setK] = useState(0);
  const [picked, setPicked] = useState<(number | null)[]>(() => qs.map(() => null));
  const right = picked.filter((p, i) => p === qs[i]?.answer).length;
  const answered = picked.filter((p) => p !== null).length;
  const quizDone = k >= qs.length;
  const q = qs[k];
  const mine = picked[k];

  return (
    <>
      {!quizDone && q && (
        <section className="fp-card fl-quiz" aria-label="Check yourself">
          <div className="fl-quiz__top"><span>Check yourself · {k + 1} of {qs.length}</span><span>{answered ? `${right} of ${answered} right` : ""}</span></div>
          <h3 className="fl-quiz__q">{q.q}</h3>
          <div className="fl-quiz__opts">
            {q.options.map((o, i) => (
              <button type="button" key={i} disabled={mine !== null} onClick={() => setPicked(picked.map((p, j) => (j === k ? i : p)))}
                className={mine === null ? "" : i === q.answer ? "is-right" : i === mine ? "is-wrong" : "is-dim"}>{o}</button>
            ))}
          </div>
          {mine !== null && (
            <>
              <p className="fl-quiz__why">{mine === q.answer ? "Right. " : "Not quite. "}{q.why}</p>
              <button type="button" className="fl-primary" onClick={() => setK(k + 1)}>{k + 1 < qs.length ? "Next question →" : "Finish"}</button>
            </>
          )}
        </section>
      )}
      {quizDone && (
        <section className="fp-card fl-turn" aria-label="Your turn">
          {qs.length > 0 && <div className="fl-quiz__top"><span>Check yourself · {right} of {qs.length} right</span></div>}
          <h3 className="fl-quiz__q">Now write it yourself</h3>
          <p>Write the fastest approach without looking, then run it against LeetCode's tests.</p>
          <a className="fl-primary" href={info.leetcode.url} target="_blank" rel="noopener">Solve on LeetCode #{info.leetcode.number} ↗</a>
          <ProgressToggle slug={info.slug} />
        </section>
      )}
      {info.insight && (
        <section className="fp-card fl-idea">
          <span className="fl-label">Key idea</span>
          <p>{info.insight}</p>
        </section>
      )}
      {info.next && (
        <a className="fp-card fl-next" href={info.next.href}>
          <span><span className="fl-label">Next on your path</span><span className="fl-next__title">{info.next.title}</span><span className="fl-next__sub">{info.next.sub}</span></span>
          <span aria-hidden="true">→</span>
        </a>
      )}
      <button type="button" className="fl-again" onClick={again}>Watch it again</button>
      <p className="fl-coffee">Found this useful? <a href="https://buymeacoffee.com/decodedebangi" target="_blank" rel="noopener">☕ Buy me a coffee ↗</a></p>
    </>
  );
}

/**
 * The one-screen lesson: title and approach switcher over the stage, a strip of named steps under it, and the
 * step's words, code and state beside it. After the last step the side column becomes the quiz.
 */
export default function FocusLesson({ info }: { info: LessonInfo }) {
  const { tabs, best } = info;
  const [mod, setMod] = useState<StepsModule | null>(null);
  const [failed, setFailed] = useState(false);
  // Open on the first approach that reaches the best time, unless a shared link names another.
  const [tab, setTab] = useState(() => (tabs.find((t) => t.time === best && t.space === info.bestSpace) ?? tabs.find((t) => t.time === best) ?? tabs[0]).id);

  useEffect(() => {
    const load = modules[`../content/dsa/${info.folder}/steps.ts`];
    if (!load) { setFailed(true); return; }
    load().then(setMod, () => setFailed(true));
    const q = new URLSearchParams(window.location.search).get("approach");
    if (q && tabs.some((t) => t.id === q)) setTab(q);
  }, [info.folder, tabs]);

  const current = tabs.find((t) => t.id === tab);
  // Opens the write-up at this approach's complexity box (one box per approach, in the same order as the tabs).
  const showWorking = (e: MouseEvent) => {
    const notes = document.querySelector<HTMLDetailsElement>(".notes__box");
    const box = notes?.querySelectorAll<HTMLElement>(".cx")[tabs.findIndex((t) => t.id === tab)];
    if (!notes || !box) return; // falls back to the plain #notes link
    e.preventDefault();
    notes.open = true;
    const work = box.querySelector("details");
    if (work) work.open = true;
    box.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    box.querySelector("summary")?.focus({ preventScroll: true });
  };
  const head = (
    <div className="fl-head">
      <div className="fl-titlerow">
        <h1 data-pslug={info.slug}>{info.title}</h1>
        <span className={`pill pill--${info.difficulty}`}>{info.difficulty}</span>
        <span className="fl-spacer" />
        <a className="fl-lc" href={info.leetcode.url} target="_blank" rel="noopener">LeetCode {info.leetcode.number} ↗</a>
        {info.video && <a className="fl-lc fl-vid" href={info.video} target="_blank" rel="noopener" title={`Video walkthrough of ${info.title} on YouTube`}>▶ Video</a>}
      </div>
      <p className="fl-brief">{info.brief}</p>
      <div className="fl-tabrow">
        <div className="fl-tabs" role="tablist" aria-label="Approach">
          {tabs.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>{t.name}</button>
          ))}
          <button type="button" role="tab" aria-selected={tab === RACE} onClick={() => setTab(RACE)}>Race</button>
        </div>
        <span className="fl-cost">
          {current ? <><code>{current.time}</code> time · <code>{current.space}</code> space{current.time !== best && <span className="fl-slow"> · slower</span>}</> : "Two approaches, one clock"}
          {current && <>{" · "}<a className="fl-notes fl-why" href="#notes" onClick={showWorking}>How we get this ↓</a></>}
          {" · "}<a className="fl-notes" href="#notes">Notes ↓</a>
        </span>
      </div>
    </div>
  );

  if (failed || !mod) {
    return (
      <div className="fl fl--wait">
        <div className="fp-lesson__main">{head}<p className="fl-wait">{failed ? "The animation couldn't load. Reload the page to try again." : "Loading the animation…"}</p></div>
      </div>
    );
  }
  if (tab === RACE) {
    return (
      <div className="fl fl--race">
        <div className="fp-lesson__main">
          {head}
          <ComparePlayer approaches={Object.values(mod.approaches)} initialInput={mod.example} fields={mod.fields} prepare={mod.prepare} />
        </div>
      </div>
    );
  }
  return (
    <div className="fl">
      <ArrayPlayer key={tab} approach={mod.approaches[tab]} initialInput={mod.example} fields={mod.fields} prepare={mod.prepare}
        lesson={{ head, end: (again) => <EndPanel info={info} again={again} /> }} />
    </div>
  );
}
