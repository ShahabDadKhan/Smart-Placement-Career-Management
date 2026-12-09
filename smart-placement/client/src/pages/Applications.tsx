import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { Banner, Button, Card, Field } from '../components/ui'
import { STATUS_LABEL, type Application } from '../types'

const STATUSES = ['applied', 'shortlisted', 'interview_scheduled', 'selected', 'rejected']

export function ApplicationsPage() {
  const { user } = useAuth()
  const [rows, setRows] = useState<Application[]>([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  function load() {
    api<{ applications: Application[] }>('/api/applications')
      .then((result) => setRows(result.applications))
      .catch((caught: Error) => setError(caught.message))
      .finally(() => setLoaded(true))
  }

  useEffect(load, [])

  async function update(id: number, status: string, packageLpa: string) {
    await api(`/api/applications/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, packageLpa: packageLpa ? Number(packageLpa) : null }),
    })
    setMessage('Status updated')
    load()
  }

  async function schedule(event: React.FormEvent<HTMLFormElement>, id: number) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    await api(`/api/applications/${id}/interview`, {
      method: 'POST',
      body: JSON.stringify({
        scheduledAt: form.get('scheduledAt'),
        mode: form.get('mode'),
        locationOrLink: form.get('locationOrLink'),
        notes: form.get('notes'),
      }),
    })
    setMessage('Interview saved')
    load()
  }

  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl">{user?.role === 'student' ? 'My applications' : 'Applications'}</h1>
      {message ? <Banner tone="ok">{message}</Banner> : null}
      {error ? <Banner>{error}</Banner> : null}
      {rows.map((row) => (
        <Card key={row.id}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl">{row.jobTitle}</h2>
              <p className="text-sm text-moss">
                {row.companyName}
                {user?.role !== 'student' ? ` · ${row.studentName} (${row.studentEmail})` : ''}
              </p>
              <p className="mt-1 text-sm font-semibold">{STATUS_LABEL[row.status] ?? row.status}</p>
              {row.match ? <p className="text-sm">Match {row.match.score} · {row.match.eligible ? 'eligible' : 'rules failed later'}</p> : null}
              {row.remark ? <p className="text-sm">{row.remark}</p> : null}
              {row.interview ? (
                <p className="text-sm text-moss">
                  Interview {new Date(row.interview.scheduledAt).toLocaleString()} · {row.interview.mode} · {row.interview.locationOrLink}
                </p>
              ) : null}
              {row.placement ? <p className="text-sm">Offer {row.placement.packageLpa ?? '—'} LPA · {row.placement.joiningStatus}</p> : null}
              {user?.role !== 'student' ? (
                <Link className="text-sm font-semibold text-pine" to={`/students/${row.studentId}`}>View profile</Link>
              ) : null}
            </div>
          </div>
          {user && user.role !== 'student' ? (
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <form
                className="flex flex-wrap items-end gap-2"
                onSubmit={(event) => {
                  event.preventDefault()
                  const form = new FormData(event.currentTarget)
                  void update(row.id, String(form.get('status')), String(form.get('packageLpa') ?? ''))
                }}
              >
                <Field label="Stage">
                  <select name="status" defaultValue={row.status}>
                    {STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABEL[status]}</option>)}
                  </select>
                </Field>
                <Field label="Package LPA">
                  <input name="packageLpa" type="number" step="0.1" defaultValue={row.placement?.packageLpa ?? ''} />
                </Field>
                <Button type="submit">Save stage</Button>
              </form>
              <form className="grid gap-2" onSubmit={(event) => void schedule(event, row.id)}>
                <Field label="Interview time"><input name="scheduledAt" type="datetime-local" required /></Field>
                <Field label="Mode">
                  <select name="mode" defaultValue="online"><option value="online">Online</option><option value="onsite">On site</option></select>
                </Field>
                <Field label="Link or room"><input name="locationOrLink" /></Field>
                <Field label="Notes"><input name="notes" /></Field>
                <Button type="submit" tone="ghost">Schedule interview</Button>
              </form>
            </div>
          ) : null}
        </Card>
      ))}
      {loaded && rows.length === 0 ? <p className="text-sm text-moss">No applications yet.</p> : null}
    </div>
  )
}
