import { ToolDiscovery } from '../discovery'
import type { HubClient, HubTool } from '../types'

class FakeHubClient implements HubClient {
  calls = 0
  constructor(private responses: HubTool[][]) {}

  async listTools(): Promise<HubTool[]> {
    const index = Math.min(this.calls, this.responses.length - 1)
    this.calls += 1
    return this.responses[index]
  }
}

describe('ToolDiscovery', () => {
  const toolsA: HubTool[] = [{ name: 'a', description: 'A' }]
  const toolsB: HubTool[] = [{ name: 'b', description: 'B' }]

  it('getCached() is null before discover() has ever run', () => {
    const discovery = new ToolDiscovery(new FakeHubClient([toolsA]), 1000)
    expect(discovery.getCached()).toBeNull()
  })

  it('fetches from the hub on the first discover()', async () => {
    const hub = new FakeHubClient([toolsA])
    const discovery = new ToolDiscovery(hub, 1000)
    const tools = await discovery.discover()
    expect(tools).toEqual(toolsA)
    expect(hub.calls).toBe(1)
    expect(discovery.getCached()).toEqual(toolsA)
  })

  it('memoizes within the TTL window — the hub is called exactly once', async () => {
    const hub = new FakeHubClient([toolsA, toolsB])
    let clock = 0
    const discovery = new ToolDiscovery(hub, 1000, () => clock)

    await discovery.discover()
    clock += 500 // still inside the 1000ms TTL
    const tools = await discovery.discover()

    expect(tools).toEqual(toolsA)
    expect(hub.calls).toBe(1)
  })

  it('refetches once the TTL window has expired', async () => {
    const hub = new FakeHubClient([toolsA, toolsB])
    let clock = 0
    const discovery = new ToolDiscovery(hub, 1000, () => clock)

    await discovery.discover()
    clock += 1500 // past the 1000ms TTL
    const tools = await discovery.discover()

    expect(tools).toEqual(toolsB)
    expect(hub.calls).toBe(2)
  })
})
