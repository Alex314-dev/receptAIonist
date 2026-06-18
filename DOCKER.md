# Docker self-hosting (outline — not yet implemented)

This document outlines how to containerize receptAIonist for **24/7 self-hosting** with a stable
public URL for Retell. None of the files below exist yet — this is a plan to implement later. For
local development you don't need any of this; see [`docs/retell-setup.md`](docs/retell-setup.md).

## Goal & when to use it

Package the Next.js app and the tunnel as auto-restarting containers so the receptionist stays
reachable without babysitting a terminal. Use this when you want it always-on rather than only
during dev sessions.

**Always-on caveat:** `restart: unless-stopped` keeps the *containers* alive across crashes and
reboots, but it cannot keep a powered-off machine up. True 24/7 needs an always-on host — a small
VPS (Hetzner/DigitalOcean/etc.) or an always-on box. A laptop that sleeps will drop calls.

No database container is needed — Supabase is cloud-hosted.

## Files to add

### 1. `next.config.ts` — enable standalone output

Add `output: "standalone"` to the existing config. Next 16 then emits `.next/standalone/server.js`
with only the traced dependencies (no full `node_modules` in the runtime image).

- `public/` and `.next/static` are **not** included in `standalone` — the Dockerfile copies them
  in manually.
- Engine requirement: Node **≥ 20.9**.

> Per [`CLAUDE.md`](CLAUDE.md), invoke the `next-best-practices` skill before editing
> `next.config.ts`, and `test-driven-development` before any route-logic change.

### 2. `Dockerfile` — multi-stage build

Base image `node:22-alpine` (LTS; satisfies Next's engine requirement).

- **deps:** copy `package.json` + `package-lock.json`, run `npm ci`.
- **builder:** copy source + deps; declare `ARG` + `ENV` for the build-time public vars
  (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`) — Next inlines `NEXT_PUBLIC_*` at
  `next build`. Run `npm run build`.
- **runner:** minimal image, `NODE_ENV=production`, run as a non-root user. Copy from builder:
  - `.next/standalone` → `./`
  - `.next/static` → `./.next/static`
  - `public` → `./public`

  Then `EXPOSE 3000`, `ENV HOSTNAME=0.0.0.0 PORT=3000`, `CMD ["node", "server.js"]`. Runtime
  secrets are injected at run time (compose `env_file`), never baked into the image.

### 3. `.dockerignore`

Exclude: `node_modules`, `.next`, `.git`, `.env*`, `data/`, `*.tsbuildinfo`, `.claude`, `docs`.
Keeps the build context small and prevents leaking local `.env.local` into the image.

### 4. `docker-compose.yml` — two services

- **`web`**: `build` with `args` for the two `NEXT_PUBLIC_*` vars; `env_file: .env.local` for
  runtime secrets; `restart: unless-stopped`. Publish the port only to localhost
  (`127.0.0.1:3000:3000`) for debugging — not `0.0.0.0`.
- **`ngrok`**: image `ngrok/ngrok:latest`,
  `command: http web:3000 --url=https://your-name.ngrok-free.app`, env `NGROK_AUTHTOKEN`,
  `depends_on: [web]`, `restart: unless-stopped`. Forwards your reserved static domain to the
  internal `web:3000`.

  > Alternative: swap `ngrok` for a Cloudflare named tunnel (`cloudflare/cloudflared:latest`,
  > `command: tunnel --no-autoupdate run`, env `TUNNEL_TOKEN`) if you own a domain on Cloudflare.

## Environment variables — the key gotcha

`NEXT_PUBLIC_*` are inlined at **build** time, so they must be present during `next build` (as
Docker build args). Everything else is read at **runtime**.

| Variable | When needed | How provided |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | build | Dockerfile `ARG`/`ENV` + compose `build.args` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | build | same |
| `SUPABASE_SERVICE_ROLE_KEY` | runtime | compose `env_file: .env.local` |
| `RETELL_API_KEY`, `RETELL_AGENT_ID` | runtime | same |
| `NGROK_AUTHTOKEN` | runtime (ngrok) | compose env / `.env.local` |

## Verify

1. `docker compose build` — build succeeds, standalone server produced.
2. `docker compose up -d` — both `web` and `ngrok` running.
3. `docker compose logs web` — server listening on `0.0.0.0:3000`; `ngrok` logs show the tunnel
   established on `https://your-name.ngrok-free.app`.
4. `curl -i http://localhost:3000` and `curl -i https://your-name.ngrok-free.app/` — both return
   the dashboard HTML.
5. `curl -i -X POST https://your-name.ngrok-free.app/api/retell/functions/check-availability`
   with a sample body — confirm a JSON response (and a Supabase read).
6. Reboot test: reboot the host (or `docker compose restart`) and confirm both services come back
   automatically.
7. Point the Retell dashboard's function/webhook URLs at the fixed domain and place a test call.

## Notes

- ngrok free tier: one reserved domain + monthly connection/data caps — fine for a single shop. If
  outgrown, move to a Cloudflare named tunnel (paid domain) or a paid ngrok plan; the rest of the
  stack is unchanged.
- The Next 16 self-hosting guide recommends a reverse proxy for direct internet exposure; here the
  tunnel terminates the public connection at ngrok's/Cloudflare's edge, which covers that concern.
