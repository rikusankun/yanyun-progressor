import { useState } from 'react'
import { api } from './api.js'

export default function Login({ onAuthed }) {
  const [mode, setMode] = useState('login') // login | register
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setErr('')
    if (mode === 'register' && password !== confirm) {
      setErr('两次输入的密码不一致')
      return
    }
    setBusy(true)
    try {
      const data =
        mode === 'login'
          ? await api.login(username.trim(), password)
          : await api.register(username.trim(), password)
      onAuthed({ token: data.token, user: data.user, profile: data.profile })
    } catch (e2) {
      setErr(e2.message)
    } finally {
      setBusy(false)
    }
  }

  const switchMode = (m) => {
    setMode(m)
    setErr('')
    setConfirm('')
  }

  return (
    <div className="auth-shell">
      <div className="auth-bg" aria-hidden="true" />
      <div className="auth-card">
        <div className="auth-brand">
          <div className="seal">燕</div>
          <h1>燕云 · 实心提升器</h1>
          <p className="sub">从当前造诣到目标鹅力，一条不注水的路线。</p>
          <ul className="brand-points">
            <li>造诣只是门槛，实心才进得了队</li>
            <li>按流派给顺序，不给你一堆无用清单</li>
            <li>进度存云端，换设备也能接着做</li>
          </ul>
        </div>

        <form className="auth-form" onSubmit={submit}>
          <div className="tabs">
            <button type="button" className={mode === 'login' ? 'on' : ''} onClick={() => switchMode('login')}>
              登录
            </button>
            <button type="button" className={mode === 'register' ? 'on' : ''} onClick={() => switchMode('register')}>
              注册
            </button>
          </div>

          <label>
            账号
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="3-20 位，中文 / 字母 / 数字"
              autoComplete="username"
              maxLength={20}
            />
          </label>

          <label>
            密码
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="至少 6 位"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              maxLength={64}
            />
          </label>

          {mode === 'register' && (
            <label>
              确认密码
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="再输一次"
                autoComplete="new-password"
                maxLength={64}
              />
            </label>
          )}

          {err && <div className="err">{err}</div>}

          <button className="primary" type="submit" disabled={busy}>
            {busy ? '处理中…' : mode === 'login' ? '进入提升器' : '创建账号并进入'}
          </button>

          <p className="foot">账号仅用于保存你的角色进度，无手机号、无第三方登录绑定。</p>
        </form>
      </div>
    </div>
  )
}
