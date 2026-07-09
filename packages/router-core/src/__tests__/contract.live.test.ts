import { AnthropicChatClient } from '../client/real'

// Guarded contract test: only runs against the real Anthropic API when a key
// is present in the environment. Zero live calls (and no test failures) when
// it's absent, so `npm test` stays safe to run without credentials.
const describeIfLive = process.env.ANTHROPIC_API_KEY ? describe : describe.skip

describeIfLive('live contract: AnthropicChatClient', () => {
  it('forces the model to pick one of exactly two offered tool names', async () => {
    const client = new AnthropicChatClient()
    const toolNames = ['get_weather', 'search_docs']

    const result = await client.routeQuery(
      "What's the weather like in Austin, TX today?",
      toolNames,
    )

    expect(toolNames).toContain(result.toolName)
  }, 30_000)
})
