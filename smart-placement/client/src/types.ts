export type Role = 'student' | 'officer' | 'recruiter'

export type User = { id: number; email: string; role: Role; fullName: string }

export type Skill = { id: number; name: string }

export type Factor = { key: string; label: string; weight: number; earned: number; detail: string }

export type SkillGap = {
  skill: string
  studentProficiency: number
  requiredProficiency: number
  status: 'missing' | 'below_threshold'
  advice: string
}

export type Match = { eligible: boolean; failedRules: string[]; score: number; factors: Factor[]; skillGaps: SkillGap[] }

export type JobSkill = { name: string; kind: 'required' | 'preferred'; minProficiency: number }

export type JobSummary = {
  id: number
  title: string
  companyId: number
  companyName: string
  driveId: number | null
  driveTitle: string | null
  location: string
  minCgpa: number | null
  requiredProgramme: string | null
  batchYear: number | null
  openings: number
  deadline: string | null
  isOpen: boolean
  skills: JobSkill[]
  match: Match | null
}

export type JobDetail = {
  job: Omit<JobSummary, 'match'> & { description: string }
  match: Match | null
}

export type Profile = {
  user: User
  profile: {
    programme: string
    department: string
    graduationYear: number | null
    cgpa: number | null
    phone: string
    summary: string
    resumeHeadline: string
    resumeFileName: string | null
    preferredRoles: string
    preferredLocations: string
    careerPreferences: string
  } | null
  skills: { skillId: number; name: string; proficiency: number }[]
  projects: { id: number; title: string; description: string; skills: { skillId: number; name: string }[] }[]
  certifications: { id: number; name: string; issuer: string; skillId: number | null; skillName: string | null }[]
}

export type Application = {
  id: number
  jobId: number
  studentId: number
  status: string
  remark: string
  appliedAt: string
  jobTitle: string
  companyName: string
  studentName: string
  studentEmail: string
  interview: { scheduledAt: string; mode: string; locationOrLink: string; notes: string } | null
  placement: { packageLpa: number | null; joiningStatus: string } | null
  match: Match | null
}

export type Analytics = {
  students: number
  studentsWithProfile: number
  eligibleStudents: number
  companies: number
  openJobs: number
  applications: number
  placements: number
  placementRate: number
  byStatus: { status: string; count: number }[]
  skillsDemand: { skill: string; jobs: number }[]
  companyOutcomes: { company: string; applications: number; selected: number }[]
  roleOutcomes: { company: string; role: string; applications: number; selected: number }[]
}

export type Company = {
  id: number
  name: string
  website: string
  description: string
  recruiterUserId: number | null
  recruiterName: string | null
}

export type Drive = {
  id: number
  title: string
  companyId: number
  companyName: string
  description: string
  startDate: string | null
  endDate: string | null
}

export const STATUS_LABEL: Record<string, string> = {
  applied: 'Applied',
  shortlisted: 'Shortlisted',
  interview_scheduled: 'Interview scheduled',
  selected: 'Selected',
  rejected: 'Rejected',
}
