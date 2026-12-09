import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { buildApp } from '../src/app.js'
import { migrate, startEmbeddedPostgres } from '../src/db.js'
import { evaluateMatch } from '../src/matching/score.js'

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'spcms-pg-'))
const uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'spcms-uploads-'))
let stop: (() => Promise<void>) | null = null
let app: ReturnType<typeof buildApp> | undefined

beforeAll(async () => {
  const started = await startEmbeddedPostgres({ dataDir, port: 55432, persistent: true })
  stop = async () => {
    await started.pg.stop()
  }
  const { Pool } = await import('pg')
  const pool = new Pool({ connectionString: started.url })
  await migrate(pool)
  app = buildApp(pool, uploadDir)
  Object.assign(app, { pool })
}, 180000)

afterAll(async () => {
  const pool = (app as unknown as { pool?: { end: () => Promise<void> } } | undefined)?.pool
  if (pool) await pool.end()
  if (stop) await stop()
})

describe('placement API', () => {
  it('registers, enforces roles, scores a job, and records a placement', async () => {
    if (!app) throw new Error('App was not started')
    const health = await request(app).get('/api/health')
    expect(health.status).toBe(200)
    expect(health.body.database).toContain('PostgreSQL')

    const student = await request(app).post('/api/auth/register').send({
      email: 'student.api@spcms.test',
      password: 'Student@123',
      fullName: 'API Student',
      role: 'student',
    })
    expect(student.status).toBe(201)
    const studentToken = student.body.token as string

    const badLogin = await request(app).post('/api/auth/login').send({ email: 'student.api@spcms.test', password: 'wrong-pass' })
    expect(badLogin.status).toBe(401)

    const analyticsDenied = await request(app).get('/api/analytics').set('Authorization', `Bearer ${studentToken}`)
    expect(analyticsDenied.status).toBe(403)

    const bcrypt = await import('bcryptjs')
    const pool = (app as unknown as { pool: { query: (sql: string, params?: unknown[]) => Promise<{ rows: { id: number }[] }> } }).pool
    const hash = await bcrypt.hash('Officer@123', 10)
    await pool.query(
      `INSERT INTO users (email, password_hash, role, full_name) VALUES ('officer.api@spcms.test', $1, 'officer', 'API Officer')`,
      [hash],
    )
    const officer = await request(app).post('/api/auth/login').send({ email: 'officer.api@spcms.test', password: 'Officer@123' })
    expect(officer.status).toBe(200)
    const officerToken = officer.body.token as string

    const recruiter = await request(app).post('/api/auth/register').send({
      email: 'recruiter.api@spcms.test',
      password: 'Recruiter@123',
      fullName: 'API Recruiter',
      role: 'recruiter',
      companyName: 'API Labs',
    })
    expect(recruiter.status).toBe(201)
    const recruiterToken = recruiter.body.token as string
    const companies = await request(app).get('/api/companies').set('Authorization', `Bearer ${recruiterToken}`)
    const companyId = companies.body.companies[0].id as number

    const other = await request(app).post('/api/companies').set('Authorization', `Bearer ${officerToken}`).send({ name: 'Other Co' })
    expect(other.status).toBe(201)
    const blocked = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ companyId: other.body.company.id, title: 'Secret role', requiredSkills: [], preferredSkills: [] })
    expect(blocked.status).toBe(403)

    const skill = await request(app).post('/api/skills').set('Authorization', `Bearer ${officerToken}`).send({ name: 'React' })
    expect(skill.status).toBe(201)
    const reactId = skill.body.skill.id as number

    const created = await request(app).post('/api/jobs').set('Authorization', `Bearer ${recruiterToken}`).send({
      companyId,
      title: 'Frontend Engineer',
      description: 'React interface work',
      location: 'Delhi',
      minCgpa: 7,
      requiredProgramme: 'MCA',
      batchYear: 2026,
      deadline: '2026-12-31',
      requiredSkills: [{ skillId: reactId, minProficiency: 3 }],
      preferredSkills: [],
    })
    expect(created.status).toBe(201)
    const jobId = created.body.id as number

    await request(app).put('/api/me/profile').set('Authorization', `Bearer ${studentToken}`).send({
      programme: 'MCA',
      cgpa: 6.5,
      graduationYear: 2026,
    })
    const tooLow = await request(app).post('/api/applications').set('Authorization', `Bearer ${studentToken}`).send({ jobId })
    expect(tooLow.status).toBe(403)

    await request(app).put('/api/me/profile').set('Authorization', `Bearer ${studentToken}`).send({
      programme: 'MCA',
      cgpa: 8,
      graduationYear: 2026,
      summary: 'Frontend student',
    })
    await request(app).put('/api/me/skills').set('Authorization', `Bearer ${studentToken}`).send({
      skills: [{ skillId: reactId, proficiency: 5 }],
    })
    await request(app).post('/api/me/projects').set('Authorization', `Bearer ${studentToken}`).send({
      title: 'UI kit',
      description: 'Component library',
      skillIds: [reactId],
    })
    await request(app).post('/api/me/certifications').set('Authorization', `Bearer ${studentToken}`).send({
      name: 'React certificate',
      issuer: 'Example',
      skillId: reactId,
    })

    const detail = await request(app).get(`/api/jobs/${jobId}`).set('Authorization', `Bearer ${studentToken}`)
    expect(detail.status).toBe(200)
    const expected = evaluateMatch(
      {
        programme: 'MCA',
        cgpa: 8,
        graduationYear: 2026,
        skills: [{ name: 'React', proficiency: 5 }],
        projectSkillNames: ['React'],
        certificationSkillNames: ['React'],
      },
      {
        requiredProgramme: 'MCA',
        minCgpa: 7,
        batchYear: 2026,
        isOpen: true,
        deadline: '2026-12-31',
        skills: [{ name: 'React', kind: 'required', minProficiency: 3 }],
      },
    )
    expect(detail.body.match.score).toBe(expected.score)
    expect(detail.body.match.eligible).toBe(true)
    expect(detail.body.match.factors).toHaveLength(5)

    const applied = await request(app).post('/api/applications').set('Authorization', `Bearer ${studentToken}`).send({ jobId })
    expect(applied.status).toBe(201)
    const duplicate = await request(app).post('/api/applications').set('Authorization', `Bearer ${studentToken}`).send({ jobId })
    expect(duplicate.status).toBe(409)

    const outsider = await request(app).post('/api/auth/register').send({
      email: 'other.recruiter@spcms.test',
      password: 'Recruiter@123',
      fullName: 'Other Recruiter',
      role: 'recruiter',
      companyName: 'Outside Labs',
    })
    const applicationId = applied.body.id as number
    const forbidden = await request(app)
      .patch(`/api/applications/${applicationId}`)
      .set('Authorization', `Bearer ${outsider.body.token}`)
      .send({ status: 'shortlisted' })
    expect(forbidden.status).toBe(403)

    const shortlist = await request(app)
      .patch(`/api/applications/${applicationId}`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'shortlisted', remark: 'Portfolio accepted' })
    expect(shortlist.status).toBe(200)

    const interview = await request(app)
      .post(`/api/applications/${applicationId}/interview`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ scheduledAt: '2026-12-18T10:30:00+05:30', mode: 'online', locationOrLink: 'https://meet.example/api', notes: 'Panel' })
    expect(interview.status).toBe(200)

    const selected = await request(app)
      .patch(`/api/applications/${applicationId}`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'selected', packageLpa: 7.5, joiningStatus: 'offered' })
    expect(selected.status).toBe(200)

    const analytics = await request(app).get('/api/analytics').set('Authorization', `Bearer ${officerToken}`)
    expect(analytics.status).toBe(200)
    expect(analytics.body.placements).toBe(1)
    expect(analytics.body.placementRate).toBeGreaterThan(0)
    expect(analytics.body.skillsDemand[0].skill).toBe('React')

    fs.mkdirSync(path.resolve('test-results'), { recursive: true })
    fs.writeFileSync(
      path.resolve('test-results/api-summary.json'),
      JSON.stringify(
        {
          database: health.body.database,
          matchScore: detail.body.match.score,
          factors: detail.body.match.factors,
          placements: analytics.body.placements,
          placementRate: analytics.body.placementRate,
          eligibleStudents: analytics.body.eligibleStudents,
        },
        null,
        2,
      ),
    )
  })
})
