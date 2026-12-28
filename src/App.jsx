import { useEffect, useState } from 'react'
import { api, getToken, setToken } from './api.js'
import Login from './Login.jsx'
import Dashboard from './Dashboard.jsx'

export default function App() {
  const [booting, setBooting] = useState(true)
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    let alive = true
    ;(async () => {
      if (!getToken()) {
        setBooting(false)
        return
      }
      try {
        const data = await api.me()
        if (!alive) return
        setUser(data.user)
        setProfile(data.profile)
      } catch {
        setToken('')
      } finally {
        if (alive) setBooting(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [])

  const onAuthed = ({ token, user, profile }) => {
    setToken(token)
    setUser(user)
    setProfile(profile)
  }

  const logout = () => {
    setToken('')
    setUser(null)
    setProfile(null)
  }

  if (booting) {
    return (
      <div className="boot">
        <div className="boot-mark">燕</div>
        <p>正在载入…</p>
      </div>
    )
  }

  if (!user) return <Login onAuthed={onAuthed} />

  return <Dashboard user={user} profile={profile} onLogout={logout} onProfile={setProfile} />
}
