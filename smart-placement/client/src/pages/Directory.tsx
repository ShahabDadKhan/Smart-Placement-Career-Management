import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { Banner, Button, Card, Field } from '../components/ui'
import type { Company, Drive, Profile } from '../types'

type StudentRow = {
  id: number
  fullName: string
  email: string
  programme: string | null
  department: string | null
  graduationYear: number | null
  cgpa: number | null
}

export function DirectoryPage() {
  const { user } = useAuth()
  if (user?.role === 'recruiter') return <CompanyEditor />
  if (user?.role === 'officer') return <OfficerDirectory />
  return <p>This section is for placement staff and recruiters.</p>
}

function OfficerDirectory() {
  const [students, setStudents] = useState<StudentRow[]>([])
  const [companies, setCompanies] = useState<Company[]>([])
  const [drives, setDrives] = useState<Drive[]>([])
  const [error, setError] = useState('')
  const [skillName, setSkillName] = useState('')

  function load() {
    Promise.all([
      api<{ students: StudentRow[] }>('/api/students'),
      api<{ companies: Company[] }>('/api/companies'),
      api<{ drives: Drive[] }>('/api/drives'),
    ]).then(([studentResult, companyResult, driveResult]) => {
      setStudents(studentResult.students)
      setCompanies(companyResult.companies)
      setDrives(driveResult.drives)
    }).catch((caught: Error) => setError(caught.message))
  }

  useEffect(load, [])

  return (
    <div className="space-y-5">
      <h1 className="font-display text-3xl">Students, companies, and drives</h1>
      {error ? <Banner>{error}</Banner> : null}
      <Card title="Students">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-moss">
              <th className="py-2">Name</th><th>Programme</th><th>Year</th><th>CGPA</th>
            </tr>
          </thead>
          <tbody>
            {students.map((student) => (
              <tr key={student.id} className="border-b border-line">
                <td className="py-2"><Link className="font-semibold text-pine" to={`/students/${student.id}`}>{student.fullName}</Link><div className="text-moss">{student.email}</div></td>
                <td>{student.programme}</td>
                <td>{student.graduationYear}</td>
                <td>{student.cgpa}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card title="Add a company">
        <form className="grid gap-3 md:grid-cols-3" onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          void api('/api/companies', { method: 'POST', body: JSON.stringify({ name: form.get('name'), website: form.get('website'), description: form.get('description') }) }).then(() => { event.currentTarget.reset(); load() })
        }}>
          <input name="name" placeholder="Name" required />
          <input name="website" placeholder="Website" />
          <input name="description" placeholder="Description" />
          <Button type="submit">Add company</Button>
        </form>
        <ul className="mt-3 text-sm">
          {companies.map((company) => <li key={company.id} className="border-b border-line py-1">{company.name} {company.recruiterName ? `· ${company.recruiterName}` : ''}</li>)}
        </ul>
      </Card>
      <Card title="Add a placement drive">
        <form className="grid gap-3 md:grid-cols-2" onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          void api('/api/drives', {
            method: 'POST',
            body: JSON.stringify({
              title: form.get('title'),
              companyId: Number(form.get('companyId')),
              description: form.get('description'),
              startDate: form.get('startDate') || null,
              endDate: form.get('endDate') || null,
            }),
          }).then(() => { event.currentTarget.reset(); load() })
        }}>
          <Field label="Title"><input name="title" required /></Field>
          <Field label="Company">
            <select name="companyId">{companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}</select>
          </Field>
          <Field label="Starts"><input name="startDate" type="date" /></Field>
          <Field label="Ends"><input name="endDate" type="date" /></Field>
          <div className="md:col-span-2"><Field label="Description"><textarea name="description" /></Field></div>
          <Button type="submit">Add drive</Button>
        </form>
        <ul className="mt-3 text-sm">
          {drives.map((drive) => <li key={drive.id} className="border-b border-line py-1">{drive.title} · {drive.companyName}</li>)}
        </ul>
      </Card>
      <Card title="Skill catalogue">
        <form className="flex gap-2" onSubmit={(event) => {
          event.preventDefault()
          void api('/api/skills', { method: 'POST', body: JSON.stringify({ name: skillName }) }).then(() => setSkillName(''))
        }}>
          <input value={skillName} onChange={(event) => setSkillName(event.target.value)} placeholder="New skill name" />
          <Button type="submit">Add skill</Button>
        </form>
      </Card>
    </div>
  )
}

function CompanyEditor() {
  const [company, setCompany] = useState<Company | null>(null)
  const [message, setMessage] = useState('')
  useEffect(() => {
    api<{ companies: Company[] }>('/api/companies').then((result) => setCompany(result.companies[0] ?? null))
  }, [])
  if (!company) return <p>Loading company…</p>
  return (
    <Card title="Company profile">
      {message ? <Banner tone="ok">{message}</Banner> : null}
      <form className="mt-3 grid gap-3" onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        void api(`/api/companies/${company.id}`, {
          method: 'PUT',
          body: JSON.stringify({ name: form.get('name'), website: form.get('website'), description: form.get('description') }),
        }).then(() => setMessage('Company profile saved'))
      }}>
        <Field label="Name"><input name="name" defaultValue={company.name} required /></Field>
        <Field label="Website"><input name="website" defaultValue={company.website} /></Field>
        <Field label="Description"><textarea name="description" defaultValue={company.description} /></Field>
        <Button type="submit">Save company</Button>
      </form>
    </Card>
  )
}

export function StudentViewPage() {
  const { id } = useParams()
  const [data, setData] = useState<Profile | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    api<Profile>(`/api/students/${id}`).then(setData).catch((caught: Error) => setError(caught.message))
  }, [id])
  if (error) return <Banner>{error}</Banner>
  if (!data?.profile) return <p>Loading student…</p>
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl">{data.user.fullName}</h1>
      <p className="text-sm text-moss">{data.user.email}</p>
      <Card title="Profile">
        <p>{data.profile.programme} · {data.profile.department} · batch {data.profile.graduationYear} · CGPA {data.profile.cgpa}</p>
        <p className="mt-2">{data.profile.summary}</p>
        <p className="mt-2 text-sm">Roles: {data.profile.preferredRoles || '—'} · Locations: {data.profile.preferredLocations || '—'}</p>
        <p className="mt-2 text-sm">{data.profile.careerPreferences}</p>
      </Card>
      <Card title="Skills">
        <p className="text-sm">{data.skills.map((skill) => `${skill.name} ${skill.proficiency}/5`).join(', ') || 'None'}</p>
      </Card>
      <Card title="Projects">
        {data.projects.map((project) => <p key={project.id} className="text-sm"><span className="font-semibold">{project.title}.</span> {project.description}</p>)}
      </Card>
      <Card title="Certifications">
        <p className="text-sm">{data.certifications.map((item) => `${item.name} (${item.skillName ?? 'general'})`).join(', ') || 'None'}</p>
      </Card>
    </div>
  )
}
