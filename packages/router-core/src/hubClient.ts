import type { HubClient, HubTool } from './types'

// Speaks a generic JSON-over-HTTP contract (`GET <baseUrl>/tools`). Deliberately
// has no dependency on @repo/hub-core's types — the router only needs to know
// the wire shape, not that the hub happens to be a Fastify app.
export class FetchHubClient implements HubClient {
  constructor(private baseUrl: string) {}

  async listTools(): Promise<HubTool[]> {
    const response = await fetch(`${this.baseUrl}/tools`)
    if (!response.ok) {
      throw new Error(`Failed to list tools from hub: ${response.status} ${response.statusText}`)
    }
    const body = (await response.json()) as { tools: HubTool[] }
    return body.tools
  }
}
