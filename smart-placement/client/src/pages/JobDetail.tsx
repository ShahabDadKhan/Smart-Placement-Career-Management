import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { MatchPanel } from '../components/MatchPanel'
import { Banner, Button, Card } from '../components/ui'
import type { JobDetail } from '../types'

export function JobDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [data, setData] = useState<JobDetail | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    api<JobDetail>(`/api/jobs/${id}`).then(setData).catch((caught: Error) => setError(caught.message))
  }, [id])

  async function apply() {
    setError('')
    try {
      await api(`/api/applications`, { method: 'POST', body: JSON.stringify({ jobId: Number(id) }) })
      setMessage('Application recorded.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not apply')
    }
  }

  if (error && !data) return <Banner>{error}</Banner>
  if (!data) return <p>Loading opening…</p>
  const { job, match } = data

  return (
    <div className="space-y-5">
      <Link className="text-sm font-semibold text-pine" to="/jobs">Back to openings</Link>
      <div>
        <h1 className="font-display text-4xl">{job.title}</h1>
        <p className="text-moss">{job.companyName}{job.location ? ` · ${job.location}` : ''}</p>
      </div>
      {message ? <Banner tone="ok">{message}</Banner> : null}
      {error ? <Banner>{error}</Banner> : null}
      <Card title="Role">
        <p className="whitespace-pre-wrap text-sm">{job.description || 'No description provided.'}</p>
        <ul className="mt-3 space-y-1 text-sm">
          <li>Programme: {job.requiredProgramme ?? 'Any'}</li>
          <li>Minimum CGPA: {job.minCgpa ?? 'None'}</li>
          <li>Batch: {job.batchYear ?? 'Any'}</li>
          <li>Deadline: {job.deadline ?? 'None'}</li>
          <li>Status: {job.isOpen ? 'Open' : 'Closed'}</li>
        </ul>
        <div className="mt-3 grid gap-3 md:grid-cols-2 text-sm">
          <div>
            <p className="font-semibold">Required</p>
            <p>{job.skills.filter((skill) => skill.kind === 'required').map((skill) => `${skill.name} (${skill.minProficiency}+)`).join(', ') || 'None'}</p>
          </div>
          <div>
            <p className="font-semibold">Preferred</p>
            <p>{job.skills.filter((skill) => skill.kind === 'preferred').map((skill) => skill.name).join(', ') || 'None'}</p>
          </div>
        </div>
        {user?.role === 'student' ? (
          <Button className="mt-4" disabled={!match?.eligible} onClick={() => void apply()}>
            {match?.eligible ? 'Apply' : 'Application closed until you are eligible'}
          </Button>
        ) : null}
      </Card>
      {match ? (
        <Card title="Explainable match">
          <MatchPanel match={match} />
        </Card>
      ) : (
        <p className="text-sm text-moss">Sign in as a student to see a personal match score. Officers can compare a student from the application list.</p>
      )}
    </div>
  )
}
