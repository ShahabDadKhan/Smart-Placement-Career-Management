import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { Card } from '../components/ui'
import { STATUS_LABEL, type Analytics, type Application, type JobSummary, type Profile } from '../types'

export function DashboardPage() {
  const { user } = useAuth()
  if (!user) return null
  if (user.role === 'officer') return <OfficerDashboard />
  if (user.role === 'recruiter') return <RecruiterDashboard />
  return <StudentDashboard />
}

function StudentDashboard() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [jobs, setJobs] = useState<JobSummary[]>([])
  const [applications, setApplications] = useState<Application[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      api<Profile>('/api/me/profile'),
      api<{ jobs: JobSummary[] }>('/api/jobs'),
      api<{ applications: Application[] }>('/api/applications'),
    ])
      .then(([nextProfile, nextJobs, nextApplications]) => {
        setProfile(nextProfile)
        setJobs(nextJobs.jobs)
        setApplications(nextApplications.applications)
      })
      .catch((caught: Error) => setError(caught.message))
  }, [])

  const checks = [
    Boolean(profile?.profile?.programme),
    profile?.profile?.cgpa != null,
    Boolean(profile?.profile?.summary),
    (profile?.skills.length ?? 0) >= 3,
    (profile?.projects.length ?? 0) >= 1,
    Boolean(profile?.profile?.preferredRoles),
  ]
  const complete = Math.round((checks.filter(Boolean).length / checks.length) * 100)
  const ranked = [...jobs].filter((job) => job.match?.eligible).sort((a, b) => (b.match?.score ?? 0) - (a.match?.score ?? 0)).slice(0, 3)

  return (
    <>
      <h1 className="font-display text-3xl">Your placement desk</h1>
      {error ? <p className="text-sm text-clay">{error}</p> : null}
      <div className="grid gap-4 md:grid-cols-3">
        <Card title="Profile">
          <p className="font-display text-4xl">{complete}%</p>
          <p className="text-sm text-moss">Programme, CGPA, summary, three skills, a project, and a preferred role.</p>
          <Link className="mt-3 inline-block text-sm font-semibold text-pine" to="/profile">Update profile</Link>
        </Card>
        <Card title="Applications">
          <p className="font-display text-4xl">{applications.length}</p>
          <p className="text-sm text-moss">{applications.filter((item) => item.status === 'selected').length} selected</p>
        </Card>
        <Card title="Eligible openings">
          <p className="font-display text-4xl">{jobs.filter((job) => job.match?.eligible).length}</p>
          <Link className="mt-3 inline-block text-sm font-semibold text-pine" to="/jobs">Review opportunities</Link>
        </Card>
      </div>
      <Card title="Strongest current matches">
        {ranked.length === 0 ? <p className="text-sm text-moss">Complete your profile to see eligible matches.</p> : null}
        <ul className="space-y-2">
          {ranked.map((job) => (
            <li key={job.id} className="flex items-center justify-between gap-3 border-b border-line py-2 text-sm last:border-0">
              <span>
                <span className="font-semibold">{job.title}</span>
                <span className="text-moss"> · {job.companyName}</span>
              </span>
              <Link className="font-semibold text-pine" to={`/jobs/${job.id}`}>{job.match?.score}</Link>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}

function OfficerDashboard() {
  const [data, setData] = useState<Analytics | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    api<Analytics>('/api/analytics').then(setData).catch((caught: Error) => setError(caught.message))
  }, [])
  if (error) return <p className="text-sm text-clay">{error}</p>
  if (!data) return <p>Loading placement figures…</p>
  const stats = [
    ['Students', data.students],
    ['With a profile', data.studentsWithProfile],
    ['Eligible for an open role', data.eligibleStudents],
    ['Open jobs', data.openJobs],
    ['Applications', data.applications],
    ['Placements', data.placements],
    ['Placement rate', `${data.placementRate}%`],
    ['Companies', data.companies],
  ]
  return (
    <>
      <h1 className="font-display text-3xl">Placement overview</h1>
      <p className="text-sm text-moss">Placement rate is placed students divided by registered students.</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <Card key={String(label)}>
            <p className="text-sm text-moss">{label}</p>
            <p className="font-display text-3xl">{value}</p>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Applications by stage">
          <ul className="space-y-1 text-sm">
            {data.byStatus.map((item) => (
              <li key={item.status} className="flex justify-between border-b border-line py-1">
                <span>{STATUS_LABEL[item.status] ?? item.status}</span>
                <span>{item.count}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Skills most often required">
          <ul className="space-y-1 text-sm">
            {data.skillsDemand.map((item) => (
              <li key={item.skill} className="flex justify-between border-b border-line py-1">
                <span>{item.skill}</span>
                <span>{item.jobs} jobs</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <Card title="Outcomes by company">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-moss">
              <th className="py-2">Company</th>
              <th>Applications</th>
              <th>Selected</th>
            </tr>
          </thead>
          <tbody>
            {data.companyOutcomes.map((item) => (
              <tr key={item.company} className="border-b border-line">
                <td className="py-2">{item.company}</td>
                <td>{item.applications}</td>
                <td>{item.selected}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  )
}

function RecruiterDashboard() {
  const [applications, setApplications] = useState<Application[]>([])
  const [company, setCompany] = useState('')
  useEffect(() => {
    api<{ applications: Application[] }>('/api/applications').then((result) => setApplications(result.applications))
    api<{ companies: { name: string }[] }>('/api/companies').then((result) => setCompany(result.companies[0]?.name ?? ''))
  }, [])
  return (
    <>
      <h1 className="font-display text-3xl">{company || 'Recruiter desk'}</h1>
      <div className="grid gap-4 md:grid-cols-3">
        <Card title="Candidates"><p className="font-display text-4xl">{applications.length}</p></Card>
        <Card title="Shortlisted"><p className="font-display text-4xl">{applications.filter((item) => item.status === 'shortlisted').length}</p></Card>
        <Card title="Selected"><p className="font-display text-4xl">{applications.filter((item) => item.status === 'selected').length}</p></Card>
      </div>
      <Card title="Latest applications">
        <ul className="space-y-2 text-sm">
          {applications.slice(0, 5).map((item) => (
            <li key={item.id} className="flex justify-between border-b border-line py-2">
              <span>{item.studentName} · {item.jobTitle}</span>
              <span>{STATUS_LABEL[item.status]}</span>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}
