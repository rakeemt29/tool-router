import type { ChatClient, ToolSelection } from '../types'

export type MockRule = {
  test: (query: string) => boolean
  toolName: string
  input?: unknown
}

// A deterministic stand-in for a real LLM call: matches the first rule whose
// predicate passes AND whose target tool is among the names currently on
// offer. No fuzzy matching, no randomness — the point is a repeatable demo
// and test suite, not routing quality.
export class MockChatClient implements ChatClient {
  constructor(private rules: MockRule[]) {}

  async routeQuery(query: string, toolNames: string[]): Promise<ToolSelection> {
    const rule = this.rules.find((r) => r.test(query) && toolNames.includes(r.toolName))
    if (!rule) {
      throw new Error(
        `MockChatClient: no rule matched query "${query}" against tools [${toolNames.join(', ')}]`,
      )
    }
    return { toolName: rule.toolName, input: rule.input }
  }
}
