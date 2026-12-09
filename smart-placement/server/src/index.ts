import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import { buildApp } from './app.js'
import { connectDatabase, migrate } from './db.js'

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) })

const uploadDir = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../uploads/resumes')
const database = await connectDatabase()
await migrate(database.pool)
const app = buildApp(database.pool, uploadDir)
const port = Number(process.env.PORT ?? 4000)
const server = app.listen(port, () => {
  console.log(`SPCMS API listening on http://127.0.0.1:${port}`)
})

async function shutdown() {
  server.close()
  await database.pool.end()
  if (database.stop) await database.stop()
  process.exit(0)
}

process.on('SIGINT', () => void shutdown())
process.on('SIGTERM', () => void shutdown())
