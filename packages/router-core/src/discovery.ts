import type { HubClient, HubTool } from './types'

// A class rather than a module-level singleton so tests (and multiple
// routers) get isolated caches. The injectable clock lets callers advance
// past the TTL window instantly instead of sleeping in real time.
export class ToolDiscovery {
  private cache: { tools: HubTool[]; fetchedAt: number } | null = null

  constructor(
    private hub: HubClient,
    private ttlMs: number,
    private now: () => number = Date.now,
  ) {}

  async discover(): Promise<HubTool[]> {
    const t = this.now()
    if (this.cache && t - this.cache.fetchedAt < this.ttlMs) {
      return this.cache.tools
    }
    const tools = await this.hub.listTools()
    this.cache = { tools, fetchedAt: t }
    return tools
  }

  // null until discover() has run at least once — selectTool()'s first
  // safety guard depends on being able to tell "never discovered" apart
  // from "discovered zero tools".
  getCached(): HubTool[] | null {
    return this.cache?.tools ?? null
  }
}
