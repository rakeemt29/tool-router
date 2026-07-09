import { createHubServer } from '@repo/hub-core'

const port = Number(process.env.PORT ?? 4001)
const app = createHubServer()

app
  .listen({ port, host: '0.0.0.0' })
  .then(() => {
    console.log(`Tool hub listening on http://localhost:${port}`)
    console.log(`  GET    /tools`)
    console.log(`  POST   /admin/tools`)
    console.log(`  DELETE /admin/tools/:name`)
  })
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
