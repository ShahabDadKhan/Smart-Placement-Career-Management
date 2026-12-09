import path from 'node:path'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'
import type { Pool } from 'pg'
import { connectDatabase, migrate } from './db.js'

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) })

const password = (value: string) => bcrypt.hash(value, 10)

async function user(pool: Pool, email: string, fullName: string, role: string, plain: string) {
  const inserted = await pool.query<{ id: number }>(
    `INSERT INTO users (email, password_hash, role, full_name) VALUES ($1, $2, $3, $4) RETURNING id`,
    [email, await password(plain), role, fullName],
  )
  return inserted.rows[0].id
}

async function skillId(pool: Pool, name: string) {
  const found = await pool.query<{ id: number }>(`SELECT id FROM skills WHERE name = $1`, [name])
  if (!found.rows[0]) throw new Error(`Missing skill ${name}`)
  return found.rows[0].id
}

async function main() {
  const database = await connectDatabase()
  const pool = database.pool
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;')
  await migrate(pool)

  const catalogue = [
    'JavaScript', 'TypeScript', 'React', 'Node.js', 'Express', 'PostgreSQL', 'SQL', 'Python', 'Java',
    'HTML', 'CSS', 'Tailwind CSS', 'Git', 'Docker', 'REST APIs', 'Machine Learning', 'Data Structures',
    'Communication', 'Problem Solving', 'AWS',
  ]
  for (const name of catalogue) {
    await pool.query(`INSERT INTO skills (name) VALUES ($1)`, [name])
  }

  const officerId = await user(pool, 'officer@spcms.test', 'Farah Qureshi', 'officer', 'Officer@123')
  const rinaId = await user(pool, 'rina@novatech.test', 'Rina Kapoor', 'recruiter', 'Recruiter@123')
  const arjunId = await user(pool, 'arjun@helix.test', 'Arjun Mehta', 'recruiter', 'Recruiter@123')

  const nova = await pool.query<{ id: number }>(
    `INSERT INTO companies (name, website, description, recruiter_user_id)
     VALUES ('NovaTech Solutions', 'https://novatech.example', 'Product engineering company hiring through the campus drive.', $1)
     RETURNING id`,
    [rinaId],
  )
  const helix = await pool.query<{ id: number }>(
    `INSERT INTO companies (name, website, description, recruiter_user_id)
     VALUES ('Helix Analytics', 'https://helix.example', 'Analytics team hiring MCA graduates for data roles.', $1)
     RETURNING id`,
    [arjunId],
  )
  const novaDrive = await pool.query<{ id: number }>(
    `INSERT INTO placement_drives (title, company_id, description, start_date, end_date, created_by)
     VALUES ('NovaTech Campus Drive 2026', $1, 'Engineering roles for the 2026 batch.', '2026-12-01', '2026-12-20', $2)
     RETURNING id`,
    [nova.rows[0].id, officerId],
  )
  const helixDrive = await pool.query<{ id: number }>(
    `INSERT INTO placement_drives (title, company_id, description, start_date, end_date, created_by)
     VALUES ('Helix Winter Hiring 2026', $1, 'Analyst hiring for the 2026 batch.', '2026-12-05', '2026-12-22', $2)
     RETURNING id`,
    [helix.rows[0].id, officerId],
  )

  async function addStudent(input: {
    email: string
    name: string
    programme: string
    department: string
    year: number
    cgpa: number
    summary: string
    headline: string
    roles: string
    locations: string
    preferences: string
    skills: [string, number][]
    project: { title: string; description: string; skills: string[] }
    certification?: { name: string; issuer: string; skill: string }
  }) {
    const id = await user(pool, input.email, input.name, 'student', 'Student@123')
    await pool.query(
      `INSERT INTO student_profiles
        (user_id, programme, department, graduation_year, cgpa, summary, resume_headline, preferred_roles, preferred_locations, career_preferences)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [id, input.programme, input.department, input.year, input.cgpa, input.summary, input.headline, input.roles, input.locations, input.preferences],
    )
    for (const [name, proficiency] of input.skills) {
      await pool.query(`INSERT INTO student_skills (user_id, skill_id, proficiency) VALUES ($1, $2, $3)`, [id, await skillId(pool, name), proficiency])
    }
    const project = await pool.query<{ id: number }>(
      `INSERT INTO projects (user_id, title, description) VALUES ($1, $2, $3) RETURNING id`,
      [id, input.project.title, input.project.description],
    )
    for (const name of input.project.skills) {
      await pool.query(`INSERT INTO project_skills (project_id, skill_id) VALUES ($1, $2)`, [project.rows[0].id, await skillId(pool, name)])
    }
    if (input.certification) {
      await pool.query(
        `INSERT INTO certifications (user_id, name, issuer, skill_id) VALUES ($1, $2, $3, $4)`,
        [id, input.certification.name, input.certification.issuer, await skillId(pool, input.certification.skill)],
      )
    }
    return id
  }

  const aisha = await addStudent({
    email: 'aisha@spcms.test',
    name: 'Aisha Khan',
    programme: 'MCA',
    department: 'Computer Applications',
    year: 2026,
    cgpa: 8.6,
    summary: 'MCA student focused on accessible web interfaces and typed frontend code.',
    headline: 'Frontend developer, React and TypeScript',
    roles: 'Frontend Engineer',
    locations: 'Bengaluru, Remote',
    preferences: 'Product companies that review portfolios as well as CGPA.',
    skills: [['React', 5], ['TypeScript', 4], ['HTML', 5], ['CSS', 4], ['JavaScript', 5], ['Tailwind CSS', 3], ['Git', 4]],
    project: {
      title: 'Campus event portal',
      description: 'Responsive React interface for student event registration.',
      skills: ['React', 'TypeScript', 'Tailwind CSS'],
    },
    certification: { name: 'Meta Front-End Developer', issuer: 'Coursera', skill: 'React' },
  })
  const rahul = await addStudent({
    email: 'rahul@spcms.test',
    name: 'Rahul Verma',
    programme: 'MCA',
    department: 'Computer Applications',
    year: 2026,
    cgpa: 7.4,
    summary: 'Builds REST services with Node.js and PostgreSQL.',
    headline: 'Backend developer',
    roles: 'Backend Engineer',
    locations: 'Hyderabad',
    preferences: 'Roles that involve API design and relational data.',
    skills: [['Node.js', 4], ['PostgreSQL', 4], ['REST APIs', 4], ['JavaScript', 4], ['Git', 3], ['Docker', 2]],
    project: {
      title: 'Library API',
      description: 'Express and PostgreSQL service for book loans.',
      skills: ['Node.js', 'PostgreSQL', 'REST APIs'],
    },
  })
  const meera = await addStudent({
    email: 'meera@spcms.test',
    name: 'Meera Iyer',
    programme: 'MCA',
    department: 'Computer Applications',
    year: 2026,
    cgpa: 8.1,
    summary: 'Interested in analysis of placement and learning data.',
    headline: 'Data analyst',
    roles: 'Data Analyst',
    locations: 'Chennai',
    preferences: 'Analytics roles that use Python and SQL.',
    skills: [['Python', 5], ['SQL', 4], ['Machine Learning', 3], ['Communication', 4]],
    project: { title: 'Placement trend study', description: 'Python notebooks summarising application outcomes.', skills: ['Python', 'SQL'] },
    certification: { name: 'Google Data Analytics', issuer: 'Coursera', skill: 'SQL' },
  })
  const imran = await addStudent({
    email: 'imran@spcms.test',
    name: 'Imran Qureshi',
    programme: 'MCA',
    department: 'Computer Applications',
    year: 2026,
    cgpa: 6.2,
    summary: 'Early-career web student with JavaScript and Git practice.',
    headline: 'Junior web developer',
    roles: 'Junior Web Developer',
    locations: 'Delhi NCR',
    preferences: 'A first role with mentoring.',
    skills: [['JavaScript', 3], ['Git', 3], ['HTML', 2]],
    project: { title: 'Personal portfolio', description: 'Static portfolio built with HTML and JavaScript.', skills: ['HTML', 'JavaScript'] },
  })
  const neha = await addStudent({
    email: 'neha@spcms.test',
    name: 'Neha Singh',
    programme: 'MCA',
    department: 'Computer Applications',
    year: 2026,
    cgpa: 8.9,
    summary: 'Backend student with a placed offer recorded for the analytics demonstration.',
    headline: 'Backend engineer',
    roles: 'Backend Engineer',
    locations: 'Pune',
    preferences: 'Service-side product work.',
    skills: [['Node.js', 5], ['PostgreSQL', 5], ['REST APIs', 5], ['Docker', 4], ['JavaScript', 4]],
    project: { title: 'Order service', description: 'Node.js service with PostgreSQL and Docker.', skills: ['Node.js', 'PostgreSQL', 'Docker'] },
    certification: { name: 'PostgreSQL for Developers', issuer: 'Internal workshop', skill: 'PostgreSQL' },
  })

  async function job(input: {
    companyId: number
    driveId: number
    title: string
    description: string
    location: string
    minCgpa: number
    required: [string, number][]
    preferred: [string, number][]
  }) {
    const inserted = await pool.query<{ id: number }>(
      `INSERT INTO jobs (company_id, drive_id, title, description, location, min_cgpa, required_programme, batch_year, openings, deadline, is_open, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,'MCA',2026,3,'2026-12-31',TRUE,$7) RETURNING id`,
      [input.companyId, input.driveId, input.title, input.description, input.location, input.minCgpa, officerId],
    )
    for (const [name, min] of input.required) {
      await pool.query(
        `INSERT INTO job_skills (job_id, skill_id, kind, min_proficiency) VALUES ($1, $2, 'required', $3)`,
        [inserted.rows[0].id, await skillId(pool, name), min],
      )
    }
    for (const [name, min] of input.preferred) {
      await pool.query(
        `INSERT INTO job_skills (job_id, skill_id, kind, min_proficiency) VALUES ($1, $2, 'preferred', $3)`,
        [inserted.rows[0].id, await skillId(pool, name), min],
      )
    }
    return inserted.rows[0].id
  }

  const frontend = await job({
    companyId: nova.rows[0].id,
    driveId: novaDrive.rows[0].id,
    title: 'Frontend Engineer',
    description: 'Build the student-facing web interface for an internal product.',
    location: 'Bengaluru',
    minCgpa: 7,
    required: [['React', 3], ['TypeScript', 3], ['HTML', 3], ['CSS', 3]],
    preferred: [['Tailwind CSS', 3]],
  })
  const backend = await job({
    companyId: nova.rows[0].id,
    driveId: novaDrive.rows[0].id,
    title: 'Backend Engineer',
    description: 'Design REST APIs and the PostgreSQL schema for placement workflows.',
    location: 'Hyderabad',
    minCgpa: 6.5,
    required: [['Node.js', 3], ['PostgreSQL', 3], ['REST APIs', 3]],
    preferred: [['Docker', 3]],
  })
  const analyst = await job({
    companyId: helix.rows[0].id,
    driveId: helixDrive.rows[0].id,
    title: 'Data Analyst',
    description: 'Prepare reports from application and hiring data.',
    location: 'Chennai',
    minCgpa: 7,
    required: [['Python', 3], ['SQL', 3]],
    preferred: [['Machine Learning', 3]],
  })
  const junior = await job({
    companyId: nova.rows[0].id,
    driveId: novaDrive.rows[0].id,
    title: 'Junior Web Developer',
    description: 'Support the web team with HTML, JavaScript, and version control.',
    location: 'Delhi NCR',
    minCgpa: 6,
    required: [['JavaScript', 3], ['Git', 3]],
    preferred: [['HTML', 2]],
  })

  async function apply(studentId: number, jobId: number, status: string, remark = '') {
    const inserted = await pool.query<{ id: number }>(
      `INSERT INTO applications (job_id, student_id, status, remark) VALUES ($1, $2, $3, $4) RETURNING id`,
      [jobId, studentId, status, remark],
    )
    return inserted.rows[0].id
  }

  await apply(aisha, frontend, 'applied', 'Portfolio link shared in the summary.')
  await apply(rahul, backend, 'shortlisted', 'API project matches the role.')
  const meeraApplication = await apply(meera, analyst, 'interview_scheduled', 'SQL certification noted.')
  await pool.query(
    `INSERT INTO interviews (application_id, scheduled_at, mode, location_or_link, notes, created_by)
     VALUES ($1, '2026-12-18T10:30:00+05:30', 'online', 'https://meet.example/helix-meera', 'Panel of two analysts.', $2)`,
    [meeraApplication, officerId],
  )
  await apply(imran, junior, 'applied')
  const nehaApplication = await apply(neha, backend, 'selected', 'Offer recorded for the dashboard.')
  await pool.query(
    `INSERT INTO placements (application_id, student_id, job_id, company_id, package_lpa, joining_status)
     VALUES ($1, $2, $3, $4, 8.5, 'offered')`,
    [nehaApplication, neha, backend, nova.rows[0].id],
  )

  console.log('Seed complete')
  console.log('Officer  officer@spcms.test / Officer@123')
  console.log('Recruiters rina@novatech.test and arjun@helix.test / Recruiter@123')
  console.log('Students aisha, rahul, meera, imran, neha @spcms.test / Student@123')
  await pool.end()
  if (database.stop) await database.stop()
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
