import type { Pool } from 'pg'
import type { JobInput, JobSkillRule, StudentInput } from './score.js'

type SkillRow = { job_id: number; name: string; kind: 'required' | 'preferred'; min_proficiency: number }

function asDate(value: unknown) {
  if (!value) return null
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  return String(value).slice(0, 10)
}

export function toJobInput(
  row: {
    required_programme: string | null
    min_cgpa: string | number | null
    batch_year: number | null
    is_open: boolean
    deadline: unknown
  },
  skills: JobSkillRule[],
): JobInput {
  return {
    requiredProgramme: row.required_programme,
    minCgpa: row.min_cgpa == null ? null : Number(row.min_cgpa),
    batchYear: row.batch_year,
    isOpen: row.is_open,
    deadline: asDate(row.deadline),
    skills,
  }
}

async function skillRulesByJob(pool: Pool, jobIds: number[]) {
  const grouped = new Map<number, JobSkillRule[]>()
  if (jobIds.length === 0) return grouped
  const result = await pool.query<SkillRow>(
    `SELECT js.job_id, s.name, js.kind, js.min_proficiency
     FROM job_skills js
     JOIN skills s ON s.id = js.skill_id
     WHERE js.job_id = ANY($1::int[])
     ORDER BY s.name`,
    [jobIds],
  )
  for (const row of result.rows) {
    const list = grouped.get(row.job_id) ?? []
    list.push({ name: row.name, kind: row.kind, minProficiency: row.min_proficiency })
    grouped.set(row.job_id, list)
  }
  return grouped
}

export async function loadStudentInput(pool: Pool, userId: number): Promise<StudentInput | null> {
  const user = await pool.query<{ role: string }>(`SELECT role FROM users WHERE id = $1`, [userId])
  if (user.rows[0]?.role !== 'student') return null
  const all = await loadStudentInputs(pool, [userId])
  return all.get(userId) ?? null
}

export async function loadStudentInputs(pool: Pool, userIds?: number[]) {
  const filter = userIds ? `AND u.id = ANY($1::int[])` : ''
  const params = userIds ? [userIds] : []
  const profiles = await pool.query<{
    id: number
    programme: string | null
    cgpa: string | null
    graduation_year: number | null
  }>(
    `SELECT u.id, p.programme, p.cgpa, p.graduation_year
     FROM users u
     LEFT JOIN student_profiles p ON p.user_id = u.id
     WHERE u.role = 'student' ${filter}`,
    params,
  )
  const ids = profiles.rows.map((row) => row.id)
  const map = new Map<number, StudentInput>()
  if (ids.length === 0) return map
  const skills = await pool.query<{ user_id: number; name: string; proficiency: number }>(
    `SELECT ss.user_id, s.name, ss.proficiency
     FROM student_skills ss
     JOIN skills s ON s.id = ss.skill_id
     WHERE ss.user_id = ANY($1::int[])`,
    [ids],
  )
  const projects = await pool.query<{ user_id: number; name: string }>(
    `SELECT DISTINCT p.user_id, s.name
     FROM projects p
     JOIN project_skills ps ON ps.project_id = p.id
     JOIN skills s ON s.id = ps.skill_id
     WHERE p.user_id = ANY($1::int[])`,
    [ids],
  )
  const certs = await pool.query<{ user_id: number; name: string }>(
    `SELECT DISTINCT c.user_id, s.name
     FROM certifications c
     JOIN skills s ON s.id = c.skill_id
     WHERE c.user_id = ANY($1::int[])`,
    [ids],
  )
  for (const row of profiles.rows) {
    map.set(row.id, {
      programme: row.programme ?? '',
      cgpa: row.cgpa == null ? null : Number(row.cgpa),
      graduationYear: row.graduation_year,
      skills: skills.rows.filter((skill) => skill.user_id === row.id).map((skill) => ({ name: skill.name, proficiency: skill.proficiency })),
      projectSkillNames: projects.rows.filter((skill) => skill.user_id === row.id).map((skill) => skill.name),
      certificationSkillNames: certs.rows.filter((skill) => skill.user_id === row.id).map((skill) => skill.name),
    })
  }
  return map
}

export async function loadJobs(pool: Pool, jobIds?: number[]) {
  const filter = jobIds ? `WHERE j.id = ANY($1::int[])` : ''
  const params = jobIds ? [jobIds] : []
  const jobs = await pool.query<{
    id: number
    company_id: number
    company_name: string
    drive_id: number | null
    drive_title: string | null
    title: string
    description: string
    location: string
    min_cgpa: string | null
    required_programme: string | null
    batch_year: number | null
    openings: number
    deadline: string | null
    is_open: boolean
    recruiter_user_id: number | null
  }>(
    `SELECT j.id, j.company_id, c.name AS company_name, j.drive_id, d.title AS drive_title,
            j.title, j.description, j.location, j.min_cgpa, j.required_programme, j.batch_year,
            j.openings, j.deadline, j.is_open, c.recruiter_user_id
     FROM jobs j
     JOIN companies c ON c.id = j.company_id
     LEFT JOIN placement_drives d ON d.id = j.drive_id
     ${filter}
     ORDER BY j.id`,
    params,
  )
  const grouped = await skillRulesByJob(
    pool,
    jobs.rows.map((job) => job.id),
  )
  return jobs.rows.map((job) => ({
    ...job,
    deadline: asDate(job.deadline),
    min_cgpa: job.min_cgpa == null ? null : Number(job.min_cgpa),
    skills: grouped.get(job.id) ?? [],
    input: toJobInput(job, grouped.get(job.id) ?? []),
  }))
}
