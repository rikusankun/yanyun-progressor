// 本地开发用：跑一遍登录 + 交互 + 刷新保持登录，并截图
// 用法：node scripts/preview.mjs [输出目录]
import puppeteer from 'puppeteer-core'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const BASE = 'http://localhost:3001'
const outDir = process.argv[2] || join(tmpdir(), 'yy-shots')
mkdirSync(outDir, { recursive: true })

const user = process.env.YY_USER || '测试霖霖'
const pass = process.env.YY_PASS || '123456'

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--force-device-scale-factor=1'],
  defaultViewport: { width: 1440, height: 1000 },
})

const page = await browser.newPage()
const errors = []
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))

const log = {}
await page.goto(BASE, { waitUntil: 'networkidle0' })
await page.screenshot({ path: join(outDir, '01-login.png') })

// 登录
await page.type('input[autocomplete="username"]', user)
await page.type('input[type="password"]', pass)
await page.click('button.primary')
await page.waitForFunction(() => !!document.querySelector('.topbar'), { timeout: 8000 })
log.loggedIn = true

// 真实交互：挑一个未拉满的滑块，聚焦后用键盘右移，验证 dirty 状态
const inputs = await page.$$('.module input[type="range"]')
const idleIdx = await page.evaluate(() =>
  Array.from(document.querySelectorAll('.module input[type="range"]')).findIndex((s) => s.value !== '100')
)
const target = idleIdx >= 0 ? idleIdx : 0
await inputs[target].focus()
for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight')
await new Promise((r) => setTimeout(r, 250))
log.editedModule = await page.evaluate(
  (i) => document.querySelectorAll('.module .mname')[i].textContent.trim(),
  target
)
log.saveBtnAfterEdit = await page.$eval('.who .ghost', (el) => el.textContent.trim())
log.editedValue = await page.evaluate(
  (i) => document.querySelectorAll('.module .mval')[i].textContent.trim(),
  target
)
log.score = await page.$eval('.score .num', (el) => el.textContent.trim())

// 保存
await page.click('.who .ghost')
await new Promise((r) => setTimeout(r, 500))
log.saveBtnAfterSave = await page.$eval('.who .ghost', (el) => el.textContent.trim())

// 刷新后是否仍登录
await page.reload({ waitUntil: 'networkidle0' })
await new Promise((r) => setTimeout(r, 400))
log.stillLoggedIn = await page.evaluate(() => !!document.querySelector('.topbar'))
log.scoreAfterReload = await page.evaluate(() => document.querySelector('.score .num')?.textContent || '')

// 切流派下拉，看提示是否联动
await page.select('select', 'lin-fist')
await new Promise((r) => setTimeout(r, 200))
log.tipAfterSwitch = await page.$eval('.role .tip', (el) => el.textContent.trim().slice(0, 40))

await page.screenshot({ path: join(outDir, '02-dashboard.png'), fullPage: true })

// 退出后回到登录页
await page.click('.who .quiet')
await new Promise((r) => setTimeout(r, 300))
log.backToLogin = await page.evaluate(() => !!document.querySelector('.auth-card'))

console.log(JSON.stringify({ outDir, log, errors }, null, 2))
await browser.close()
