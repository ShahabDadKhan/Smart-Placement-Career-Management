import fs from 'node:fs'
import path from 'node:path'
import bcrypt from 'bcryptjs'
import cors from 'cors'
import express, { type NextFunction, type Request, type Response } from 'express'
import multer from 'multer'
import pg, { type Pool, type PoolClient } from 'pg'

pg.types.setTypeParser(1082, (value: string) => value)
import { z } from 'zod'
import { requireAuth, requireRole, signToken, type AuthUser, type Role } from './auth.js'
import { HttpError, STATUSES, asyncRoute, parseBody } from './http.js'
import { loadJobs, loadStudentInput, loadStudentInputs } from './matching/load.js'
import { WEIGHTS, evaluateMatch } from './matching/score.js'

const skillChoice = z.object({
  skillId: z.number().int().positive(),
  minProficiency: z.number().int().min(1).max(5).default(3),
})

const jobBody = z.object({
  companyId: z.number().int().positive(),
  driveId: z.number().int().positive().nullable().optional(),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(4000).optional().default(''),
  location: z.string().trim().max(160).optional().default(''),
  minCgpa: z.number().min(0).max(10).nullable().optional(),
  requiredProgramme: z.string().trim().max(80).nullable().optional(),
  batchYear: z.number().int().min(2000).max(2100).nullable().optional(),
  openings: z.number().int().min(1).max(500).optional().default(1),
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  isOpen: z.boolean().optional().default(true),
  requiredSkills: z.array(skillChoice).default([]),
  preferredSkills: z.array(skillChoice).default([]),
})

function publicUser(row: { id: number; email: string; role: Role; full_name: string }): AuthUser {
  return { id: row.id, email: row.email, role: row.role, fullName: row.full_name }
}

async function profileBundle(pool: Pool, userId: number) {
  const user = await pool.query<{ id: number; email: string; role: Role; full_name: string }>(
    `SELECT id, email, role, full_name FROM users WHERE id = $1`,
    [userId],
  )
  if (!user.rows[0] || user.rows[0].role !== 'student') return null
  const profile = await pool.query(
    `SELECT programme, department, graduation_year, cgpa, phone, summary, resume_headline,
            resume_file_name, preferred_roles, preferred_locations, career_preferences
     FROM student_profiles WHERE user_id = $1`,
    [userId],
  )
  const skills = await pool.query(
    `SELECT ss.skill_id, s.name, ss.proficiency
     FROM student_skills ss JOIN skills s ON s.id = ss.skill_id
     WHERE ss.user_id = $1 ORDER BY s.name`,
    [userId],
  )
  const projects = await pool.query(
    `SELECT p.id, p.title, p.description, COALESCE(json_agg(json_build_object('skillId', s.id, 'name', s.name))
       FILTER (WHERE s.id IS NOT NULL), '[]') AS skills
     FROM projects p
     LEFT JOIN project_skills ps ON ps.project_id = p.id
     LEFT JOIN skills s ON s.id = ps.skill_id
     WHERE p.user_id = $1
     GROUP BY p.id
     ORDER BY p.id`,
    [userId],
  )
  const certifications = await pool.query(
    `SELECT c.id, c.name, c.issuer, c.skill_id, s.name AS skill_name
     FROM certifications c
     LEFT JOIN skills s ON s.id = c.skill_id
     WHERE c.user_id = $1
     ORDER BY c.id`,
    [userId],
  )
  const row = profile.rows[0] as
    | {
        programme: string
        department: string
        graduation_year: number | null
        cgpa: string | null
        phone: string
        summary: string
        resume_headline: string
        resume_file_name: string | null
        preferred_roles: string
        preferred_locations: string
        career_preferences: string
      }
    | undefined
  return {
    user: publicUser(user.rows[0]),
    profile: row
      ? {
          programme: row.programme,
          department: row.department,
          graduationYear: row.graduation_year,
          cgpa: row.cgpa == null ? null : Number(row.cgpa),
          phone: row.phone,
          summary: row.summary,
          resumeHeadline: row.resume_headline,
          resumeFileName: row.resume_file_name,
          preferredRoles: row.preferred_roles,
          preferredLocations: row.preferred_locations,
          careerPreferences: row.career_preferences,
        }
      : null,
    skills: skills.rows.map((skill) => ({
      skillId: skill.skill_id as number,
      name: skill.name as string,
      proficiency: skill.proficiency as number,
    })),
    projects: projects.rows,
    certifications: certifications.rows.map((item) => ({
      id: item.id as number,
      name: item.name as string,
      issuer: item.issuer as string,
      skillId: item.skill_id as number | null,
      skillName: item.skill_name as string | null,
    })),
  }
}

async function replaceJobSkills(
  client: PoolClient,
  jobId: number,
  requiredSkills: { skillId: number; minProficiency?: number }[],
  preferredSkills: { skillId: number; minProficiency?: number }[],
) {
  const overlap = requiredSkills.some((skill) => preferredSkills.some((other) => other.skillId === skill.skillId))
  if (overlap) throw new HttpError(400, 'A skill cannot be both required and preferred')
  await client.query(`DELETE FROM job_skills WHERE job_id = $1`, [jobId])
  for (const skill of requiredSkills) {
    await client.query(
      `INSERT INTO job_skills (job_id, skill_id, kind, min_proficiency) VALUES ($1, $2, 'required', $3)`,
      [jobId, skill.skillId, skill.minProficiency ?? 3],
    )
  }
  for (const skill of preferredSkills) {
    await client.query(
      `INSERT INTO job_skills (job_id, skill_id, kind, min_proficiency) VALUES ($1, $2, 'preferred', $3)`,
      [jobId, skill.skillId, skill.minProficiency ?? 3],
    )
  }
}

export function buildApp(pool: Pool, uploadDir: string) {
  fs.mkdirSync(uploadDir, { recursive: true })
  const app = express()
  app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? ['http://localhost:5173', 'http://127.0.0.1:5173'] }))
  app.use(express.json({ limit: '1mb' }))
  app.use((req, _res, next) => {
    if (req.path.startsWith('/api')) console.log(`${req.method} ${req.path}`)
    next()
  })

  const upload = multer({
    storage: multer.diskStorage({
      destination: uploadDir,
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase()
        cb(null, `${Date.now()}-${Math.random().toString(16).slice(2)}${ext}`)
      },
    }),
    limits: { fileSize: 2 * 1024 * 1024 },
  })

  app.get('/api/health', asyncRoute(async (_req, res) => {
    const version = await pool.query<{ version: string }>('SELECT version()')
    res.json({ ok: true, service: 'spcms', database: version.rows[0]?.version ?? '' })
  }))

  app.get('/api/matching/model', (_req, res) => {
    res.json({
      weights: WEIGHTS,
      proficiencyScale: 5,
      rule: 'Eligibility is decided before the score. The score is the sum of five explainable factors and is capped by those weights.',
    })
  })

  app.post('/api/auth/register', asyncRoute(async (req, res) => {
    const body = parseBody(
      z
        .object({
          email: z.string().trim().email().max(160),
          password: z.string().min(8).max(72),
          fullName: z.string().trim().min(2).max(120),
          role: z.enum(['student', 'recruiter']),
          companyName: z.string().trim().min(2).max(160).optional(),
        })
        .refine((value) => value.role !== 'recruiter' || Boolean(value.companyName), {
          message: 'Company name is required for a recruiter account',
          path: ['companyName'],
        }),
      req.body,
    )
    const email = body.email.toLowerCase()
    const passwordHash = await bcrypt.hash(body.password, 10)
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const inserted = await client.query<{ id: number; email: string; role: Role; full_name: string }>(
        `INSERT INTO users (email, password_hash, role, full_name) VALUES ($1, $2, $3, $4)
         RETURNING id, email, role, full_name`,
        [email, passwordHash, body.role, body.fullName],
      )
      const user = publicUser(inserted.rows[0])
      if (body.role === 'student') {
        await client.query(`INSERT INTO student_profiles (user_id) VALUES ($1)`, [user.id])
      } else {
        await client.query(
          `INSERT INTO companies (name, recruiter_user_id) VALUES ($1, $2)`,
          [body.companyName, user.id],
        )
      }
      await client.query('COMMIT')
      res.status(201).json({ token: signToken(user), user })
    } catch (error) {
      await client.query('ROLLBACK')
      if (typeof error === 'object' && error && 'code' in error && error.code === '23505') {
        throw new HttpError(409, 'An account with this email already exists')
      }
      throw error
    } finally {
      client.release()
    }
  }))

  app.post('/api/auth/login', asyncRoute(async (req, res) => {
    const body = parseBody(
      z.object({
        email: z.string().trim().email(),
        password: z.string().min(1),
      }),
      req.body,
    )
    const found = await pool.query<{ id: number; email: string; role: Role; full_name: string; password_hash: string }>(
      `SELECT id, email, role, full_name, password_hash FROM users WHERE email = $1`,
      [body.email.toLowerCase()],
    )
    const row = found.rows[0]
    if (!row || !(await bcrypt.compare(body.password, row.password_hash))) {
      throw new HttpError(401, 'Email or password is incorrect')
    }
    const user = publicUser(row)
    res.json({ token: signToken(user), user })
  }))

  app.get('/api/auth/me', requireAuth, asyncRoute(async (req, res) => {
    res.json({ user: req.user })
  }))

  app.get('/api/skills', requireAuth, asyncRoute(async (_req, res) => {
    const skills = await pool.query(`SELECT id, name FROM skills ORDER BY name`)
    res.json({ skills: skills.rows })
  }))

  app.post('/api/skills', requireAuth, requireRole('officer'), asyncRoute(async (req, res) => {
    const body = parseBody(z.object({ name: z.string().trim().min(2).max(80) }), req.body)
    const existing = await pool.query(`SELECT id, name FROM skills WHERE lower(name) = lower($1)`, [body.name])
    if (existing.rows[0]) {
      res.json({ skill: existing.rows[0] })
      return
    }
    const inserted = await pool.query(`INSERT INTO skills (name) VALUES ($1) RETURNING id, name`, [body.name])
    res.status(201).json({ skill: inserted.rows[0] })
  }))

  app.get('/api/me/profile', requireAuth, requireRole('student'), asyncRoute(async (req, res) => {
    res.json(await profileBundle(pool, req.user!.id))
  }))

  app.put('/api/me/profile', requireAuth, requireRole('student'), asyncRoute(async (req, res) => {
    const body = parseBody(
      z.object({
        programme: z.string().trim().max(80).optional().default(''),
        department: z.string().trim().max(80).optional().default(''),
        graduationYear: z.number().int().min(2000).max(2100).nullable().optional(),
        cgpa: z.number().min(0).max(10).nullable().optional(),
        phone: z.string().trim().max(20).optional().default(''),
        summary: z.string().trim().max(2000).optional().default(''),
        resumeHeadline: z.string().trim().max(160).optional().default(''),
        preferredRoles: z.string().trim().max(300).optional().default(''),
        preferredLocations: z.string().trim().max(300).optional().default(''),
        careerPreferences: z.string().trim().max(2000).optional().default(''),
      }),
      req.body,
    )
    await pool.query(
      `UPDATE student_profiles
       SET programme = $2, department = $3, graduation_year = $4, cgpa = $5, phone = $6,
           summary = $7, resume_headline = $8, preferred_roles = $9, preferred_locations = $10,
           career_preferences = $11
       WHERE user_id = $1`,
      [
        req.user!.id,
        body.programme,
        body.department,
        body.graduationYear ?? null,
        body.cgpa ?? null,
        body.phone,
        body.summary,
        body.resumeHeadline,
        body.preferredRoles,
        body.preferredLocations,
        body.careerPreferences,
      ],
    )
    res.json(await profileBundle(pool, req.user!.id))
  }))

  app.put('/api/me/skills', requireAuth, requireRole('student'), asyncRoute(async (req, res) => {
    const body = parseBody(
      z.object({
        skills: z.array(z.object({ skillId: z.number().int().positive(), proficiency: z.number().int().min(1).max(5) })).max(40),
      }),
      req.body,
    )
    const unique = new Map(body.skills.map((skill) => [skill.skillId, skill.proficiency]))
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query(`DELETE FROM student_skills WHERE user_id = $1`, [req.user!.id])
      for (const [skillId, proficiency] of unique) {
        await client.query(
          `INSERT INTO student_skills (user_id, skill_id, proficiency) VALUES ($1, $2, $3)`,
          [req.user!.id, skillId, proficiency],
        )
      }
      await client.query('COMMIT')
    } catch (error) {
      await client.query('ROLLBACK')
      if (typeof error === 'object' && error && 'code' in error && error.code === '23503') {
        throw new HttpError(400, 'One of the selected skills is not in the catalogue')
      }
      throw error
    } finally {
      client.release()
    }
    res.json(await profileBundle(pool, req.user!.id))
  }))

  app.post('/api/me/projects', requireAuth, requireRole('student'), asyncRoute(async (req, res) => {
    const body = parseBody(
      z.object({
        title: z.string().trim().min(2).max(160),
        description: z.string().trim().max(2000).optional().default(''),
        skillIds: z.array(z.number().int().positive()).max(12).default([]),
      }),
      req.body,
    )
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const inserted = await client.query<{ id: number }>(
        `INSERT INTO projects (user_id, title, description) VALUES ($1, $2, $3) RETURNING id`,
        [req.user!.id, body.title, body.description],
      )
      for (const skillId of new Set(body.skillIds)) {
        await client.query(`INSERT INTO project_skills (project_id, skill_id) VALUES ($1, $2)`, [inserted.rows[0].id, skillId])
      }
      await client.query('COMMIT')
      res.status(201).json(await profileBundle(pool, req.user!.id))
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }))

  app.delete('/api/me/projects/:id', requireAuth, requireRole('student'), asyncRoute(async (req, res) => {
    const result = await pool.query(`DELETE FROM projects WHERE id = $1 AND user_id = $2`, [req.params.id, req.user!.id])
    if (result.rowCount === 0) throw new HttpError(404, 'Project not found')
    res.json(await profileBundle(pool, req.user!.id))
  }))

  app.post('/api/me/certifications', requireAuth, requireRole('student'), asyncRoute(async (req, res) => {
    const body = parseBody(
      z.object({
        name: z.string().trim().min(2).max(160),
        issuer: z.string().trim().max(160).optional().default(''),
        skillId: z.number().int().positive().nullable().optional(),
      }),
      req.body,
    )
    await pool.query(
      `INSERT INTO certifications (user_id, name, issuer, skill_id) VALUES ($1, $2, $3, $4)`,
      [req.user!.id, body.name, body.issuer, body.skillId ?? null],
    )
    res.status(201).json(await profileBundle(pool, req.user!.id))
  }))

  app.delete('/api/me/certifications/:id', requireAuth, requireRole('student'), asyncRoute(async (req, res) => {
    const result = await pool.query(`DELETE FROM certifications WHERE id = $1 AND user_id = $2`, [req.params.id, req.user!.id])
    if (result.rowCount === 0) throw new HttpError(404, 'Certification not found')
    res.json(await profileBundle(pool, req.user!.id))
  }))

  app.post('/api/me/resume', requireAuth, requireRole('student'), upload.single('file'), asyncRoute(async (req, res) => {
    const file = req.file
    if (!file) throw new HttpError(400, 'Choose a resume file')
    const ext = path.extname(file.originalname).toLowerCase()
    if (!['.pdf', '.doc', '.docx'].includes(ext)) {
      fs.unlinkSync(file.path)
      throw new HttpError(400, 'Resume must be a PDF, DOC, or DOCX file')
    }
    const current = await pool.query<{ resume_stored_name: string | null }>(
      `SELECT resume_stored_name FROM student_profiles WHERE user_id = $1`,
      [req.user!.id],
    )
    const previous = current.rows[0]?.resume_stored_name
    await pool.query(
      `UPDATE student_profiles SET resume_file_name = $2, resume_stored_name = $3 WHERE user_id = $1`,
      [req.user!.id, path.basename(file.originalname), file.filename],
    )
    if (previous) fs.rmSync(path.join(uploadDir, previous), { force: true })
    res.json(await profileBundle(pool, req.user!.id))
  }))

  app.get('/api/me/resume', requireAuth, requireRole('student'), asyncRoute(async (req, res) => {
    await sendResume(pool, uploadDir, res, req.user!.id)
  }))

  app.get('/api/students', requireAuth, requireRole('officer'), asyncRoute(async (_req, res) => {
    const students = await pool.query(
      `SELECT u.id, u.full_name, u.email, p.programme, p.department, p.graduation_year, p.cgpa
       FROM users u
       LEFT JOIN student_profiles p ON p.user_id = u.id
       WHERE u.role = 'student'
       ORDER BY u.full_name`,
    )
    res.json({
      students: students.rows.map((row) => ({
        id: row.id,
        fullName: row.full_name,
        email: row.email,
        programme: row.programme,
        department: row.department,
        graduationYear: row.graduation_year,
        cgpa: row.cgpa == null ? null : Number(row.cgpa),
      })),
    })
  }))

  app.get('/api/students/:id', requireAuth, asyncRoute(async (req, res) => {
    const studentId = Number(req.params.id)
    if (!req.user) throw new HttpError(401, 'Authentication required')
    if (req.user.role === 'student' && req.user.id !== studentId) {
      throw new HttpError(403, 'You do not have access to this profile')
    }
    if (req.user.role === 'recruiter') {
      const allowed = await pool.query(
        `SELECT 1
         FROM applications a
         JOIN jobs j ON j.id = a.job_id
         JOIN companies c ON c.id = j.company_id
         WHERE a.student_id = $1 AND c.recruiter_user_id = $2
         LIMIT 1`,
        [studentId, req.user.id],
      )
      if (!allowed.rows[0]) throw new HttpError(403, 'This student has not applied to your openings')
    }
    const bundle = await profileBundle(pool, studentId)
    if (!bundle) throw new HttpError(404, 'Student not found')
    res.json(bundle)
  }))

  app.get('/api/students/:id/resume', requireAuth, requireRole('officer'), asyncRoute(async (req, res) => {
    await sendResume(pool, uploadDir, res, Number(req.params.id))
  }))

  app.get('/api/companies', requireAuth, asyncRoute(async (req, res) => {
    const companies = await pool.query(
      `SELECT c.id, c.name, c.website, c.description, c.recruiter_user_id, u.full_name AS recruiter_name
       FROM companies c
       LEFT JOIN users u ON u.id = c.recruiter_user_id
       ORDER BY c.name`,
    )
    const visible =
      req.user?.role === 'recruiter' ? companies.rows.filter((row) => row.recruiter_user_id === req.user?.id) : companies.rows
    res.json({
      companies: visible.map((row) => ({
        id: row.id as number,
        name: row.name as string,
        website: row.website as string,
        description: row.description as string,
        recruiterUserId: (row.recruiter_user_id as number | null) ?? null,
        recruiterName: (row.recruiter_name as string | null) ?? null,
      })),
    })
  }))

  app.post('/api/companies', requireAuth, requireRole('officer'), asyncRoute(async (req, res) => {
    const body = parseBody(
      z.object({
        name: z.string().trim().min(2).max(160),
        website: z.string().trim().max(200).optional().default(''),
        description: z.string().trim().max(2000).optional().default(''),
      }),
      req.body,
    )
    const inserted = await pool.query(
      `INSERT INTO companies (name, website, description) VALUES ($1, $2, $3) RETURNING id, name, website, description, recruiter_user_id`,
      [body.name, body.website, body.description],
    )
    res.status(201).json({ company: inserted.rows[0] })
  }))

  app.put('/api/companies/:id', requireAuth, asyncRoute(async (req, res) => {
    const body = parseBody(
      z.object({
        name: z.string().trim().min(2).max(160),
        website: z.string().trim().max(200).optional().default(''),
        description: z.string().trim().max(2000).optional().default(''),
      }),
      req.body,
    )
    const company = await pool.query<{ recruiter_user_id: number | null }>(
      `SELECT recruiter_user_id FROM companies WHERE id = $1`,
      [req.params.id],
    )
    if (!company.rows[0]) throw new HttpError(404, 'Company not found')
    if (req.user?.role === 'recruiter' && company.rows[0].recruiter_user_id !== req.user.id) {
      throw new HttpError(403, 'You can edit only your own company')
    }
    if (req.user?.role === 'student') throw new HttpError(403, 'You do not have access to this action')
    const updated = await pool.query(
      `UPDATE companies SET name = $2, website = $3, description = $4 WHERE id = $1
       RETURNING id, name, website, description, recruiter_user_id`,
      [req.params.id, body.name, body.website, body.description],
    )
    res.json({ company: updated.rows[0] })
  }))

  app.get('/api/drives', requireAuth, requireRole('officer', 'recruiter'), asyncRoute(async (req, res) => {
    const drives = await pool.query(
      `SELECT d.id, d.title, d.company_id, c.name AS company_name, d.description, d.start_date, d.end_date, c.recruiter_user_id
       FROM placement_drives d
       JOIN companies c ON c.id = d.company_id
       ORDER BY d.id DESC`,
    )
    const visible =
      req.user?.role === 'recruiter' ? drives.rows.filter((row) => row.recruiter_user_id === req.user?.id) : drives.rows
    res.json({
      drives: visible.map((drive) => ({
        id: drive.id,
        title: drive.title,
        companyId: drive.company_id,
        companyName: drive.company_name,
        description: drive.description,
        startDate: dateOnly(drive.start_date),
        endDate: dateOnly(drive.end_date),
      })),
    })
  }))

  app.post('/api/drives', requireAuth, requireRole('officer'), asyncRoute(async (req, res) => {
    const body = parseBody(
      z.object({
        title: z.string().trim().min(2).max(160),
        companyId: z.number().int().positive(),
        description: z.string().trim().max(2000).optional().default(''),
        startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
        endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
      }),
      req.body,
    )
    const inserted = await pool.query(
      `INSERT INTO placement_drives (title, company_id, description, start_date, end_date, created_by)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [body.title, body.companyId, body.description, body.startDate ?? null, body.endDate ?? null, req.user!.id],
    )
    res.status(201).json({ id: inserted.rows[0].id })
  }))

  app.get('/api/jobs', requireAuth, asyncRoute(async (req, res) => {
    const jobs = await loadJobs(pool)
    const visible = jobs.filter((job) => req.user?.role !== 'recruiter' || job.recruiter_user_id === req.user.id)
    let student: Awaited<ReturnType<typeof loadStudentInput>> = null
    if (req.user?.role === 'student') student = await loadStudentInput(pool, req.user.id)
    res.json({
      jobs: visible.map((job) => ({
        id: job.id,
        title: job.title,
        companyId: job.company_id,
        companyName: job.company_name,
        driveId: job.drive_id,
        driveTitle: job.drive_title,
        location: job.location,
        minCgpa: job.min_cgpa,
        requiredProgramme: job.required_programme,
        batchYear: job.batch_year,
        openings: job.openings,
        deadline: job.deadline,
        isOpen: job.is_open,
        skills: job.skills,
        match: student ? evaluateMatch(student, job.input) : null,
      })),
    })
  }))

  app.post('/api/jobs', requireAuth, requireRole('officer', 'recruiter'), asyncRoute(async (req, res) => {
    const body = parseBody(jobBody, req.body)
    await assertCompanyAccess(pool, req.user!, body.companyId)
    if (body.driveId) await assertDriveCompany(pool, body.driveId, body.companyId)
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const inserted = await client.query<{ id: number }>(
        `INSERT INTO jobs (company_id, drive_id, title, description, location, min_cgpa, required_programme, batch_year, openings, deadline, is_open, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
        [
          body.companyId,
          body.driveId ?? null,
          body.title,
          body.description,
          body.location,
          body.minCgpa ?? null,
          body.requiredProgramme || null,
          body.batchYear ?? null,
          body.openings,
          body.deadline ?? null,
          body.isOpen,
          req.user!.id,
        ],
      )
      await replaceJobSkills(client, inserted.rows[0].id, body.requiredSkills ?? [], body.preferredSkills ?? [])
      await client.query('COMMIT')
      res.status(201).json({ id: inserted.rows[0].id })
    } catch (error) {
      await client.query('ROLLBACK')
      if (typeof error === 'object' && error && 'code' in error && error.code === '23503') {
        throw new HttpError(400, 'Company, drive, or skill was not found')
      }
      throw error
    } finally {
      client.release()
    }
  }))

  app.get('/api/jobs/:id', requireAuth, asyncRoute(async (req, res) => {
    const jobs = await loadJobs(pool, [Number(req.params.id)])
    const job = jobs[0]
    if (!job) throw new HttpError(404, 'Job not found')
    if (req.user?.role === 'recruiter' && job.recruiter_user_id !== req.user.id) {
      throw new HttpError(403, 'You can view only your company openings')
    }
    let studentId = req.user?.role === 'student' ? req.user.id : Number(req.query.studentId ?? 0)
    if (req.user?.role !== 'student' && req.query.studentId) {
      if (req.user?.role === 'recruiter' && job.recruiter_user_id !== req.user.id) {
        throw new HttpError(403, 'You can view only your company openings')
      }
    }
    if (!studentId) studentId = 0
    const student = studentId ? await loadStudentInput(pool, studentId) : null
    res.json({
      job: {
        id: job.id,
        title: job.title,
        description: job.description,
        companyId: job.company_id,
        companyName: job.company_name,
        driveId: job.drive_id,
        driveTitle: job.drive_title,
        location: job.location,
        minCgpa: job.min_cgpa,
        requiredProgramme: job.required_programme,
        batchYear: job.batch_year,
        openings: job.openings,
        deadline: job.deadline,
        isOpen: job.is_open,
        skills: job.skills,
      },
      match: student ? evaluateMatch(student, job.input) : null,
    })
  }))

  app.put('/api/jobs/:id', requireAuth, requireRole('officer', 'recruiter'), asyncRoute(async (req, res) => {
    const body = parseBody(jobBody, req.body)
    const existing = await loadJobs(pool, [Number(req.params.id)])
    if (!existing[0]) throw new HttpError(404, 'Job not found')
    if (req.user?.role === 'recruiter' && existing[0].recruiter_user_id !== req.user.id) {
      throw new HttpError(403, 'You can edit only your company openings')
    }
    await assertCompanyAccess(pool, req.user!, body.companyId)
    if (body.driveId) await assertDriveCompany(pool, body.driveId, body.companyId)
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query(
        `UPDATE jobs
         SET company_id=$2, drive_id=$3, title=$4, description=$5, location=$6, min_cgpa=$7,
             required_programme=$8, batch_year=$9, openings=$10, deadline=$11, is_open=$12
         WHERE id=$1`,
        [
          req.params.id,
          body.companyId,
          body.driveId ?? null,
          body.title,
          body.description,
          body.location,
          body.minCgpa ?? null,
          body.requiredProgramme || null,
          body.batchYear ?? null,
          body.openings,
          body.deadline ?? null,
          body.isOpen,
        ],
      )
      await replaceJobSkills(client, Number(req.params.id), body.requiredSkills ?? [], body.preferredSkills ?? [])
      await client.query('COMMIT')
      res.json({ id: Number(req.params.id) })
    } catch (error) {
      await client.query('ROLLBACK')
      if (typeof error === 'object' && error && 'code' in error && error.code === '23503') {
        throw new HttpError(400, 'Company, drive, or skill was not found')
      }
      throw error
    } finally {
      client.release()
    }
  }))

  app.get('/api/applications', requireAuth, asyncRoute(async (req, res) => {
    const rows = await pool.query<{
      id: number
      job_id: number
      student_id: number
      status: string
      remark: string
      applied_at: Date
      updated_at: Date
      title: string
      company_name: string
      student_name: string
      student_email: string
      recruiter_user_id: number | null
      scheduled_at: Date | null
      mode: string | null
      location_or_link: string | null
      notes: string | null
      package_lpa: string | null
      joining_status: string | null
    }>(
      `SELECT a.id, a.job_id, a.student_id, a.status, a.remark, a.applied_at, a.updated_at,
              j.title, c.name AS company_name, u.full_name AS student_name, u.email AS student_email, c.recruiter_user_id,
              i.scheduled_at, i.mode, i.location_or_link, i.notes, p.package_lpa, p.joining_status
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       JOIN companies c ON c.id = j.company_id
       JOIN users u ON u.id = a.student_id
       LEFT JOIN interviews i ON i.application_id = a.id
       LEFT JOIN placements p ON p.application_id = a.id
       ORDER BY a.applied_at DESC`,
    )
    const visible = rows.rows.filter((row) => {
      if (req.user?.role === 'student') return row.student_id === req.user.id
      if (req.user?.role === 'recruiter') return row.recruiter_user_id === req.user.id
      return true
    })
    const students = await loadStudentInputs(
      pool,
      [...new Set(visible.map((row) => row.student_id))],
    )
    const jobs = await loadJobs(pool, [...new Set(visible.map((row) => row.job_id))])
    const jobMap = new Map(jobs.map((job) => [job.id, job]))
    res.json({
      applications: visible.map((row) => {
        const student = students.get(row.student_id)
        const job = jobMap.get(row.job_id)
        return {
          id: row.id,
          jobId: row.job_id,
          studentId: row.student_id,
          status: row.status,
          remark: row.remark,
          appliedAt: row.applied_at,
          updatedAt: row.updated_at,
          jobTitle: row.title,
          companyName: row.company_name,
          studentName: row.student_name,
          studentEmail: row.student_email,
          interview: row.scheduled_at
            ? { scheduledAt: row.scheduled_at, mode: row.mode, locationOrLink: row.location_or_link, notes: row.notes }
            : null,
          placement: row.joining_status
            ? { packageLpa: row.package_lpa == null ? null : Number(row.package_lpa), joiningStatus: row.joining_status }
            : null,
          match: student && job ? evaluateMatch(student, job.input) : null,
        }
      }),
    })
  }))

  app.post('/api/applications', requireAuth, requireRole('student'), asyncRoute(async (req, res) => {
    const body = parseBody(z.object({ jobId: z.number().int().positive() }), req.body)
    const jobs = await loadJobs(pool, [body.jobId])
    const job = jobs[0]
    if (!job) throw new HttpError(404, 'Job not found')
    const student = await loadStudentInput(pool, req.user!.id)
    if (!student) throw new HttpError(404, 'Student profile not found')
    const match = evaluateMatch(student, job.input)
    if (!match.eligible) throw new HttpError(403, match.failedRules[0] ?? 'You are not eligible for this opening')
    try {
      const inserted = await pool.query<{ id: number }>(
        `INSERT INTO applications (job_id, student_id) VALUES ($1, $2) RETURNING id`,
        [body.jobId, req.user!.id],
      )
      res.status(201).json({ id: inserted.rows[0].id, match })
    } catch (error) {
      if (typeof error === 'object' && error && 'code' in error && error.code === '23505') {
        throw new HttpError(409, 'You have already applied for this opening')
      }
      throw error
    }
  }))

  app.patch('/api/applications/:id', requireAuth, requireRole('officer', 'recruiter'), asyncRoute(async (req, res) => {
    const body = parseBody(
      z.object({
        status: z.enum(STATUSES),
        remark: z.string().trim().max(1000).optional(),
        packageLpa: z.number().min(0).max(200).nullable().optional(),
        joiningStatus: z.enum(['offered', 'joined']).optional(),
      }),
      req.body,
    )
    const current = await applicationAccess(pool, Number(req.params.id), req.user!)
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query(
        `UPDATE applications SET status = $2, remark = COALESCE($3, remark), updated_at = NOW() WHERE id = $1`,
        [current.id, body.status, body.remark ?? null],
      )
      if (body.status === 'selected') {
        await client.query(
          `INSERT INTO placements (application_id, student_id, job_id, company_id, package_lpa, joining_status)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (application_id) DO UPDATE SET package_lpa = EXCLUDED.package_lpa, joining_status = EXCLUDED.joining_status`,
          [current.id, current.student_id, current.job_id, current.company_id, body.packageLpa ?? null, body.joiningStatus ?? 'offered'],
        )
      } else {
        await client.query(`DELETE FROM placements WHERE application_id = $1`, [current.id])
      }
      await client.query('COMMIT')
      res.json({ id: current.id, status: body.status })
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }))

  app.post('/api/applications/:id/interview', requireAuth, requireRole('officer', 'recruiter'), asyncRoute(async (req, res) => {
    const body = parseBody(
      z.object({
        scheduledAt: z.string().min(8),
        mode: z.enum(['online', 'onsite']),
        locationOrLink: z.string().trim().max(300).optional().default(''),
        notes: z.string().trim().max(1000).optional().default(''),
      }),
      req.body,
    )
    const when = new Date(body.scheduledAt)
    if (Number.isNaN(when.getTime())) throw new HttpError(400, 'Interview date is invalid')
    const current = await applicationAccess(pool, Number(req.params.id), req.user!)
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query(
        `INSERT INTO interviews (application_id, scheduled_at, mode, location_or_link, notes, created_by)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (application_id) DO UPDATE
         SET scheduled_at = EXCLUDED.scheduled_at, mode = EXCLUDED.mode, location_or_link = EXCLUDED.location_or_link, notes = EXCLUDED.notes`,
        [current.id, when.toISOString(), body.mode, body.locationOrLink, body.notes, req.user!.id],
      )
      await client.query(
        `UPDATE applications SET status = 'interview_scheduled', updated_at = NOW() WHERE id = $1 AND status <> 'selected'`,
        [current.id],
      )
      await client.query('COMMIT')
      res.json({ id: current.id, status: 'interview_scheduled' })
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }))

  app.get('/api/analytics', requireAuth, requireRole('officer'), asyncRoute(async (_req, res) => {
    const counts = await pool.query<{
      students: string
      companies: string
      open_jobs: string
      applications: string
      placements: string
    }>(
      `SELECT
         (SELECT COUNT(*) FROM users WHERE role = 'student') AS students,
         (SELECT COUNT(*) FROM companies) AS companies,
         (SELECT COUNT(*) FROM jobs WHERE is_open) AS open_jobs,
         (SELECT COUNT(*) FROM applications) AS applications,
         (SELECT COUNT(*) FROM placements) AS placements`,
    )
    const byStatus = await pool.query<{ status: string; count: string }>(
      `SELECT status, COUNT(*)::int AS count FROM applications GROUP BY status`,
    )
    const skillsDemand = await pool.query<{ skill: string; jobs: string }>(
      `SELECT s.name AS skill, COUNT(DISTINCT js.job_id)::int AS jobs
       FROM job_skills js
       JOIN skills s ON s.id = js.skill_id
       WHERE js.kind = 'required'
       GROUP BY s.name
       ORDER BY jobs DESC, s.name
       LIMIT 8`,
    )
    const companyOutcomes = await pool.query<{ company: string; applications: string; selected: string }>(
      `SELECT c.name AS company,
              COUNT(a.id)::int AS applications,
              COUNT(*) FILTER (WHERE a.status = 'selected')::int AS selected
       FROM companies c
       LEFT JOIN jobs j ON j.company_id = c.id
       LEFT JOIN applications a ON a.job_id = j.id
       GROUP BY c.id
       ORDER BY applications DESC, c.name`,
    )
    const roleOutcomes = await pool.query<{ company: string; role: string; applications: string; selected: string }>(
      `SELECT c.name AS company, j.title AS role,
              COUNT(a.id)::int AS applications,
              COUNT(*) FILTER (WHERE a.status = 'selected')::int AS selected
       FROM jobs j
       JOIN companies c ON c.id = j.company_id
       LEFT JOIN applications a ON a.job_id = j.id
       GROUP BY j.id, c.name, j.title
       ORDER BY applications DESC, j.title`,
    )
    const students = await loadStudentInputs(pool)
    const openJobs = (await loadJobs(pool)).filter((job) => job.is_open)
    let eligibleStudents = 0
    let studentsWithProfile = 0
    for (const student of students.values()) {
      if (student.programme && student.cgpa != null) studentsWithProfile += 1
      if (openJobs.some((job) => evaluateMatch(student, job.input).eligible)) eligibleStudents += 1
    }
    const row = counts.rows[0]
    const studentCount = Number(row.students)
    const placementCount = Number(row.placements)
    res.json({
      students: studentCount,
      studentsWithProfile,
      eligibleStudents,
      companies: Number(row.companies),
      openJobs: Number(row.open_jobs),
      applications: Number(row.applications),
      placements: placementCount,
      placementRate: studentCount === 0 ? 0 : Math.round((placementCount / studentCount) * 1000) / 10,
      byStatus: byStatus.rows.map((item) => ({ status: item.status, count: Number(item.count) })),
      skillsDemand: skillsDemand.rows.map((item) => ({ skill: item.skill, jobs: Number(item.jobs) })),
      companyOutcomes: companyOutcomes.rows.map((item) => ({
        company: item.company,
        applications: Number(item.applications),
        selected: Number(item.selected),
      })),
      roleOutcomes: roleOutcomes.rows.map((item) => ({
        company: item.company,
        role: item.role,
        applications: Number(item.applications),
        selected: Number(item.selected),
      })),
    })
  }))

  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (error instanceof HttpError) {
      res.status(error.status).json({ error: error.message })
      return
    }
    if (error instanceof multer.MulterError) {
      res.status(400).json({ error: 'Resume must be 2 MB or smaller' })
      return
    }
    console.error(error)
    res.status(500).json({ error: 'Internal server error' })
  })

  return app
}

function dateOnly(value: unknown) {
  if (!value) return null
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  return String(value).slice(0, 10)
}

async function sendResume(pool: Pool, uploadDir: string, res: Response, userId: number) {
  const found = await pool.query<{ resume_file_name: string | null; resume_stored_name: string | null }>(
    `SELECT resume_file_name, resume_stored_name FROM student_profiles WHERE user_id = $1`,
    [userId],
  )
  const row = found.rows[0]
  if (!row?.resume_stored_name) throw new HttpError(404, 'No resume has been uploaded')
  const filePath = path.join(uploadDir, row.resume_stored_name)
  if (!filePath.startsWith(path.resolve(uploadDir)) || !fs.existsSync(filePath)) {
    throw new HttpError(404, 'Resume file is missing')
  }
  res.download(filePath, row.resume_file_name ?? 'resume')
}

async function assertCompanyAccess(pool: Pool, user: AuthUser, companyId: number) {
  const company = await pool.query<{ recruiter_user_id: number | null }>(
    `SELECT recruiter_user_id FROM companies WHERE id = $1`,
    [companyId],
  )
  if (!company.rows[0]) throw new HttpError(404, 'Company not found')
  if (user.role === 'recruiter' && company.rows[0].recruiter_user_id !== user.id) {
    throw new HttpError(403, 'You can manage openings only for your company')
  }
}

async function assertDriveCompany(pool: Pool, driveId: number, companyId: number) {
  const drive = await pool.query<{ company_id: number }>(`SELECT company_id FROM placement_drives WHERE id = $1`, [driveId])
  if (!drive.rows[0]) throw new HttpError(404, 'Placement drive not found')
  if (drive.rows[0].company_id !== companyId) throw new HttpError(400, 'The drive belongs to a different company')
}

async function applicationAccess(pool: Pool, applicationId: number, user: AuthUser) {
  const found = await pool.query<{
    id: number
    student_id: number
    job_id: number
    company_id: number
    recruiter_user_id: number | null
  }>(
    `SELECT a.id, a.student_id, a.job_id, j.company_id, c.recruiter_user_id
     FROM applications a
     JOIN jobs j ON j.id = a.job_id
     JOIN companies c ON c.id = j.company_id
     WHERE a.id = $1`,
    [applicationId],
  )
  const row = found.rows[0]
  if (!row) throw new HttpError(404, 'Application not found')
  if (user.role === 'recruiter' && row.recruiter_user_id !== user.id) {
    throw new HttpError(403, 'You can update only applications for your company')
  }
  return row
}
