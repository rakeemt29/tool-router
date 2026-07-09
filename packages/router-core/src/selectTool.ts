import type { ToolDiscovery } from './discovery'
import type { ChatClient, ToolSelection } from './types'

export class DiscoveryNotRunError extends Error {
  constructor() {
    super(
      'selectTool() was called before discover() has ever run — no tool enum is available yet.',
    )
    this.name = 'DiscoveryNotRunError'
  }
}

export class UnknownToolSelectedError extends Error {
  constructor(toolName: string, knownNames: string[]) {
    super(
      `Model selected "${toolName}", which is not in the current hub tool list: [${knownNames.join(', ')}]`,
    )
    this.name = 'UnknownToolSelectedError'
  }
}

// Guard 1 enforces discover-before-select ordering. Guard 2 is defense in
// depth: the forced tool_choice enum passed to the client should already
// make an out-of-list name impossible, but this catches it anyway if that
// constraint is ever bypassed or the client is misbehaving.
export async function selectTool(
  discovery: ToolDiscovery,
  client: ChatClient,
  query: string,
): Promise<ToolSelection> {
  const cached = discovery.getCached()
  if (!cached) {
    throw new DiscoveryNotRunError()
  }

  const toolNames = cached.map((tool) => tool.name)
  const selection = await client.routeQuery(query, toolNames)

  if (!toolNames.includes(selection.toolName)) {
    throw new UnknownToolSelectedError(selection.toolName, toolNames)
  }

  return selection
}
