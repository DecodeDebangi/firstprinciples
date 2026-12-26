// The "N online" pill: how many people have firstprinciples open right now.
//
// Each tab keeps one WebSocket to the live counter (the Cloudflare Worker in /live). The counter sends a number
// whenever it changes. The pill shows for any count, and hides whenever the counter can't be reached, so a
// problem with it never shows on the page. On lessons it sits in the topic bar; elsewhere at the top right.

// Set once the counter is deployed (wrangler prints its address). Empty means no pill at all.
const URL_BASE: string = import.meta.env.PUBLIC_LIVE_URL ?? "wss://firstprinciples-live.firstprinciples-live.workers.dev/ws";
const KEY = "firstprinciples:visitor";
const PING_MS = 50_000;

/** A random id for this browser, so several tabs count once. Not linked to anything about the reader. */
function visitorId(): string {
  try {
    let id = localStorage.getItem(KEY);
    if (!id || !/^[a-z0-9]{8,40}$/i.test(id)) {
      id = crypto.randomUUID().replace(/-/g, "");
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    // Storage blocked: this tab counts as its own browser.
    return crypto.randomUUID().replace(/-/g, "");
  }
}

function makePill(): HTMLElement {
  const pill = document.createElement("span");
  pill.className = "live-pill";
  pill.hidden = true;
  pill.innerHTML = `<span class="live-pill__dot" aria-hidden="true"></span><b></b> online`;
  const bar = document.querySelector(".tbar");
  if (bar) {
    pill.classList.add("live-pill--bar");
    const after = bar.querySelector(".tbar__n");
    const before = bar.querySelector(".tbar__list");
    if (after) after.after(pill);
    else if (before) before.before(pill);
    else bar.append(pill);
  } else {
    // Elsewhere it sits in the top bar, before search (on phones the bar has no room: it floats under the bar).
    const end = document.querySelector(".topbar__end");
    pill.classList.add(end ? "live-pill--top" : "live-pill--float");
    if (end) end.prepend(pill); else document.body.append(pill);
  }
  return pill;
}

function show(pill: HTMLElement, n: number): void {
  if (!Number.isFinite(n) || n < 1) {
    pill.hidden = true;
    return;
  }
  pill.querySelector("b")!.textContent = String(n);
  const words = `${n} people have firstprinciples open right now`;
  pill.title = words;
  pill.setAttribute("aria-label", words);
  pill.hidden = false;
}

function start(): void {
  if (!URL_BASE || typeof WebSocket === "undefined") return;
  const pill = makePill();
  const id = visitorId();
  let ws: WebSocket | null = null;
  let ping = 0;
  let retry = 0;
  let wait = 2000;
  let leaving = false;

  const connect = () => {
    clearTimeout(retry);
    if (leaving) return;
    if (ws && ws.readyState <= WebSocket.OPEN) return;
    try {
      ws = new WebSocket(`${URL_BASE}?id=${id}`);
    } catch {
      return;
    }
    ws.addEventListener("open", () => {
      wait = 2000;
      clearInterval(ping);
      ping = window.setInterval(() => ws?.readyState === WebSocket.OPEN && ws.send("ping"), PING_MS);
    });
    ws.addEventListener("message", (e) => {
      if (e.data !== "pong") show(pill, Number(e.data));
    });
    ws.addEventListener("close", () => {
      clearInterval(ping);
      pill.hidden = true;
      if (leaving) return;
      // Try again, waiting longer each time, up to a minute.
      retry = window.setTimeout(connect, wait);
      wait = Math.min(wait * 2, 60_000);
    });
  };

  connect();
  // Phones often drop sockets in the background; reconnect when the tab is looked at again.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      wait = 2000;
      connect();
    }
  });
  // Leaving the page: close cleanly so the count drops at once.
  addEventListener("pagehide", () => {
    leaving = true;
    clearTimeout(retry);
    ws?.close(1000, "bye");
  });
  // Back from the browser's back/forward cache: connect again.
  addEventListener("pageshow", (e) => {
    if (e.persisted) {
      leaving = false;
      wait = 2000;
      connect();
    }
  });
}

// Never slow the page down: connect once it has loaded and the browser is idle.
const begin = () => ("requestIdleCallback" in window ? requestIdleCallback(start, { timeout: 3000 }) : setTimeout(start, 1500));
if (document.readyState === "complete") begin();
else addEventListener("load", begin, { once: true });
