import { describe, expect, it } from 'vitest'
import { evaluateMatch, type JobInput, type StudentInput } from '../src/matching/score.js'

const student: StudentInput = {
  programme: 'MCA',
  cgpa: 8,
  graduationYear: 2026,
  skills: [
    { name: 'React', proficiency: 5 },
    { name: 'TypeScript', proficiency: 4 },
  ],
  projectSkillNames: ['React'],
  certificationSkillNames: ['TypeScript'],
}

const job: JobInput = {
  requiredProgramme: 'MCA',
  minCgpa: 7,
  batchYear: 2026,
  isOpen: true,
  deadline: null,
  skills: [
    { name: 'React', kind: 'required', minProficiency: 3 },
    { name: 'TypeScript', kind: 'required', minProficiency: 3 },
    { name: 'PostgreSQL', kind: 'required', minProficiency: 3 },
    { name: 'Docker', kind: 'preferred', minProficiency: 3 },
  ],
}

describe('explainable match score', () => {
  it('adds the five factors and lists only required skills under the threshold', () => {
    const result = evaluateMatch(student, job, '2026-12-09')
    expect(result.eligible).toBe(true)
    expect(result.factors.map((factor) => [factor.key, factor.earned])).toEqual([
      ['required_skills', 30],
      ['preferred_skills', 0],
      ['academic_fit', 12],
      ['certifications', 3.3],
      ['project_evidence', 1.7],
    ])
    expect(result.score).toBe(47)
    expect(result.skillGaps.map((gap) => gap.skill)).toEqual(['PostgreSQL'])
    expect(result.skillGaps[0]?.status).toBe('missing')
  })

  it('blocks eligibility without hiding the indicative score', () => {
    const low = evaluateMatch({ ...student, cgpa: 6.4, programme: 'BCA' }, job, '2026-12-09')
    expect(low.eligible).toBe(false)
    expect(low.failedRules.join(' ')).toContain('BCA')
    expect(low.failedRules.join(' ')).toContain('6.4')
    expect(low.score).toBeGreaterThan(0)
  })

  it('orders gaps by how far they are from the employer threshold', () => {
    const result = evaluateMatch(
      {
        ...student,
        skills: [
          { name: 'React', proficiency: 5 },
          { name: 'TypeScript', proficiency: 2 },
        ],
      },
      {
        ...job,
        skills: [
          { name: 'TypeScript', kind: 'required', minProficiency: 4 },
          { name: 'PostgreSQL', kind: 'required', minProficiency: 3 },
        ],
      },
      '2026-12-09',
    )
    expect(result.skillGaps.map((gap) => gap.skill)).toEqual(['PostgreSQL', 'TypeScript'])
    expect(result.skillGaps[1]?.status).toBe('below_threshold')
  })

  it('awards full weights when the employer did not constrain a factor', () => {
    const result = evaluateMatch(
      { ...student, cgpa: 10, skills: [], projectSkillNames: [], certificationSkillNames: [] },
      { ...job, minCgpa: null, skills: [], requiredProgramme: 'MCA', batchYear: 2026 },
      '2026-12-09',
    )
    expect(result.score).toBe(100)
    expect(result.eligible).toBe(true)
  })

  it('rejects a closed opening and a past deadline', () => {
    expect(evaluateMatch(student, { ...job, isOpen: false }, '2026-12-09').eligible).toBe(false)
    expect(evaluateMatch(student, { ...job, deadline: '2026-12-01' }, '2026-12-09').failedRules[0]).toContain('2026-12-01')
  })
})
