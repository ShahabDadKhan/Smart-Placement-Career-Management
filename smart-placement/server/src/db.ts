import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'
import EmbeddedPostgres from 'embedded-postgres'

const { Pool, types } = pg

types.setTypeParser(1082, (value) => value)

const schemaSql = fs.readFileSync(fileURLToPath(new URL('./sql/schema.sql', import.meta.url)), 'utf8')

export type DatabaseHandle = {
  pool: pg.Pool
  stop: (() => Promise<void>) | null
}

export async function migrate(pool: pg.Pool) {
  await pool.query(schemaSql)
}

export async function connectDatabase(): Promise<DatabaseHandle> {
  if (process.env.DATABASE_URL) {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL })
    return { pool, stop: null }
  }
  const started = await startEmbeddedPostgres({
    dataDir: fileURLToPath(new URL('../data/pg', import.meta.url)),
    port: Number(process.env.PG_PORT ?? 5433),
    persistent: true,
  })
  return {
    pool: new Pool({ connectionString: started.url }),
    stop: async () => {
      await started.pg.stop()
    },
  }
}

export async function startEmbeddedPostgres(options: { dataDir: string; port: number; persistent: boolean }) {
  fs.mkdirSync(options.dataDir, { recursive: true })
  const embedded = new EmbeddedPostgres({
    databaseDir: options.dataDir,
    user: 'postgres',
    password: 'postgres',
    port: options.port,
    persistent: options.persistent,
  })
  if (!fs.existsSync(path.join(options.dataDir, 'PG_VERSION'))) {
    await embedded.initialise()
  }
  try {
    await embedded.start()
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (!/already|lock file|EADDRINUSE/i.test(message) && message !== 'undefined') throw error
  }
  try {
    await embedded.createDatabase('placement')
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (!/already exists/i.test(message)) throw error
  }
  return {
    pg: embedded,
    url: `postgresql://postgres:postgres@127.0.0.1:${options.port}/placement`,
  }
}
