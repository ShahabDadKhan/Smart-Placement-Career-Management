export const PROFICIENCY_SCALE = 5

export const WEIGHTS = {
  requiredSkills: 50,
  preferredSkills: 20,
  academicFit: 15,
  certifications: 10,
  projectEvidence: 5,
} as const

export type SkillLevel = { name: string; proficiency: number }

export type JobSkillRule = {
  name: string
  kind: 'required' | 'preferred'
  minProficiency: number
}

export type StudentInput = {
  programme: string
  cgpa: number | null
  graduationYear: number | null
  skills: SkillLevel[]
  projectSkillNames: string[]
  certificationSkillNames: string[]
}

export type JobInput = {
  requiredProgramme: string | null
  minCgpa: number | null
  batchYear: number | null
  isOpen: boolean
  deadline: string | null
  skills: JobSkillRule[]
}

export type Factor = {
  key: string
  label: string
  weight: number
  earned: number
  detail: string
}

export type SkillGap = {
  skill: string
  studentProficiency: number
  requiredProficiency: number
  status: 'missing' | 'below_threshold'
  advice: string
}

export type MatchResult = {
  eligible: boolean
  failedRules: string[]
  score: number
  factors: Factor[]
  skillGaps: SkillGap[]
}

const norm = (value: string) => value.trim().toLowerCase()

export function round1(value: number) {
  return Math.round(value * 10 + 1e-8) / 10
}

function proficiencyOf(student: StudentInput, name: string) {
  const found = student.skills.find((skill) => norm(skill.name) === norm(name))
  if (!found) return 0
  return Math.min(PROFICIENCY_SCALE, Math.max(0, found.proficiency))
}

function hasName(names: string[], name: string) {
  const target = norm(name)
  return names.some((item) => norm(item) === target)
}

function skillFactor(rules: JobSkillRule[], student: StudentInput, weight: number, emptyDetail: string) {
  if (rules.length === 0) {
    return { earned: weight, detail: emptyDetail }
  }
  const sum = rules.reduce((total, rule) => total + proficiencyOf(student, rule.name), 0)
  const earned = round1((sum / (PROFICIENCY_SCALE * rules.length)) * weight)
  const detail = rules
    .map((rule) => `${rule.name}: proficiency ${proficiencyOf(student, rule.name)}/${PROFICIENCY_SCALE}`)
    .join('; ')
  return { earned, detail: `${detail}.` }
}

function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

export function evaluateMatch(student: StudentInput, job: JobInput, today = todayIso()): MatchResult {
  const failedRules: string[] = []
  if (!job.isOpen) failedRules.push('This opening is closed.')
  if (job.deadline && job.deadline < today) {
    failedRules.push(`The application deadline ${job.deadline} has passed.`)
  }
  if (job.requiredProgramme && norm(student.programme) !== norm(job.requiredProgramme)) {
    failedRules.push(
      `Programme ${student.programme || 'not set'} does not match the required programme ${job.requiredProgramme}.`,
    )
  }
  if (job.minCgpa != null && (student.cgpa == null || student.cgpa < job.minCgpa)) {
    failedRules.push(`CGPA ${student.cgpa ?? 'not set'} is below the minimum ${job.minCgpa}.`)
  }
  if (job.batchYear != null && student.graduationYear !== job.batchYear) {
    failedRules.push(`Graduation year ${student.graduationYear ?? 'not set'} does not match batch ${job.batchYear}.`)
  }

  const required = job.skills.filter((skill) => skill.kind === 'required')
  const preferred = job.skills.filter((skill) => skill.kind === 'preferred')
  const requiredScore = skillFactor(
    required,
    student,
    WEIGHTS.requiredSkills,
    'No required skills were specified, so the full 50 points are awarded.',
  )
  const preferredScore = skillFactor(
    preferred,
    student,
    WEIGHTS.preferredSkills,
    'No preferred skills were specified, so the full 20 points are awarded.',
  )

  const cgpa = Math.min(10, Math.max(0, student.cgpa ?? 0))
  const academic = round1((cgpa / 10) * WEIGHTS.academicFit)
  const academicDetail =
    student.cgpa == null
      ? 'CGPA is not set, so academic fit is 0.'
      : `CGPA ${student.cgpa} out of 10 contributes ${academic} of ${WEIGHTS.academicFit}.`

  let certificationEarned: number = WEIGHTS.certifications
  let certificationDetail = 'No required skills were specified, so the full certification weight is awarded.'
  if (required.length > 0) {
    const hits = required.filter((rule) => hasName(student.certificationSkillNames, rule.name)).length
    certificationEarned = round1((hits / required.length) * WEIGHTS.certifications)
    certificationDetail = `${hits} of ${required.length} required skills are backed by a certification.`
  }

  let projectEarned: number = WEIGHTS.projectEvidence
  let projectDetail = 'No required skills were specified, so the full project-evidence weight is awarded.'
  if (required.length > 0) {
    const hits = required.filter((rule) => hasName(student.projectSkillNames, rule.name)).length
    projectEarned = round1((hits / required.length) * WEIGHTS.projectEvidence)
    projectDetail = `${hits} of ${required.length} required skills appear on at least one project.`
  }

  const factors: Factor[] = [
    {
      key: 'required_skills',
      label: 'Required skills',
      weight: WEIGHTS.requiredSkills,
      earned: requiredScore.earned,
      detail: requiredScore.detail,
    },
    {
      key: 'preferred_skills',
      label: 'Preferred skills',
      weight: WEIGHTS.preferredSkills,
      earned: preferredScore.earned,
      detail: preferredScore.detail,
    },
    {
      key: 'academic_fit',
      label: 'Academic fit',
      weight: WEIGHTS.academicFit,
      earned: academic,
      detail: academicDetail,
    },
    {
      key: 'certifications',
      label: 'Certifications',
      weight: WEIGHTS.certifications,
      earned: certificationEarned,
      detail: certificationDetail,
    },
    {
      key: 'project_evidence',
      label: 'Project evidence',
      weight: WEIGHTS.projectEvidence,
      earned: projectEarned,
      detail: projectDetail,
    },
  ]

  const skillGaps: SkillGap[] = required
    .map((rule) => {
      const studentProficiency = proficiencyOf(student, rule.name)
      if (studentProficiency >= rule.minProficiency) return null
      const listed = student.skills.some((skill) => norm(skill.name) === norm(rule.name))
      const status = listed ? ('below_threshold' as const) : ('missing' as const)
      const advice =
        status === 'missing'
          ? `${rule.name} is not on the profile. Add it and raise proficiency to at least ${rule.minProficiency} out of ${PROFICIENCY_SCALE}.`
          : `${rule.name} is listed at ${studentProficiency} out of ${PROFICIENCY_SCALE}, below the required ${rule.minProficiency}. Raise it to at least ${rule.minProficiency}.`
      return {
        skill: rule.name,
        studentProficiency,
        requiredProficiency: rule.minProficiency,
        status,
        advice,
      }
    })
    .filter((gap): gap is SkillGap => gap !== null)
    .sort(
      (a, b) =>
        b.requiredProficiency - b.studentProficiency - (a.requiredProficiency - a.studentProficiency) ||
        a.skill.localeCompare(b.skill),
    )

  return {
    eligible: failedRules.length === 0,
    failedRules,
    score: round1(factors.reduce((sum, factor) => sum + factor.earned, 0)),
    factors,
    skillGaps,
  }
}
