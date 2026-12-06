import { createContext, useContext, useEffect, useState } from 'react'

const Ctx = createContext({ night: false, toggleNight: () => {} })
export const useTheme = () => useContext(Ctx)

export function ThemeProvider({ children }) {
  const [night, setNight] = useState(() => {
    try { return localStorage.getItem('sohasar_night') === '1' } catch { return false }
  })
  useEffect(() => {
    document.documentElement.dataset.theme = night ? 'dark' : 'light'
    try { localStorage.setItem('sohasar_night', night ? '1' : '0') } catch { /* ignore */ }
  }, [night])
  return <Ctx.Provider value={{ night, toggleNight: () => setNight((n) => !n) }}>{children}</Ctx.Provider>
}
