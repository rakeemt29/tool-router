import { MockChatClient } from '../client/mock'

describe('MockChatClient', () => {
  it('matches the first rule whose predicate passes and whose tool is offered', async () => {
    const client = new MockChatClient([
      { test: (q) => q.includes('weather'), toolName: 'get_weather' },
      { test: () => true, toolName: 'search_docs' },
    ])

    const result = await client.routeQuery('what is the weather?', [
      'get_weather',
      'search_docs',
    ])

    expect(result.toolName).toBe('get_weather')
  })

  it('skips a matching rule whose tool is not currently offered', async () => {
    const client = new MockChatClient([
      { test: (q) => q.includes('weather'), toolName: 'get_weather' },
      { test: () => true, toolName: 'search_docs' },
    ])

    const result = await client.routeQuery('what is the weather?', ['search_docs'])

    expect(result.toolName).toBe('search_docs')
  })

  it('throws when no rule matches the currently-offered tools', async () => {
    const client = new MockChatClient([{ test: (q) => q.includes('weather'), toolName: 'get_weather' }])

    await expect(client.routeQuery('translate this', ['search_docs'])).rejects.toThrow()
  })
})
