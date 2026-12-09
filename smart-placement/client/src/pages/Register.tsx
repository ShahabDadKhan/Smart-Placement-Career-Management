import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { Banner, Button, Card, Field } from '../components/ui'
import type { User } from '../types'

export function RegisterPage() {
  const { user, setSession } = useAuth()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'student' | 'recruiter'>('student')
  const [companyName, setCompanyName] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  if (user) return <Navigate to="/" replace />

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setPending(true)
    setError('')
    try {
      const result = await api<{ token: string; user: User }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, password, role, companyName: companyName || undefined }),
      })
      setSession(result.token, result.user)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Registration failed')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <Card title="Create an account">
        <form className="space-y-3" onSubmit={submit}>
          {error ? <Banner>{error}</Banner> : null}
          <Field label="Full name">
            <input value={fullName} onChange={(event) => setFullName(event.target.value)} required />
          </Field>
          <Field label="Email">
            <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required />
          </Field>
          <Field label="Password">
            <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" minLength={8} required />
          </Field>
          <Field label="Role">
            <select value={role} onChange={(event) => setRole(event.target.value as 'student' | 'recruiter')}>
              <option value="student">Student</option>
              <option value="recruiter">Recruiter</option>
            </select>
          </Field>
          {role === 'recruiter' ? (
            <Field label="Company name">
              <input value={companyName} onChange={(event) => setCompanyName(event.target.value)} required />
            </Field>
          ) : null}
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? 'Creating…' : 'Create account'}
          </Button>
        </form>
        <p className="mt-4 text-sm">
          Already registered? <Link className="font-semibold text-pine" to="/login">Sign in</Link>
        </p>
        <p className="mt-2 text-sm text-moss">Placement officer accounts are created by the institution, not through this form.</p>
      </Card>
    </div>
  )
}
