import { runDemo } from '../demo'

describe('runDemo', () => {
  it('runs the full narrative end-to-end using the mock client', async () => {
    const logs: string[] = []
    const logSpy = jest.spyOn(console, 'log').mockImplementation((...args: unknown[]) => {
      logs.push(args.map(String).join(' '))
    })

    await runDemo({ forceMockClient: true })

    logSpy.mockRestore()
    const output = logs.join('\n')

    expect(output).toContain('Caught DiscoveryNotRunError')
    expect(output).toMatch(/get_weather/)
    expect(output).toContain('- send_email')
    expect(output).toContain('+ lookup_order')
    expect(output).toContain('Caught UnknownToolSelectedError')
  }, 15_000)
})
