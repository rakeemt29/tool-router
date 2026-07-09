import { createHubServer } from '@repo/hub-core'
import {
  AnthropicChatClient,
  DiscoveryNotRunError,
  FaultInjectingChatClient,
  FetchHubClient,
  MockChatClient,
  ToolDiscovery,
  UnknownToolSelectedError,
  selectTool,
  type ChatClient,
} from '@repo/router-core'
import { beat, printDiff, printToolList } from './formatting'

const TTL_MS = 5000
const QUERY = 'Can you check the weather forecast for Austin, TX?'

export type DemoOptions = {
  forceMockClient?: boolean
}

export async function runDemo(options: DemoOptions = {}): Promise<void> {
  // Beat 1 — Guard 1: selectTool() before discover() has ever run. The hub
  // isn't even up yet; this is meant to fail before any of that matters.
  beat(1, 'Guard check: selecting a tool before discovery has ever run')
  const preflightDiscovery = new ToolDiscovery(new FetchHubClient('http://unused.invalid'), TTL_MS)
  try {
    await selectTool(preflightDiscovery, new MockChatClient([]), QUERY)
  } catch (error) {
    if (!(error instanceof DiscoveryNotRunError)) throw error
    console.log(`  Caught DiscoveryNotRunError: ${error.message}`)
  }

  // Beat 2 — start the hub in-process on an ephemeral port. The demo still
  // talks to it purely over fetch(), the same code path as a remote service.
  beat(2, 'Starting the tool hub')
  const hubServer = createHubServer()
  await hubServer.listen({ port: 0, host: '127.0.0.1' })
  const address = hubServer.server.address()
  if (address === null || typeof address === 'string') {
    throw new Error('Expected the hub server to bind to a network address.')
  }
  const hubUrl = `http://127.0.0.1:${address.port}`
  console.log(`  Hub listening at ${hubUrl}`)

  let clockOffsetMs = 0
  const now = () => Date.now() + clockOffsetMs
  const discovery = new ToolDiscovery(new FetchHubClient(hubUrl), TTL_MS, now)

  const useRealClient = Boolean(process.env.ANTHROPIC_API_KEY) && !options.forceMockClient
  console.log(
    `  Routing mode: ${useRealClient ? 'real Anthropic API (forced tool_choice)' : 'mock client (set ANTHROPIC_API_KEY to use the real API)'}`,
  )
  const chatClient: ChatClient = useRealClient
    ? new AnthropicChatClient()
    : new MockChatClient([{ test: (q) => /weather/i.test(q), toolName: 'get_weather' }])

  // Beat 3 — discover.
  beat(3, 'Discovering tools from the hub')
  const initialTools = await discovery.discover()
  printToolList(initialTools)

  // Beat 4 — route the query.
  beat(4, `Routing query: "${QUERY}"`)
  const firstSelection = await selectTool(discovery, chatClient, QUERY)
  console.log(`  Routed to: ${firstSelection.toolName}`)

  // Beat 5 — the hub changes at runtime, over real HTTP calls.
  beat(5, "Hub changes at runtime (adds 'lookup_order', removes 'send_email')")
  await fetch(`${hubUrl}/admin/tools`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      name: 'lookup_order',
      description: 'Look up the status of a customer order.',
    }),
  })
  await fetch(`${hubUrl}/admin/tools/send_email`, { method: 'DELETE' })

  // Beat 6 — force the TTL window to expire and re-discover.
  beat(6, 'TTL window expires, re-discovering')
  clockOffsetMs += TTL_MS + 1000
  const updatedTools = await discovery.discover()
  printDiff(
    initialTools.map((t) => t.name),
    updatedTools.map((t) => t.name),
  )

  // Beat 7 — re-route the same query, same call site, no code change.
  beat(7, `Re-routing the same query: "${QUERY}"`)
  const secondSelection = await selectTool(discovery, chatClient, QUERY)
  console.log(
    `  Routed to: ${secondSelection.toolName} (enum rebuilt from live hub state, not a hardcoded list)`,
  )

  // Beat 8 — Guard 2: simulate a bypassed constraint by forcing the model to
  // "select" a tool that was just removed from the hub.
  beat(8, 'Guard check: model selects a tool that no longer exists')
  try {
    await selectTool(discovery, new FaultInjectingChatClient('send_email'), QUERY)
  } catch (error) {
    if (!(error instanceof UnknownToolSelectedError)) throw error
    console.log(`  Caught UnknownToolSelectedError: ${error.message}`)
  }

  // Beat 9 — shut down.
  beat(9, 'Shutting down the hub')
  await hubServer.close()
}

if (require.main === module) {
  runDemo().catch((error) => {
    console.error(error)
    process.exit(1)
  })
}
