// The live counter behind the "N online" pill on firstprinciples.
//
// Every open tab holds one WebSocket to a single Durable Object ("Room"). The room counts how many different
// browsers are connected (each tab sends its browser's random id) and sends the new number to every tab when it
// changes. Idle sockets hibernate, so a quiet room costs nothing on Cloudflare's free plan.
import { DurableObject } from "cloudflare:workers";

export interface Env {
  ROOM: DurableObjectNamespace<Room>;
}

/** Pages that may connect: the live site, and the dev server on any localhost port. */
function allowed(origin: string): boolean {
  if (origin === "https://firstprinciples.debangi.com") return true;
  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}

/** A browser's id: random letters and digits, made by the page. Nothing personal. */
const ID = /^[a-z0-9]{8,40}$/i;

/** Send the count at most this often, so a busy minute doesn't flood every tab with messages. */
const GAP_MS = 5000;

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname !== "/ws") {
      return new Response("The firstprinciples live counter. Pages connect to /ws.\n", { status: 200 });
    }
    if (req.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("Expected a WebSocket.\n", { status: 426 });
    }
    if (!allowed(req.headers.get("Origin") ?? "")) {
      return new Response("This page may not connect.\n", { status: 403 });
    }
    if (!ID.test(url.searchParams.get("id") ?? "")) {
      return new Response("Missing or bad id.\n", { status: 400 });
    }
    return env.ROOM.get(env.ROOM.idFromName("site")).fetch(req);
  },
} satisfies ExportedHandler<Env>;

export class Room extends DurableObject<Env> {
  /** When the count was last sent. Forgotten when the room hibernates, which only means the next one goes at once. */
  private sentAt = 0;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // Keep-alive pings are answered without waking the room.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  async fetch(req: Request): Promise<Response> {
    const id = new URL(req.url).searchParams.get("id")!;
    const { 0: client, 1: server } = new WebSocketPair();
    // The tag carries the browser's id, so it survives hibernation.
    this.ctx.acceptWebSocket(server, [id]);
    // The new tab hears the count straight away; everyone else on the usual schedule.
    server.send(String(this.count()));
    await this.changed();
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(): Promise<void> {
    // Pages send nothing but pings, which are answered above.
  }

  async webSocketClose(ws: WebSocket, code: number): Promise<void> {
    try {
      ws.close(code === 1005 ? 1000 : code, "bye");
    } catch {
      // Already closed.
    }
    await this.changed(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    await this.changed(ws);
  }

  async alarm(): Promise<void> {
    this.broadcast();
  }

  /** How many different browsers have an open socket, leaving out one that is closing. */
  private count(leaving?: WebSocket): number {
    const ids = new Set<string>();
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === leaving || ws.readyState !== WebSocket.OPEN) continue;
      ids.add(this.ctx.getTags(ws)[0]);
    }
    return ids.size;
  }

  /** Someone came or went: send the count now, or set an alarm for when the gap is up. */
  private async changed(leaving?: WebSocket): Promise<void> {
    const wait = this.sentAt + GAP_MS - Date.now();
    if (wait <= 0) {
      this.broadcast(leaving);
    } else if ((await this.ctx.storage.getAlarm()) === null) {
      await this.ctx.storage.setAlarm(Date.now() + wait);
    }
  }

  private broadcast(leaving?: WebSocket): void {
    this.sentAt = Date.now();
    const n = String(this.count(leaving));
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === leaving || ws.readyState !== WebSocket.OPEN) continue;
      try {
        ws.send(n);
      } catch {
        // It closed in the meantime; its close handler sends a fresh count.
      }
    }
  }
}
