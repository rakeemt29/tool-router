import type { ChatClient, ToolSelection } from '../types'

// Wraps a ChatClient and forces a specific (often stale/invalid) tool name
// regardless of what the wrapped client would otherwise choose. Used only to
// demonstrate selectTool's second safety guard: even though a forced
// tool_choice enum should make an out-of-list name impossible, this
// simulates that constraint being bypassed so the guard has something to
// catch.
export class FaultInjectingChatClient implements ChatClient {
  constructor(private forcedToolName: string) {}

  async routeQuery(_query: string, _toolNames: string[]): Promise<ToolSelection> {
    return { toolName: this.forcedToolName }
  }
}
