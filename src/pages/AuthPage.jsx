import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../supabase'

export default function AuthPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [mode, setMode] = useState(params.get('mode') === 'signup' ? 'signup' : 'login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError(''); setNotice(''); setBusy(true)
    if (mode === 'signup') {
      const clean = username.trim().toLowerCase()
      if (!/^[a-z0-9_]{3,20}$/.test(clean)) {
        setError('Username must be 3–20 characters: letters a–z, numbers, or underscore.')
        setBusy(false); return
      }
      const { data, error } = await supabase.auth.signUp({
        email, password, options: { data: { username: clean } },
      })
      setBusy(false)
      if (error) { setError(error.message); return }
      if (!data.session) { setNotice('Check your email to confirm your account, then log in.'); return }
      navigate('/')
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      setBusy(false)
      if (error) { setError('Email or password is incorrect.'); return }
      navigate('/')
    }
  }

  return (
    <main className="page narrow">
      <h1>{mode === 'signup' ? 'Join Şohasar' : 'Log in to Şohasar'}</h1>
      <form onSubmit={submit} className="form">
        {mode === 'signup' && (
          <label>Username
            <input value={username} onChange={(e) => setUsername(e.target.value)} required autoComplete="username" />
          </label>
        )}
        <label>Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label>Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        {notice && <p className="notice" role="status">{notice}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Log in'}</button>
      </form>
      <p className="muted">
        {mode === 'signup' ? 'Already have an account?' : 'New here?'}{' '}
        <button className="link" onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setError('') }}>
          {mode === 'signup' ? 'Log in' : 'Create an account'}
        </button>
      </p>
    </main>
  )
}
