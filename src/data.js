// 数据定义：流派 + 造诣模块权重
// 权重合计 100，分为「实心项」与「注水项」两类，用于算实心指数

export const SCHOOLS = [
  {
    group: '牵丝（扇 / 伞 / 鼓）',
    items: [
      { id: 'lin-pure', name: '纯奶霖 · 浣花梨雪', tag: '治疗', tip: '常规本、野队通用；满血爆发奶，会心目标 75%。' },
      { id: 'lin-high', name: '纯奶霖 · 时雨高压', tag: '治疗', tip: '持续掉血、开荒高压；不吃满血限制，会心目标 80%。' },
      { id: 'lin-fist', name: '火拳输出霖', tag: '奶输双修', tip: '固定队/竞速；要精准、奇术增伤，奶压力上来立刻转保团。' },
      { id: 'yu-fly', name: '牵丝玉 · 飞天', tag: '输出', tip: '安逸向输出，上手简单。' },
      { id: 'yu-walk', name: '牵丝玉 · 走地', tag: '输出', tip: '上限高、循环繁琐，吃熟练度。' },
      { id: 'yi', name: '牵丝翊', tag: '团队辅助', tip: '烁鼓增伤 + 节奏输出，不是奶妈。' },
    ],
  },
  {
    group: '鸣金（枪 / 剑）',
    items: [
      { id: 'mj-hong', name: '鸣金虹', tag: '输出', tip: '远程剑气，新手友好。' },
      { id: 'mj-ying', name: '鸣金影（九九）', tag: '输出', tip: '流血引爆，单体上限高，最吃手法。' },
      { id: 'mj-ting', name: '鸣金 · 霆', tag: '输出', tip: '双枪流派，手感自成一派。' },
    ],
  },
  {
    group: '裂石（刀 / 枪）',
    items: [
      { id: 'ls-jun', name: '裂石钧', tag: '输出', tip: '召唤安西军，打击感强，好上手。' },
      { id: 'ls-wei', name: '裂石威', tag: '承伤 · 破定', tip: '格反承伤，最看 BOSS 节奏。' },
    ],
  },
  {
    group: '破竹（拳 / 双刀 / 绳镖）',
    items: [
      { id: 'pz-yuan', name: '破竹鸢', tag: '输出', tip: '拳，爆发高，竞速热门。' },
      { id: 'pz-feng', name: '破竹风', tag: '输出', tip: '双刀绳镖，高频，吃手速与延迟。' },
      { id: 'pz-chen', name: '破竹尘', tag: '输出', tip: '群怪清场 + 团队增伤。' },
      { id: 'pz-zun', name: '破竹樽', tag: '输出', tip: '醉拳，手感特殊，学习成本高。' },
    ],
  },
]

export const BUILDS = SCHOOLS.flatMap((g) => g.items)
export const buildById = (id) => BUILDS.find((b) => b.id === id) || BUILDS[0]

// 模块权重：solid = 实心项，water = 注水项
export const MODULES = [
  { key: 'wuxue', name: '武学等级与天赋', weight: 18, kind: 'solid', hint: '双武学拉满当前上限，两套天赋点完。地基，最先做。' },
  { key: 'xinfa', name: '核心心法', weight: 18, kind: 'solid', hint: '4 本核心心法冲 6 重，别分散养冷门心法。' },
  { key: 'equip', name: '装备套装与调律', weight: 22, kind: 'solid', hint: '套装成型 + 关键调律词条对齐流派。' },
  { key: 'affix', name: '承音 / 转律 / 定音', weight: 8, kind: 'solid', hint: '高阶附加词条，正确定音收益很高。' },
  { key: 'qishu-core', name: '核心奇术', weight: 12, kind: 'solid', hint: '输出循环或保命必带的那几个，拉满。' },
  { key: 'qishu-fill', name: '凑数奇术', weight: 2, kind: 'water', hint: '不带进循环、只为涨造诣的奇术，属于注水。' },
  { key: 'wuku-real', name: '有效属性武库', weight: 6, kind: 'solid', hint: '能转化成输出/奶量的武库装备。' },
  { key: 'wuku-fill', name: '武库堆造物值', weight: 2, kind: 'water', hint: '纯旧装备堆造物值，只涨数字。' },
  { key: 'dieyin', name: '叠音', weight: 5, kind: 'solid', hint: '优先武器、环佩这类关键部位。' },
  { key: 'wuyin', name: '五音启太平 / 蹊跷', weight: 5, kind: 'solid', hint: '跑图收集，稳步加分，DD 地图查漏。' },
  { key: 'misc', name: '天工 / 药匣 / 见闻', weight: 2, kind: 'solid', hint: '最后补的小零碎。' },
]

export const SOLID_WEIGHT = MODULES.filter((m) => m.kind === 'solid').reduce((s, m) => s + m.weight, 0)
export const WATER_WEIGHT = MODULES.filter((m) => m.kind === 'water').reduce((s, m) => s + m.weight, 0)

export function evaluate(modules) {
  const get = (k) => Math.max(0, Math.min(100, Number(modules?.[k] ?? 0)))
  const solidScore = Math.round(
    MODULES.filter((m) => m.kind === 'solid').reduce((s, m) => s + (m.weight * get(m.key)) / SOLID_WEIGHT, 0)
  )
  const waterLoad = Math.round(
    MODULES.filter((m) => m.kind === 'water').reduce((s, m) => s + (m.weight * get(m.key)) / WATER_WEIGHT, 0)
  )
  return { solidScore, waterLoad }
}

export const GRADE = (s) => {
  if (s >= 90) return { label: '毕业级实心', tone: 'gold' }
  if (s >= 75) return { label: '实心', tone: 'green' }
  if (s >= 55) return { label: '半成品', tone: 'blue' }
  return { label: '偏薄', tone: 'red' }
}
