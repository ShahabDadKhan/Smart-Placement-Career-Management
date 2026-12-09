import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { Banner, Button, Card, Field } from '../components/ui'
import type { Company, Drive, JobSummary, Skill } from '../types'

export function JobsPage() {
  const { user } = useAuth()
  const [jobs, setJobs] = useState<JobSummary[]>([])
  const [skills, setSkills] = useState<Skill[]>([])
  const [companies, setCompanies] = useState<Company[]>([])
  const [drives, setDrives] = useState<Drive[]>([])
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')

  function load() {
    api<{ jobs: JobSummary[] }>('/api/jobs').then((result) => setJobs(result.jobs)).catch((caught: Error) => setError(caught.message))
  }

  useEffect(() => {
    load()
    if (user?.role !== 'student') {
      api<{ skills: Skill[] }>('/api/skills').then((result) => setSkills(result.skills))
      api<{ companies: Company[] }>('/api/companies').then((result) => setCompanies(result.companies))
      api<{ drives: Drive[] }>('/api/drives').then((result) => setDrives(result.drives))
    }
  }, [user?.role])

  const shown = jobs.filter((job) => `${job.title} ${job.companyName}`.toLowerCase().includes(query.toLowerCase()))

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-3xl">{user?.role === 'student' ? 'Opportunities' : 'Openings'}</h1>
        <input className="max-w-xs" placeholder="Search title or company" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      {error ? <Banner>{error}</Banner> : null}
      <div className="grid gap-3">
        {shown.map((job) => (
          <Link key={job.id} to={`/jobs/${job.id}`} className="rounded-xl border border-line bg-card p-4 shadow-sm hover:border-pine">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl">{job.title}</h2>
                <p className="text-sm text-moss">{job.companyName}{job.location ? ` · ${job.location}` : ''}{job.driveTitle ? ` · ${job.driveTitle}` : ''}</p>
                <p className="mt-1 text-sm">
                  {job.requiredProgramme ?? 'Any programme'}
                  {job.minCgpa != null ? ` · CGPA ${job.minCgpa}+` : ''}
                  {job.batchYear ? ` · batch ${job.batchYear}` : ''}
                  {!job.isOpen ? ' · closed' : ''}
                </p>
              </div>
              {job.match ? (
                <div className="text-right">
                  <p className="font-display text-3xl">{job.match.score}</p>
                  <p className={`text-sm font-semibold ${job.match.eligible ? 'text-pine' : 'text-clay'}`}>
                    {job.match.eligible ? 'Eligible' : 'Not eligible'}
                  </p>
                </div>
              ) : null}
            </div>
          </Link>
        ))}
      </div>
      {user && user.role !== 'student' ? (
        <JobForm
          companies={companies}
          drives={drives}
          skills={skills}
          lockedCompanyId={user.role === 'recruiter' ? companies[0]?.id : undefined}
          onCreated={() => {
            setError('')
            load()
          }}
        />
      ) : null}
    </div>
  )
}

export function JobForm({
  companies,
  drives,
  skills,
  lockedCompanyId,
  onCreated,
}: {
  companies: Company[]
  drives: Drive[]
  skills: Skill[]
  lockedCompanyId?: number
  onCreated: () => void
}) {
  const [companyId, setCompanyId] = useState(lockedCompanyId ?? companies[0]?.id ?? 0)
  const [required, setRequired] = useState<number[]>([])
  const [preferred, setPreferred] = useState<number[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (lockedCompanyId) setCompanyId(lockedCompanyId)
    else if (!companyId && companies[0]) setCompanyId(companies[0].id)
  }, [lockedCompanyId, companies, companyId])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const min = String(form.get('minCgpa') ?? '')
    const year = String(form.get('batchYear') ?? '')
    try {
      await api('/api/jobs', {
        method: 'POST',
        body: JSON.stringify({
          companyId: Number(form.get('companyId')),
          driveId: form.get('driveId') ? Number(form.get('driveId')) : null,
          title: form.get('title'),
          description: form.get('description'),
          location: form.get('location'),
          minCgpa: min ? Number(min) : null,
          requiredProgramme: form.get('requiredProgramme') || null,
          batchYear: year ? Number(year) : null,
          openings: Number(form.get('openings') || 1),
          deadline: form.get('deadline') || null,
          isOpen: true,
          requiredSkills: required.map((skillId) => ({ skillId, minProficiency: 3 })),
          preferredSkills: preferred.map((skillId) => ({ skillId, minProficiency: 3 })),
        }),
      })
      setRequired([])
      setPreferred([])
      setError('')
      event.currentTarget.reset()
      onCreated()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not create the opening')
    }
  }

  function toggle(list: number[], setList: (ids: number[]) => void, id: number) {
    setList(list.includes(id) ? list.filter((item) => item !== id) : [...list, id])
  }

  const companyDrives = drives.filter((drive) => drive.companyId === Number(companyId))

  return (
    <Card title="Create an opening">
      <form className="grid gap-3 md:grid-cols-2" onSubmit={(event) => void submit(event)}>
        {error ? <div className="md:col-span-2"><Banner>{error}</Banner></div> : null}
        <Field label="Title"><input name="title" required /></Field>
        <Field label="Location"><input name="location" /></Field>
        <Field label="Company">
          <select name="companyId" value={companyId} onChange={(event) => setCompanyId(Number(event.target.value))}>
            {companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}
          </select>
        </Field>
        <Field label="Drive">
          <select name="driveId" defaultValue="">
            <option value="">None</option>
            {companyDrives.map((drive) => <option key={drive.id} value={drive.id}>{drive.title}</option>)}
          </select>
        </Field>
        <Field label="Minimum CGPA"><input name="minCgpa" type="number" min="0" max="10" step="0.1" /></Field>
        <Field label="Programme"><input name="requiredProgramme" placeholder="MCA" /></Field>
        <Field label="Batch year"><input name="batchYear" type="number" /></Field>
        <Field label="Openings"><input name="openings" type="number" min="1" defaultValue={1} /></Field>
        <Field label="Deadline"><input name="deadline" type="date" /></Field>
        <div className="md:col-span-2">
          <Field label="Description"><textarea name="description" /></Field>
        </div>
        <SkillChecks label="Required skills" skills={skills} selected={required} onToggle={(id) => toggle(required, setRequired, id)} />
        <SkillChecks label="Preferred skills" skills={skills} selected={preferred} onToggle={(id) => toggle(preferred, setPreferred, id)} />
        <Button type="submit">Publish opening</Button>
      </form>
    </Card>
  )
}

function SkillChecks({ label, skills, selected, onToggle }: { label: string; skills: Skill[]; selected: number[]; onToggle: (id: number) => void }) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-semibold">{label}</legend>
      <div className="grid max-h-40 gap-1 overflow-auto">
        {skills.map((skill) => (
          <label key={skill.id} className="flex items-center gap-2 text-sm">
            <input className="w-auto" type="checkbox" checked={selected.includes(skill.id)} onChange={() => onToggle(skill.id)} />
            {skill.name}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
