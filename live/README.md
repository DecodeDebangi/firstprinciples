# Live counter

Counts how many people have firstprinciples open right now, for the "● N online" pill (`apps/site/src/lib/live.ts`).

It's a Cloudflare Worker with one Durable Object. Every open tab holds a WebSocket to it and sends its browser's random
id, so several tabs in one browser count once. When someone arrives or leaves, the counter sends the new number to every
tab, at most once every 5 seconds. Idle sockets hibernate, which keeps it inside Cloudflare's free plan: about one
request per page view, against a free allowance of 100,000 a day. Past that, new connections fail until midnight UTC
and the pill hides.

It isn't part of the npm workspaces, so the site's build never installs it.

## Run it locally

```sh
cd live
npm install
npm run dev          # the counter on http://127.0.0.1:8787
npm test             # in another terminal: checks counting, tabs, closing and refusals
```

Point the site at it with `PUBLIC_LIVE_URL=ws://127.0.0.1:8787/ws`.

## Deploy

```sh
npx wrangler login   # once, opens the browser
npm run deploy       # prints the address, https://firstprinciples-live.<your subdomain>.workers.dev
```

Then put that address, with `wss://` and `/ws`, in `URL_BASE` in `apps/site/src/lib/live.ts`.
Check the deployed copy with `LIVE_URL=wss://…/ws LIVE_ORIGIN=https://firstprinciples.debangi.com npm test`.

Only pages on firstprinciples.debangi.com and localhost may connect (see `allowed` in `src/index.ts`).
