import { FormEvent, useState } from 'react'
import { ChevronRight, GraduationCap } from 'lucide-react'
import { api, ApiError, Session } from '../api'

export function AuthScreen({ onAuthenticated }: { onAuthenticated: (session: Session) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError('')
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email')).trim().toLowerCase()
    try {
      const result =
        mode === 'login'
          ? await api.login(email, String(data.get('password')))
          : await api.register({
              firstName: String(data.get('firstName')),
              lastName: String(data.get('lastName')),
              email,
              password: String(data.get('password')),
            })
      onAuthenticated(result)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'The server is unavailable.')
    } finally {
      setLoading(false)
    }
  }
  return (
    <div className="auth-page">
      <section className="auth-intro">
        <div className="brand auth-brand">
          <span className="brand-mark">
            <GraduationCap size={24} />
          </span>
          <strong>UniHub</strong>
        </div>
        <div>
          <p className="eyebrow">Built for student life</p>
          <h1>
            University life,
            <br />
            organised.
          </h1>
          <p>Your courses, assignments and deadlines, without jumping between platforms.</p>
        </div>
        <div className="term-line">
          <span>Academic year</span>
          <strong>2025–2026</strong>
        </div>
      </section>
      <section className="auth-panel">
        <div className="auth-box">
          <div className="segmented">
            <button className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>
              Sign in
            </button>
            <button className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>
              Create account
            </button>
          </div>
          <div className="form-heading">
            <h2>{mode === 'login' ? 'Sign in' : 'Create account'}</h2>
            <p>
              {mode === 'login'
                ? 'Enter your account details.'
                : 'Use the email address provided by your university.'}
            </p>
          </div>
          <form onSubmit={submit}>
            {mode === 'register' && (
              <div className="field-row">
                <label>
                  First name
                  <input name="firstName" required maxLength={80} />
                </label>
                <label>
                  Last name
                  <input name="lastName" required maxLength={80} />
                </label>
              </div>
            )}
            <label>
              Institutional email
              <input
                name="email"
                type="email"
                placeholder="name@university.edu"
                required
                autoComplete="email"
              />
              {mode === 'register' && (
                <span className="field-hint">
                  Use your university email address (for example name@student.utcluj.ro).
                </span>
              )}
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                minLength={8}
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
            </label>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button className="primary-button" disabled={loading}>
              {loading ? 'Loading…' : mode === 'login' ? 'Sign in' : 'Create account'}
              <ChevronRight size={18} />
            </button>
          </form>
        </div>
      </section>
    </div>
  )
}
