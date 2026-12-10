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
        setError('Foydalanuvçi nomi 3–20 belgi bölsin: lotin harflari (a–z), raqamlar yoki pastki çiziq.')
        setBusy(false); return
      }
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { username: clean } } })
      setBusy(false)
      if (error) { console.error(error); setError('Röyxatdan ötib bölmadi. Email yoki foydalanuvçi nomi band bölişi mumkin.'); return }
      if (!data.session) { setNotice('Emailingizni tekşiring: tasdiqlaş havolasini bosing, söng kiring.'); return }
      navigate('/')
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      setBusy(false)
      if (error) { setError('Email yoki parol notöğri.'); return }
      navigate('/')
    }
  }

  return (
    <main className="wrap narrow">
      <h1>{mode === 'signup' ? 'Şohasarʼga qöşiling' : 'Şohasarʼga kiriş'}</h1>
      <form onSubmit={submit} className="form">
        {mode === 'signup' && (
          <label>Foydalanuvçi nomi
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
        <button className="btn" disabled={busy}>{busy ? 'Iltimos, kuting…' : mode === 'signup' ? 'Hisob yaratiş' : 'Kiriş'}</button>
      </form>
      <p className="muted">
        {mode === 'signup' ? 'Hisobingiz bormi?' : 'Yangimisiz?'}{' '}
        <button className="link" onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setError('') }}>
          {mode === 'signup' ? 'Kiriş' : 'Hisob yaratiş'}
        </button>
      </p>
    </main>
  )
}
