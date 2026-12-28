import Database from 'better-sqlite3'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const dataDir = join(here, 'data')
mkdirSync(dataDir, { recursive: true })

export const db = new Database(join(dataDir, 'yanyun.db'))
db.pragma('journal_mode = WAL')

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS profiles (
  user_id       INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  char_name     TEXT    NOT NULL DEFAULT '',
  school        TEXT    NOT NULL DEFAULT 'qiansi-lin',
  build         TEXT    NOT NULL DEFAULT 'pure-heal',
  current_zaoyi INTEGER NOT NULL DEFAULT 0,
  target_zaoyi  INTEGER NOT NULL DEFAULT 50000,
  modules       TEXT    NOT NULL DEFAULT '{}',
  updated_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);
`)

export function getProfile(userId) {
  let row = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(userId)
  if (!row) {
    db.prepare('INSERT INTO profiles (user_id) VALUES (?)').run(userId)
    row = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(userId)
  }
  return { ...row, modules: JSON.parse(row.modules || '{}') }
}

export function saveProfile(userId, p) {
  db.prepare(`
    UPDATE profiles SET
      char_name = @char_name,
      school = @school,
      build = @build,
      current_zaoyi = @current_zaoyi,
      target_zaoyi = @target_zaoyi,
      modules = @modules,
      updated_at = datetime('now')
    WHERE user_id = @user_id
  `).run({
    user_id: userId,
    char_name: String(p.char_name ?? '').slice(0, 24),
    school: String(p.school ?? 'qiansi-lin'),
    build: String(p.build ?? 'pure-heal'),
    current_zaoyi: Math.max(0, Math.min(9999999, Number(p.current_zaoyi) || 0)),
    target_zaoyi: Math.max(1, Math.min(9999999, Number(p.target_zaoyi) || 50000)),
    modules: JSON.stringify(p.modules ?? {}),
  })
  return getProfile(userId)
}
