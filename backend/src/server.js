import { app } from './app.js'
import { prisma } from './config/database.js'
import { env } from './config/env.js'

const server = app.listen(env.port, env.host, () => {
  console.log(`STOXA API listening at http://${env.host}:${env.port}`)
})

function stopServer() {
  server.close(async (serverError) => {
    try {
      await prisma.$disconnect()
      if (serverError) throw serverError
    } catch (error) {
      console.error(error)
      process.exitCode = 1
    }
  })
}

process.once('SIGINT', stopServer)
process.once('SIGTERM', stopServer)
