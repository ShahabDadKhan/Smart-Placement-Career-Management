import { useEffect, useState } from 'react'
import { api } from '../api'
import { Banner, Button, Card, Field } from '../components/ui'
import type { Profile, Skill } from '../types'

export function ProfilePage() {
  const [data, setData] = useState<Profile | null>(null)
  const [catalogue, setCatalogue] = useState<Skill[]>([])
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function reload() {
    const [profile, skills] = await Promise.all([api<Profile>('/api/me/profile'), api<{ skills: Skill[] }>('/api/skills')])
    setData(profile)
    setCatalogue(skills.skills)
  }

  useEffect(() => {
    reload().catch((caught: Error) => setError(caught.message))
  }, [])

  if (!data?.profile) return <p>{error || 'Loading profile…'}</p>
  const profile = data.profile

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const cgpa = String(form.get('cgpa') ?? '')
    const year = String(form.get('graduationYear') ?? '')
    try {
      const next = await api<Profile>('/api/me/profile', {
        method: 'PUT',
        body: JSON.stringify({
          programme: form.get('programme'),
          department: form.get('department'),
          graduationYear: year ? Number(year) : null,
          cgpa: cgpa ? Number(cgpa) : null,
          phone: form.get('phone'),
          summary: form.get('summary'),
          resumeHeadline: form.get('resumeHeadline'),
          preferredRoles: form.get('preferredRoles'),
          preferredLocations: form.get('preferredLocations'),
          careerPreferences: form.get('careerPreferences'),
        }),
      })
      setData(next)
      setMessage('Profile saved')
      setError('')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Save failed')
    }
  }

  async function saveSkills(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const skillId = Number(form.get('skillId'))
    const proficiency = Number(form.get('proficiency'))
    const skills = [...data!.skills.filter((skill) => skill.skillId !== skillId), { skillId, proficiency }]
    const next = await api<Profile>('/api/me/skills', { method: 'PUT', body: JSON.stringify({ skills }) })
    setData(next)
  }

  async function removeSkill(skillId: number) {
    const skills = data!.skills.filter((skill) => skill.skillId !== skillId)
    setData(await api<Profile>('/api/me/skills', { method: 'PUT', body: JSON.stringify({ skills }) }))
  }

  async function addProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const skillIds = form.getAll('skillIds').map(Number)
    setData(
      await api<Profile>('/api/me/projects', {
        method: 'POST',
        body: JSON.stringify({ title: form.get('title'), description: form.get('description'), skillIds }),
      }),
    )
    event.currentTarget.reset()
  }

  async function addCertification(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const skillId = Number(form.get('skillId'))
    setData(
      await api<Profile>('/api/me/certifications', {
        method: 'POST',
        body: JSON.stringify({
          name: form.get('name'),
          issuer: form.get('issuer'),
          skillId: skillId || null,
        }),
      }),
    )
    event.currentTarget.reset()
  }

  async function uploadResume(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setData(await api<Profile>('/api/me/resume', { method: 'POST', body: form }))
    setMessage('Resume uploaded')
  }

  return (
    <div className="space-y-5">
      <h1 className="font-display text-3xl">Career profile</h1>
      {message ? <Banner tone="ok">{message}</Banner> : null}
      {error ? <Banner>{error}</Banner> : null}
      <Card title="Academic record and preferences">
        <form className="grid gap-3 md:grid-cols-2" onSubmit={saveProfile}>
          <Field label="Programme"><input name="programme" defaultValue={profile.programme} /></Field>
          <Field label="Department"><input name="department" defaultValue={profile.department} /></Field>
          <Field label="Graduation year"><input name="graduationYear" type="number" defaultValue={profile.graduationYear ?? ''} /></Field>
          <Field label="CGPA out of 10"><input name="cgpa" type="number" step="0.01" min="0" max="10" defaultValue={profile.cgpa ?? ''} /></Field>
          <Field label="Phone"><input name="phone" defaultValue={profile.phone} /></Field>
          <Field label="Resume headline"><input name="resumeHeadline" defaultValue={profile.resumeHeadline} /></Field>
          <Field label="Preferred roles"><input name="preferredRoles" defaultValue={profile.preferredRoles} /></Field>
          <Field label="Preferred locations"><input name="preferredLocations" defaultValue={profile.preferredLocations} /></Field>
          <div className="md:col-span-2">
            <Field label="Summary"><textarea name="summary" defaultValue={profile.summary} /></Field>
          </div>
          <div className="md:col-span-2">
            <Field label="Career preferences"><textarea name="careerPreferences" defaultValue={profile.careerPreferences} /></Field>
          </div>
          <Button type="submit">Save profile</Button>
        </form>
      </Card>
      <Card title="Skills">
        <ul className="mb-3 space-y-1 text-sm">
          {data.skills.map((skill) => (
            <li key={skill.skillId} className="flex items-center justify-between border-b border-line py-1">
              <span>{skill.name} · {skill.proficiency}/5</span>
              <button className="text-clay" type="button" onClick={() => void removeSkill(skill.skillId)}>Remove</button>
            </li>
          ))}
        </ul>
        <form className="grid gap-3 md:grid-cols-[1fr_140px_auto]" onSubmit={(event) => void saveSkills(event)}>
          <select name="skillId" required>
            {catalogue.map((skill) => <option key={skill.id} value={skill.id}>{skill.name}</option>)}
          </select>
          <input name="proficiency" type="number" min="1" max="5" defaultValue={3} required />
          <Button type="submit">Add skill</Button>
        </form>
      </Card>
      <Card title="Projects">
        <ul className="mb-3 space-y-2 text-sm">
          {data.projects.map((project) => (
            <li key={project.id} className="border-b border-line py-2">
              <div className="flex justify-between gap-3">
                <span className="font-semibold">{project.title}</span>
                <button className="text-clay" type="button" onClick={() => void api<Profile>(`/api/me/projects/${project.id}`, { method: 'DELETE' }).then(setData)}>Delete</button>
              </div>
              <p>{project.description}</p>
              <p className="text-moss">{project.skills.map((skill) => skill.name).join(', ')}</p>
            </li>
          ))}
        </ul>
        <form className="grid gap-3" onSubmit={(event) => void addProject(event)}>
          <Field label="Title"><input name="title" required /></Field>
          <Field label="Description"><textarea name="description" /></Field>
          <fieldset>
            <legend className="mb-1 text-sm font-semibold">Skills evidenced</legend>
            <div className="grid gap-1 sm:grid-cols-2">
              {catalogue.map((skill) => (
                <label key={skill.id} className="flex items-center gap-2 text-sm">
                  <input className="w-auto" type="checkbox" name="skillIds" value={skill.id} /> {skill.name}
                </label>
              ))}
            </div>
          </fieldset>
          <Button type="submit">Add project</Button>
        </form>
      </Card>
      <Card title="Certifications">
        <ul className="mb-3 space-y-1 text-sm">
          {data.certifications.map((item) => (
            <li key={item.id} className="flex justify-between border-b border-line py-1">
              <span>{item.name} · {item.issuer} {item.skillName ? `· ${item.skillName}` : ''}</span>
              <button className="text-clay" type="button" onClick={() => void api<Profile>(`/api/me/certifications/${item.id}`, { method: 'DELETE' }).then(setData)}>Delete</button>
            </li>
          ))}
        </ul>
        <form className="grid gap-3 md:grid-cols-3" onSubmit={(event) => void addCertification(event)}>
          <input name="name" placeholder="Name" required />
          <input name="issuer" placeholder="Issuer" />
          <select name="skillId">
            <option value="">Related skill</option>
            {catalogue.map((skill) => <option key={skill.id} value={skill.id}>{skill.name}</option>)}
          </select>
          <Button type="submit">Add certification</Button>
        </form>
      </Card>
      <Card title="Resume file">
        <p className="mb-3 text-sm text-moss">{profile.resumeFileName ?? 'No file uploaded yet. PDF, DOC, or DOCX, up to 2 MB.'}</p>
        <form className="flex flex-wrap items-center gap-3" onSubmit={(event) => void uploadResume(event)}>
          <input name="file" type="file" accept=".pdf,.doc,.docx" required className="max-w-full" />
          <Button type="submit">Upload</Button>
        </form>
      </Card>
    </div>
  )
}
