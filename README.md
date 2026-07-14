# 🧭 Tool Router

Picture a routing layer sitting in front of a federated MCP setup, several
MCP servers aggregated behind something like AgentGateway. The layer itself
is thin, stateless, and handles requests from a lot of different clients.
Its only job is deciding which downstream tool a given request should hit.

Two things rule out the easy answers here. It's stateless and multi-tenant,
so keeping an MCP session open per client just to catch `tools/list_changed`
events isn't practical. And it doesn't control the hub, so baking a schema
into its own codebase means someone has to regenerate and redeploy it every
time the hub's tool list moves, on somebody else's schedule.

This repo is a runnable demo of the pattern that gets around both problems:
discover the hub's tools at runtime, hold onto that list for a short TTL
instead of hitting the hub on every request, and force the model's
tool-choice into an enum built only from that cache. There's no free-text
field for it to hallucinate a name into, and no schema file to keep updated
by hand.

> **Scope:** this repo isolates the pattern. It's not a stand-in for a real
> federated gateway or the proxy that would sit in front of one, and
> `hub-core` below is a plain HTTP service, not an MCP server. MCP already
> handles discovery and invocation between a client and a single server
> well. What it doesn't hand you for free is a cheap way for a stateless
> layer serving many clients to stay current across a whole federation
> without polling constantly or keeping per-instance sessions alive. That's
> the gap this project fills, sitting on top of MCP rather than standing in
> for it.

## ⚡ Quick Demo (2 Minutes)

```bash
npm install
npm run demo
```

No API key required. The demo runs against a deterministic mock chat client
by default. Set `ANTHROPIC_API_KEY` in your environment first to run the same
demo against the real Anthropic API with genuine forced tool-choice calls.

## 🎯 What This Proves

A proxy like the one above has two easy ways to get this wrong. Poll the hub
before every single dispatch and every routing decision pays a network
round-trip for a tool list that barely changes. Fetch once at startup and
never again and the exact problem this project exists to fix just moved one
layer down: a tool gets renamed, removed, or added on the hub's own
schedule, and the router never finds out.

The fix: discover the tool list from the hub, cache it for a short TTL, and
constrain the LLM call so it can only select a name that's *currently* on
the list. The enum is rebuilt from live state on every call. This demo
reproduces that mechanism end to end: a hub whose tools change while the
router is running, and a router that adapts automatically, with no code
change and no redeploy.

## 🧱 Architecture

```
apps/cli  (npm run demo)
  │  imports
  ▼
packages/router-core        packages/hub-core
  ToolDiscovery (TTL cache)    ToolRegistry (add/list/remove)
  selectTool() + 2 guards      createHubServer() (Fastify)
  ChatClient (real | mock)
  │                             ▲
  └──────── HTTP: GET /tools ───┘
            HTTP: POST/DELETE /admin/tools
```

`apps/hub` is a thin standalone entrypoint around `hub-core`. Run it on its
own to `curl` the hub directly. The CLI demo starts the same `hub-core`
factory in-process on an ephemeral port and talks to it purely over
`fetch()`, the same code path as if it were a separate deployed service.
`router-core` never imports `hub-core`'s types. It only knows a generic
`GET /tools` HTTP contract, mirroring a routing proxy that talks to a hub it
doesn't own and can't see inside of.

## 🛡️ How the Guards Work

`selectTool()` has two safety checks:

1. **`DiscoveryNotRunError`**: thrown if a tool is requested before
   `discover()` has ever run. There's no enum to constrain the model with
   yet, so this fails loudly instead of routing against nothing.
2. **`UnknownToolSelectedError`**: thrown if the chosen tool name isn't in
   the *current* cached list. The forced `tool_choice` enum should already
   make this impossible, but this is defense in depth for the case where
   that constraint is bypassed or a client misbehaves. The demo triggers it
   deliberately with a `FaultInjectingChatClient` that forces a tool name the
   hub just removed.

## 🧪 Running the Tests

```bash
npm test
```

All unit tests run against a deterministic mock client, zero live API calls,
no key required. One additional contract test
(`contract.live.test.ts`) is gated on `ANTHROPIC_API_KEY`: it's skipped
entirely when the key is absent, and only makes a real forced tool-choice
call against the live API when it's present.

## 🛠️ Development Scripts

```bash
npm run build   # turbo run build, compiles every package/app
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
"router" with an arrow to a box labeled "tools." The interesting part only
shows up once that router is a thin, stateless layer in front of a hub it
doesn't control, serving traffic for a bunch of different clients at once.
It can't afford to check in with the hub before every request, it can't
keep a session open per client just to hear about changes, and it can't own
a schema for a tool list someone else deploys on their own timeline. This
project is the small mechanism that gets around all three: discover from
the source of truth, cache briefly, constrain the model's choice to that
cache. It's small enough to read end to end in one sitting, running against
a hub that genuinely changes out from under the router while it's live.
