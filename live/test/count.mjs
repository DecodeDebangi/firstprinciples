// Checks the live counter against a running copy (npm run dev, then npm test in another terminal).
// LIVE_URL picks another copy, e.g. the deployed one: LIVE_URL=wss://….workers.dev/ws npm test
import { WebSocket } from "undici";

const URL_ = process.env.LIVE_URL ?? "ws://127.0.0.1:8787/ws";
const ORIGIN = process.env.LIVE_ORIGIN ?? "http://localhost:4321";
const GAP = 5000; // the counter's gap between broadcasts
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (ok, what) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) failed++; };

/** Open a socket for browser `id`; `last` holds the newest count it heard. */
function open(id, origin = ORIGIN) {
  return new Promise((resolve) => {
    const ws = new WebSocket(`${URL_}?id=${id}`, { headers: { Origin: origin } });
    const tab = { ws, last: null, opened: false };
    ws.addEventListener("message", (e) => { tab.last = Number(e.data); });
    ws.addEventListener("open", () => { tab.opened = true; });
    ws.addEventListener("error", () => resolve(tab));
    ws.addEventListener("close", () => resolve(tab));
    const t = setInterval(() => { if (tab.last !== null) { clearInterval(t); resolve(tab); } }, 20);
  });
}

const run = Math.random().toString(36).slice(2, 8);
const id = (k) => `test${run}${k}`;

const a = await open(id("a"));
check(a.last === 1, `first browser hears 1 (heard ${a.last})`);

const b = await open(id("b"));
const c = await open(id("c"));
check(c.last === 3, `a new browser hears the count at once: 3 (heard ${c.last})`);
await sleep(GAP + 500);
check(a.last === 3, `older tabs catch up within the gap: 3 (heard ${a.last})`);

const a2 = await open(id("a"));
check(a2.last === 3, `a second tab in the same browser counts once: 3 (heard ${a2.last})`);

b.ws.close();
await sleep(GAP + 500);
check(a.last === 2, `a closed tab drops out: 2 (heard ${a.last})`);

a.ws.close();
await sleep(GAP + 500);
check(c.last === 2, `closing one of two tabs keeps that browser counted: 2 (heard ${c.last})`);

const bad = await open(id("x"), "https://example.com");
check(!bad.opened, "a page on another site is refused");
const noId = await open("x!");
check(!noId.opened, "a bad id is refused");

a2.ws.close(); c.ws.close();
await sleep(300);
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
