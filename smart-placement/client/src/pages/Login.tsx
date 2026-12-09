import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { Banner, Button, Card, Field } from '../components/ui'
import type { User } from '../types'

export function LoginPage() {
  const { user, setSession } = useAuth()
  const [email, setEmail] = useState('aisha@spcms.test')
  const [password, setPassword] = useState('Student@123')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  if (user) return <Navigate to="/" replace />

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setPending(true)
    setError('')
    try {
      const result = await api<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      setSession(result.token, result.user)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Login failed')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="mx-auto grid min-h-screen max-w-5xl items-center gap-8 px-4 py-10 md:grid-cols-2">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-pine">Jamia Hamdard · MCA project</p>
        <h1 className="mt-2 font-display text-4xl text-ink md:text-5xl">Smart Placement & Career Management System</h1>
        <p className="mt-4 text-lg text-moss">
          One record for student profiles, company openings, eligibility, applications, interviews, and placement outcomes,
          with an explainable match score and skill-gap advice.
        </p>
      </div>
      <Card title="Sign in">
        <form className="space-y-3" onSubmit={submit}>
          {error ? <Banner>{error}</Banner> : null}
          <Field label="Email">
            <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required />
          </Field>
          <Field label="Password">
            <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" required />
          </Field>
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
        <p className="mt-4 text-sm">
          New student or recruiter? <Link className="font-semibold text-pine" to="/register">Create an account</Link>
        </p>
        <details className="mt-4 text-sm text-moss">
          <summary className="cursor-pointer font-semibold text-ink">Demonstration accounts</summary>
          <ul className="mt-2 space-y-1">
            <li>Student: aisha@spcms.test / Student@123</li>
            <li>Officer: officer@spcms.test / Officer@123</li>
            <li>Recruiter: rina@novatech.test / Recruiter@123</li>
          </ul>
        </details>
      </Card>
    </div>
  )
}
