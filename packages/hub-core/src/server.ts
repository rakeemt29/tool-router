import Fastify, { type FastifyInstance } from 'fastify'
import { ToolRegistry } from './registry'
import { defaultTools, type HubTool } from './tools'

export function createHubServer(initialTools: HubTool[] = defaultTools): FastifyInstance {
  const registry = new ToolRegistry(initialTools)
  const app = Fastify({ logger: false })

  app.get('/tools', async () => {
    return { tools: registry.list() }
  })

  app.post<{ Body: HubTool }>('/admin/tools', async (request, reply) => {
    const { name, description } = request.body
    if (!name || !description) {
      return reply.code(400).send({ error: 'name and description are required' })
    }
    registry.add({ name, description })
    return reply.code(201).send({ tool: { name, description } })
  })

  app.delete<{ Params: { name: string } }>('/admin/tools/:name', async (request, reply) => {
    const removed = registry.remove(request.params.name)
    if (!removed) {
      return reply.code(404).send({ removed: false })
    }
    return reply.send({ removed: true })
  })

  return app
}
