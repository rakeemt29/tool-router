# 🧭 Tool Router

A small, runnable demo of a routing pattern I built at work: instead of a
hardcoded list of downstream tool names, a router *discovers* tools from a
hub at runtime and uses forced LLM tool-choice — an enum constrained to
whatever tools are currently live — to pick one. There's no free-text tool
name for the model to hallucinate, and nothing to keep in sync by hand when
the hub's tool list changes.

## ⚡ Quick Demo (2 Minutes)

```bash
npm install
npm run demo
```

No API key required — the demo runs against a deterministic mock chat client
by default. Set `ANTHROPIC_API_KEY` in your environment first to run the same
demo against the real Anthropic API with genuine forced tool-choice calls.

## 🎯 What This Proves

At a previous job, a routing layer picked a downstream tool from a hardcoded
`ROUTE_CANDIDATES` list. Every time the tool hub it pointed at changed — a
tool renamed, removed, or added — the list silently drifted out of sync and
calls to a stale name failed in production.

The fix: stop hardcoding the list. Discover it from the hub, cache it for a
short TTL, and constrain the LLM call so it can only select a name that's
*currently* on the list — the enum is rebuilt from live state on every call.
This demo reproduces that mechanism end to end: a hub whose tools change
while the router is running, and a router that adapts automatically, with no
code change and no redeploy.

## 🧱 Architecture

```
apps/cli  (npm run demo)
  │  imports
  ▼
packages/router-core        packages/hub-core
  ToolDiscovery (TTL cache)    ToolRegistry (add/list/remove)
  selectTool() + 2 guards      createHubServer() — Fastify
  ChatClient (real | mock)
  │                             ▲
  └──────── HTTP: GET /tools ───┘
            HTTP: POST/DELETE /admin/tools
```

`apps/hub` is a thin standalone entrypoint around `hub-core` — run it on its
own to `curl` the hub directly. The CLI demo starts the same `hub-core`
factory in-process on an ephemeral port and talks to it purely over
`fetch()`, the same code path as if it were a separate deployed service.
`router-core` never imports `hub-core`'s types; it only knows a generic
`GET /tools` HTTP contract, matching a real microservice boundary.

## 🛡️ How the Guards Work

`selectTool()` has two safety checks:

1. **`DiscoveryNotRunError`** — thrown if a tool is requested before
   `discover()` has ever run. There's no enum to constrain the model with
   yet, so this fails loudly instead of routing against nothing.
2. **`UnknownToolSelectedError`** — thrown if the chosen tool name isn't in
   the *current* cached list. The forced `tool_choice` enum should already
   make this impossible, but this is defense in depth for the case where
   that constraint is bypassed or a client misbehaves. The demo triggers it
   deliberately with a `FaultInjectingChatClient` that forces a tool name the
   hub just removed.

## 🧪 Running the Tests

```bash
npm test
```

All unit tests run against a deterministic mock client — zero live API
calls, no key required. One additional contract test
(`contract.live.test.ts`) is gated on `ANTHROPIC_API_KEY`: it's skipped
entirely when the key is absent, and only makes a real forced tool-choice
call against the live API when it's present.

## 🛠️ Development Scripts

```bash
npm run build   # turbo run build — compiles every package/app
npm run lint    # turbo run lint
npm run test    # turbo run test
npm run dev     # apps/hub in watch mode, for manual curl exploration
npm run demo    # the full CLI narrative
```

To explore the hub standalone:

```bash
cd apps/hub && npm run dev
curl localhost:4001/tools
```

## 🎯 Why This Project Exists

Most explanations of "LLM tool routing" stop at a diagram: a box labeled
"router" with an arrow to a box labeled "tools." What's actually
interesting is the failure mode a naive version has — a hardcoded list that
silently drifts out of sync with reality — and the two small guarantees
(discover from source of truth, constrain the model's choice to that source
of truth) that eliminate it. This is that mechanism, small enough to read
end to end in one sitting, running against a hub that genuinely changes out
from under the router while it's live.
