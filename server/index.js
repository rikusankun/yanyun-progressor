import express from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { db, getProfile, saveProfile } from './db.js'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const PORT = Number(process.env.PORT || 3001)

/* ---------- 签名密钥：首次启动生成一次并落盘 ---------- */
const dataDir = join(here, 'data')
mkdirSync(dataDir, { recursive: true })
const secretFile = join(dataDir, '.jwt-secret')
if (!existsSync(secretFile)) writeFileSync(secretFile, randomBytes(48).toString('hex'))
const JWT_SECRET = process.env.JWT_SECRET || readFileSync(secretFile, 'utf8').trim()

const app = express()
app.use(express.json({ limit: '64kb' }))

/* ---------- 工具 ---------- */
const ok = (res, data) => res.json({ ok: true, data })
const fail = (res, code, error) => res.status(code).json({ ok: false, error })

const sign = (user) =>
  jwt.sign({ uid: user.id, name: user.username }, JWT_SECRET, { expiresIn: '7d' })

function auth(req, res, next) {
  const h = req.headers.authorization || ''
  const token = h.startsWith('Bearer ') ? h.slice(7) : ''
  if (!token) return fail(res, 401, '未登录')
  try {
    const payload = jwt.verify(token, JWT_SECRET)
    const user = db.prepare('SELECT id, username, created_at FROM users WHERE id = ?').get(payload.uid)
    if (!user) return fail(res, 401, '账号不存在')
    req.user = user
    next()
  } catch {
    return fail(res, 401, '登录已过期，请重新登录')
  }
}

/* ---------- 简易防爆破：同一 IP 10 分钟内最多 20 次失败 ---------- */
const attempts = new Map()
const WINDOW = 10 * 60 * 1000
function tooMany(ip) {
  const rec = attempts.get(ip)
  if (!rec) return false
  if (Date.now() - rec.first > WINDOW) {
    attempts.delete(ip)
    return false
  }
  return rec.count >= 20
}
function markFail(ip) {
  const rec = attempts.get(ip)
  if (!rec || Date.now() - rec.first > WINDOW) attempts.set(ip, { first: Date.now(), count: 1 })
  else rec.count++
}
function clearFail(ip) {
  attempts.delete(ip)
}

/* ---------- 注册 ---------- */
app.post('/api/register', (req, res) => {
  const ip = req.ip
  if (tooMany(ip)) return fail(res, 429, '尝试过于频繁，请 10 分钟后再试')

  const username = String(req.body?.username ?? '').trim()
  const password = String(req.body?.password ?? '')

  if (!/^[\w\u4e00-\u9fa5]{3,20}$/.test(username))
    return fail(res, 400, '账号需 3-20 位，中文、字母、数字或下划线')
  if (password.length < 6 || password.length > 64)
    return fail(res, 400, '密码需 6-64 位')

  const exists = db.prepare('SELECT id FROM users WHERE username = ?').get(username)
  if (exists) return fail(res, 409, '该账号已被注册')

  const hash = bcrypt.hashSync(password, 10)
  const info = db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)').run(username, hash)
  const user = { id: info.lastInsertRowid, username }
  const profile = getProfile(user.id) // 首次建档
  clearFail(ip)
  ok(res, { token: sign(user), user: { id: user.id, username }, profile })
})

/* ---------- 登录 ---------- */
app.post('/api/login', (req, res) => {
  const ip = req.ip
  if (tooMany(ip)) return fail(res, 429, '尝试过于频繁，请 10 分钟后再试')

  const username = String(req.body?.username ?? '').trim()
  const password = String(req.body?.password ?? '')

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username)
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    markFail(ip)
    return fail(res, 401, '账号或密码不正确')
  }
  clearFail(ip)
  ok(res, { token: sign(user), user: { id: user.id, username: user.username }, profile: getProfile(user.id) })
})

/* ---------- 我的资料 ---------- */
app.get('/api/me', auth, (req, res) => {
  ok(res, { user: req.user, profile: getProfile(req.user.id) })
})

app.put('/api/profile', auth, (req, res) => {
  ok(res, { profile: saveProfile(req.user.id, req.body || {}) })
})

/* ---------- 静态站点 ---------- */
const dist = join(root, 'dist')
if (existsSync(dist)) {
  app.use(express.static(dist))
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next()
    res.sendFile(join(dist, 'index.html'))
  })
}

app.use((req, res) => fail(res, 404, '接口不存在'))

app.listen(PORT, () => {
  console.log(`[燕云·提升器] API 已启动：http://localhost:${PORT}`)
})
