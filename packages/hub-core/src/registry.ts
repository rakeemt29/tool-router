import type { HubTool } from './tools'

// Adding a tool with a name that already exists replaces the existing entry
// (upsert) rather than throwing or silently duplicating it.
export class ToolRegistry {
  private tools = new Map<string, HubTool>()

  constructor(initialTools: HubTool[] = []) {
    for (const tool of initialTools) {
      this.tools.set(tool.name, tool)
    }
  }

  list(): HubTool[] {
    return [...this.tools.values()]
  }

  add(tool: HubTool): void {
    this.tools.set(tool.name, tool)
  }

  // Removing a tool that doesn't exist is a no-op that reports false,
  // it never throws — callers (like the admin route) decide what that means.
  remove(name: string): boolean {
    return this.tools.delete(name)
  }
}
