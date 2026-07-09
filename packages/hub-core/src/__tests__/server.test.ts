import { createHubServer } from '../server'

describe('hub server', () => {
  it('GET /tools returns the seeded tool set', async () => {
    const app = createHubServer([{ name: 'a', description: 'Tool A' }])
    const response = await app.inject({ method: 'GET', url: '/tools' })
    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({ tools: [{ name: 'a', description: 'Tool A' }] })
  })

  it('POST /admin/tools adds a tool visible in a subsequent GET /tools', async () => {
    const app = createHubServer([])
    const post = await app.inject({
      method: 'POST',
      url: '/admin/tools',
      payload: { name: 'lookup_order', description: 'Look up an order.' },
    })
    expect(post.statusCode).toBe(201)

    const get = await app.inject({ method: 'GET', url: '/tools' })
    expect(get.json()).toEqual({
      tools: [{ name: 'lookup_order', description: 'Look up an order.' }],
    })
  })

  it('POST /admin/tools rejects a body missing description', async () => {
    const app = createHubServer([])
    const response = await app.inject({
      method: 'POST',
      url: '/admin/tools',
      payload: { name: 'incomplete' },
    })
    expect(response.statusCode).toBe(400)
  })

  it('DELETE /admin/tools/:name removes a tool', async () => {
    const app = createHubServer([{ name: 'a', description: 'Tool A' }])
    const del = await app.inject({ method: 'DELETE', url: '/admin/tools/a' })
    expect(del.statusCode).toBe(200)
    expect(del.json()).toEqual({ removed: true })

    const get = await app.inject({ method: 'GET', url: '/tools' })
    expect(get.json()).toEqual({ tools: [] })
  })

  it('DELETE /admin/tools/:name on a nonexistent tool returns 404', async () => {
    const app = createHubServer([])
    const response = await app.inject({ method: 'DELETE', url: '/admin/tools/nope' })
    expect(response.statusCode).toBe(404)
    expect(response.json()).toEqual({ removed: false })
  })
})
