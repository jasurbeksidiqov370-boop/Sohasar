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
        setError('Foydalanuvchi nomi 3–20 belgi bo‘lsin: lotin harflari (a–z), raqamlar yoki pastki chiziq.')
        setBusy(false); return
      }
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { username: clean } } })
      setBusy(false)
      if (error) { console.error(error); setError('Ro‘yxatdan o‘tib bo‘lmadi. Email yoki foydalanuvchi nomi band bo‘lishi mumkin.'); return }
      if (!data.session) { setNotice('Emailingizni tekshiring: tasdiqlash havolasini bosing, so‘ng kiring.'); return }
      navigate('/')
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      setBusy(false)
      if (error) { setError('Email yoki parol noto‘g‘ri.'); return }
      navigate('/')
    }
  }

  return (
    <main className="wrap narrow">
      <h1>{mode === 'signup' ? 'Şohasarʼga qo‘shiling' : 'Şohasarʼga kirish'}</h1>
      <form onSubmit={submit} className="form">
        {mode === 'signup' && (
          <label>Foydalanuvchi nomi
            <input value={username} onChange={(e) => setUsername(e.target.value)} required autoComplete="username" />
          </label>
        )}
        <label>Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label>Parol
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        {notice && <p className="notice" role="status">{notice}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Iltimos, kuting…' : mode === 'signup' ? 'Hisob yaratish' : 'Kirish'}</button>
      </form>
      <p className="muted">
        {mode === 'signup' ? 'Hisobingiz bormi?' : 'Yangimisiz?'}{' '}
        <button className="link" onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setError('') }}>
          {mode === 'signup' ? 'Kirish' : 'Hisob yaratish'}
        </button>
      </p>
    </main>
  )
}
