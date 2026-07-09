import { ToolRegistry } from '../registry'

describe('ToolRegistry', () => {
  it('lists the tools it was constructed with', () => {
    const registry = new ToolRegistry([
      { name: 'a', description: 'Tool A' },
      { name: 'b', description: 'Tool B' },
    ])
    expect(registry.list().map((t) => t.name).sort()).toEqual(['a', 'b'])
  })

  it('starts empty when constructed with no tools', () => {
    expect(new ToolRegistry().list()).toEqual([])
  })

  it('adds a new tool', () => {
    const registry = new ToolRegistry()
    registry.add({ name: 'a', description: 'Tool A' })
    expect(registry.list()).toEqual([{ name: 'a', description: 'Tool A' }])
  })

  it('upserts on duplicate add instead of duplicating the entry', () => {
    const registry = new ToolRegistry([{ name: 'a', description: 'Original' }])
    registry.add({ name: 'a', description: 'Updated' })
    expect(registry.list()).toEqual([{ name: 'a', description: 'Updated' }])
  })

  it('removes an existing tool and reports true', () => {
    const registry = new ToolRegistry([{ name: 'a', description: 'Tool A' }])
    expect(registry.remove('a')).toBe(true)
    expect(registry.list()).toEqual([])
  })

  it('removing a nonexistent tool is a no-op that reports false', () => {
    const registry = new ToolRegistry()
    expect(registry.remove('does-not-exist')).toBe(false)
    expect(registry.list()).toEqual([])
  })
})
