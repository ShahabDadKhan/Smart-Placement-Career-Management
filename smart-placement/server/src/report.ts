import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import { connectDatabase } from './db.js'
import { loadJobs, loadStudentInputs } from './matching/load.js'
import { evaluateMatch } from './matching/score.js'

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) })

const database = await connectDatabase()
const students = await database.pool.query<{ id: number; full_name: string }>(
  `SELECT id, full_name FROM users WHERE role = 'student' ORDER BY full_name`,
)
const inputs = await loadStudentInputs(database.pool)
const jobs = await loadJobs(database.pool)
const rows = []
for (const student of students.rows) {
  const input = inputs.get(student.id)
  if (!input) continue
  for (const job of jobs) {
    const match = evaluateMatch(input, job.input, '2026-12-09')
    rows.push({
      student: student.full_name,
      job: job.title,
      company: job.company_name,
      eligible: match.eligible,
      score: match.score,
      failedRules: match.failedRules,
      gaps: match.skillGaps.map((gap) => gap.skill),
      factors: match.factors.map((factor) => ({ key: factor.key, earned: factor.earned })),
    })
  }
}
const version = await database.pool.query<{ version: string }>('SELECT version()')
const output = { database: version.rows[0]?.version, generatedOn: '2026-12-09', rows }
const dir = fileURLToPath(new URL('../test-results', import.meta.url))
fs.mkdirSync(dir, { recursive: true })
fs.writeFileSync(path.join(dir, 'seed-matches.json'), JSON.stringify(output, null, 2))
console.log(`Wrote ${rows.length} match rows`)
database.pool.on('error', () => undefined)
await database.pool.end()
if (database.stop) await database.stop()
