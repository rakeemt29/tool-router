import { ToolDiscovery } from '../discovery'
import {
  selectTool,
  DiscoveryNotRunError,
  UnknownToolSelectedError,
  EmptyQueryError,
} from '../selectTool'
import type { ChatClient, HubClient, HubTool, ToolSelection } from '../types'

class FakeHubClient implements HubClient {
  constructor(public tools: HubTool[]) {}

  async listTools(): Promise<HubTool[]> {
    return this.tools
  }
}

class SpyChatClient implements ChatClient {
  receivedToolNames: string[] = []

  constructor(private selection: ToolSelection) {}

  async routeQuery(_query: string, toolNames: string[]): Promise<ToolSelection> {
    this.receivedToolNames = toolNames
    return this.selection
  }
}

describe('selectTool', () => {
  it('throws DiscoveryNotRunError if discover() has never run', async () => {
    const discovery = new ToolDiscovery(new FakeHubClient([]), 1000)
    const client = new SpyChatClient({ toolName: 'a' })

    await expect(selectTool(discovery, client, 'hi')).rejects.toThrow(DiscoveryNotRunError)
  })

  it('routes to the client-selected tool when it is valid', async () => {
    const tools = [
      { name: 'a', description: 'A' },
      { name: 'b', description: 'B' },
    ]
    const discovery = new ToolDiscovery(new FakeHubClient(tools), 1000)
    await discovery.discover()
    const client = new SpyChatClient({ toolName: 'b' })

    const result = await selectTool(discovery, client, 'hi')

    expect(result.toolName).toBe('b')
  })

  it('passes only the currently-cached tool names as the enum to the client', async () => {
    const tools = [{ name: 'a', description: 'A' }]
    const discovery = new ToolDiscovery(new FakeHubClient(tools), 1000)
    await discovery.discover()
    const client = new SpyChatClient({ toolName: 'a' })

    await selectTool(discovery, client, 'hi')

    expect(client.receivedToolNames).toEqual(['a'])
  })

  it('throws UnknownToolSelectedError when the client picks a name outside the current list', async () => {
    const tools = [{ name: 'a', description: 'A' }]
    const discovery = new ToolDiscovery(new FakeHubClient(tools), 1000)
    await discovery.discover()
    const client = new SpyChatClient({ toolName: 'ghost' })

    await expect(selectTool(discovery, client, 'hi')).rejects.toThrow(UnknownToolSelectedError)
  })

  it('throws EmptyQueryError for a whitespace-only query', async () => {
    const tools = [{ name: 'a', description: 'A' }]
    const discovery = new ToolDiscovery(new FakeHubClient(tools), 1000)
    await discovery.discover()
    const client = new SpyChatClient({ toolName: 'a' })

    await expect(selectTool(discovery, client, '   ')).rejects.toThrow(EmptyQueryError)
  })

  it('uses the updated tool list after the hub changes, never a stale one', async () => {
    let clock = 0
    const hub = new FakeHubClient([{ name: 'a', description: 'A' }])
    const discovery = new ToolDiscovery(hub, 1000, () => clock)
    await discovery.discover()

    // Simulate the hub's tool set changing underneath the router, then let
    // the TTL expire so the next discover() call picks it up.
    hub.tools = [{ name: 'b', description: 'B' }]
    clock += 2000
    await discovery.discover()

    const client = new SpyChatClient({ toolName: 'b' })
    const result = await selectTool(discovery, client, 'hi')

    expect(client.receivedToolNames).toEqual(['b'])
    expect(result.toolName).toBe('b')
  })
})
