import { useMemo, useState } from 'react'
import { api } from './api.js'
import { SCHOOLS, buildById, MODULES, evaluate, GRADE } from './data.js'

const toE = (n) => (Number(n) / 10000).toFixed(2)

export default function Dashboard({ user, profile, onLogout, onProfile }) {
  const [form, setForm] = useState(() => ({
    char_name: profile?.char_name || '',
    build: profile?.build || 'lin-pure',
    current_zaoyi: profile?.current_zaoyi ?? 0,
    target_zaoyi: profile?.target_zaoyi ?? 50000,
    modules: { ...(profile?.modules || {}) },
  }))
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState('')

  const patch = (p) => {
    setForm((f) => ({ ...f, ...p }))
    setDirty(true)
  }
  const setModule = (key, val) => {
    setForm((f) => ({ ...f, modules: { ...f.modules, [key]: Number(val) } }))
    setDirty(true)
  }

  const build = buildById(form.build)
  const { solidScore, waterLoad } = useMemo(() => evaluate(form.modules), [form.modules])
  const grade = GRADE(solidScore)

  const cur = Number(form.current_zaoyi) || 0
  const target = Math.max(1, Number(form.target_zaoyi) || 50000)
  const pct = Math.min(100, Math.round((cur / target) * 100))
  const left = Math.max(0, target - cur)

  // 接下来做什么：缺口 = 权重 × 未完成度
  const nextSteps = useMemo(() => {
    return MODULES.map((m) => {
      const done = Math.max(0, Math.min(100, Number(form.modules[m.key] ?? 0)))
      return { ...m, done, gap: (m.weight * (100 - done)) / 100 }
    })
      .filter((m) => m.done < 100)
      .sort((a, b) => b.gap - a.gap)
      .slice(0, 5)
  }, [form.modules])

  const waterWarning = pct >= 85 && solidScore < 60

  const save = async () => {
    setSaving(true)
    try {
      const data = await api.saveProfile(form)
      onProfile(data.profile)
      setDirty(false)
      setToast('已保存')
      setTimeout(() => setToast(''), 1800)
    } catch (e) {
      setToast(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="logo">
          <span className="seal small">燕</span>
          <strong>实心提升器</strong>
          <span className="ver">MVP · 造诣与实心双评</span>
        </div>
        <div className="who">
          <span>{user.username}</span>
          <button className="ghost" onClick={save} disabled={saving || !dirty}>
            {saving ? '保存中…' : dirty ? '保存' : '已保存'}
          </button>
          <button className="ghost quiet" onClick={onLogout}>
            退出
          </button>
        </div>
      </header>

      <main className="grid">
        {/* 左：角色与造诣 */}
        <section className="card role">
          <h2>我的角色</h2>
          <div className="row two">
            <label>
              角色名
              <input
                value={form.char_name}
                onChange={(e) => patch({ char_name: e.target.value })}
                placeholder="例如 霖霖不说话"
                maxLength={24}
              />
            </label>
            <label>
              流派
              <select value={form.build} onChange={(e) => patch({ build: e.target.value })}>
                {SCHOOLS.map((g) => (
                  <optgroup key={g.group} label={g.group}>
                    {g.items.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
          </div>
          <p className="tip">
            <b>{build.name}</b> · {build.tip}
          </p>

          <div className="row two">
            <label>
              当前造诣
              <input
                type="number"
                value={form.current_zaoyi}
                onChange={(e) => patch({ current_zaoyi: e.target.value === '' ? '' : Number(e.target.value) })}
                min={0}
                step={500}
              />
              <span className="hint">= {toE(cur)} 鹅</span>
            </label>
            <label>
              目标造诣
              <input
                type="number"
                value={form.target_zaoyi}
                onChange={(e) => patch({ target_zaoyi: e.target.value === '' ? '' : Number(e.target.value) })}
                min={1}
                step={500}
              />
              <span className="hint">= {toE(target)} 鹅</span>
            </label>
          </div>

          <div className="progress">
            <div className="bar">
              <div className="fill" style={{ width: `${pct}%` }} />
            </div>
            <div className="progress-meta">
              <span>
                完成 <b>{pct}%</b>
              </span>
              <span>
                还差 <b>{left.toLocaleString()}</b> 造诣（{(left / 10000).toFixed(2)} 鹅）
              </span>
            </div>
          </div>

          <div className="quick">
            <span className="chip-label">常用目标：</span>
            {[0.3, 0.5, 0.7, 1].map((k) => (
              <button key={k} className="chip" onClick={() => patch({ target_zaoyi: Math.round(50000 * k) })}>
                {(5 * k).toFixed(1)} 鹅
              </button>
            ))}
          </div>
        </section>

        {/* 右：实心评估 */}
        <section className="card judge">
          <h2>实心评估</h2>
          <div className={`score ${grade.tone}`}>
            <div className="num">{solidScore}</div>
            <div className="unit">实心指数</div>
            <div className="badge">{grade.label}</div>
          </div>
          <div className="meters">
            <div className="meter">
              <span>注水投入</span>
              <div className="mini-bar">
                <i style={{ width: `${waterLoad}%` }} />
              </div>
              <b>{waterLoad}%</b>
            </div>
          </div>
          <p className={`verdict ${waterWarning ? 'warn' : ''}`}>
            {waterWarning
              ? '造诣已经快到位，但实心指数偏低：典型注水号，进队容易被嫌弃。先把武学、心法、装备三块补起来。'
              : solidScore >= 75
              ? '路线基本扎实，剩下的按清单补细节就行，不用额外堆凑数项。'
              : '还在成型期，按下方「接下来做什么」的顺序推，别急着刷造诣数字。'}
          </p>
          <p className="legend">
            实心指数 = 只统计能转化成实战的模块（武学 / 心法 / 装备 / 核心奇术 / 有效武库 / 叠音 / 五音 / 杂项），
            凑数奇术和纯堆造物值单列为注水。
          </p>
        </section>

        {/* 接下来做什么 */}
        <section className="card next">
          <h2>接下来做什么</h2>
          <p className="tip">按「权重 × 未完成度」排序，一次只做前 5 件。</p>
          {nextSteps.length === 0 ? (
            <p className="tip">所有模块都拉满了，去核对版本上限。</p>
          ) : (
            <ol className="steps">
              {nextSteps.map((m, i) => (
                <li key={m.key}>
                  <span className="idx">{i + 1}</span>
                  <div>
                    <div className="step-name">
                      {m.name}
                      <span className={`kind ${m.kind}`}>{m.kind === 'solid' ? '实心' : '注水'}</span>
                      <span className="pct-now">当前 {m.done}%</span>
                    </div>
                    <div className="step-hint">{m.hint}</div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* 模块录入 */}
        <section className="card modules">
          <h2>养成模块自评</h2>
          <p className="tip">凭感觉拖，不用精确——目的是看清短板在哪儿。</p>
          <div className="module-list">
            {MODULES.map((m) => {
              const v = Math.max(0, Math.min(100, Number(form.modules[m.key] ?? 0)))
              return (
                <div key={m.key} className={`module ${m.kind}`}>
                  <div className="mhead">
                    <span className="mname">{m.name}</span>
                    <span className={`kind ${m.kind}`}>{m.kind === 'solid' ? '实心' : '注水'}</span>
                    <span className="mw">权重 {m.weight}</span>
                    <span className="mval">{v}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={v}
                    onChange={(e) => setModule(m.key, e.target.value)}
                  />
                  <div className="mhint">{m.hint}</div>
                </div>
              )
            })}
          </div>
          <div className="savebar">
            <button className="primary" onClick={save} disabled={saving || !dirty}>
              {saving ? '保存中…' : dirty ? '保存进度' : '进度已保存'}
            </button>
            <span className="tip">数据存在服务器，换设备登录同一个账号即可继续。</span>
          </div>
        </section>
      </main>

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
