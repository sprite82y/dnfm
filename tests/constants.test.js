// 用 Node 内置测试运行器（零依赖）：npm test
// 目的：把"游戏概率数值不许变"变成可执行断言，挡住后续重构带来的回归。
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import {
  STONE_GRADES,
  GRADE_CONFIG,
  MAX_ENTRY_COUNT,
  CROSS_GRADE_PROBABILITIES,
  crossGradeProbabilityTexts,
  firstDrawProbabilities
} from '../src/constants/stoneData.js'
import { BOX_ITEMS, BOX_ITEM_GROUPS, BOX_COUNT_OPTIONS, BOX_STAT_ITEMS } from '../src/constants/boxData.js'
import {
  BASE_CRIT_DAMAGE_BONUS_RATE,
  DAMAGE_SKILL_ATTACK_RATE,
  ELEMENT_ATTACK_BASE_DAMAGE_RATE,
  ELEMENT_STRENGTH_PER_100_PERCENT,
  GROUP_WEAPON_ELEMENT_WHITE_RATE,
  MAX_CRIT_RATE
} from '../src/constants/damageData.js'
import {
  AMPLIFY_RULES,
  MAX_LEVEL,
  LUCKY_CHARM_BONUS,
  FAILURE_RULES,
  getFailureRule,
  failureRuleSummaries
} from '../src/constants/amplifyData.js'
import { synthesize, generateEntries } from '../src/utils/synthesis.js'
import {
  DRAGON_SCALE,
  FILM_SKILL_ATTACK_PRESETS,
  MAGIC_SEAL_STATS,
  PASSIVE_SKILL_ATTACK_PRESETS,
  PERCENT_QUICK_GROUPS,
  STAT_PANEL_DIVISOR,
  BUFF_SKILL_ATTACK_PRESETS,
  calculateGraduationGaps
} from '../src/constants/statData.js'
import {
  CLASS_USAGE_WINDOW_MS,
  DEFAULT_QUICK_CLASSES,
  pruneClassUsage,
  rankClassUsage,
  recordClassUsage
} from '../src/utils/classUsage.js'
import { findClassBranch, sumSkillStats } from '../src/constants/classData.js'
import {
  CRIT_VALUE_PER_CRIT_RATE,
  FILM_80_ARMOR_SLOTS,
  FILM_80_GRADES,
  FILM_80_OPTIONS,
  FILM_80_OPTION_MAP,
  FILM_80_SERIES,
  FILM_GROUPS,
  FILM_SLOTS,
  FILM_TOTAL_SLOT_COUNT,
  LEGACY_75_ARMOR_FILM_SLOTS
} from '../src/constants/filmData.js'
import {
  aggregateFilm80Stats,
  aggregateFilmStats,
  calculateFilmPanel,
  createCustomStats,
  createEmptyCustomAdjustments,
  createEmptyFilmStats,
  createFilm80Selections,
  mergeFilmStats,
  migrateLegacyArmorFilmSelections,
  normalizeCustomAdjustments,
  normalizeFilm80Selections,
  resolveFilmSlotConflicts,
  toInDungeonFilm80Stats
} from '../src/utils/filmCalculator.js'
import {
  calculateDragonProgress,
  calculateDragonScaleSkillAttack,
  calculateEquipmentSkillAttackProduct,
  calculateSkillAttackTotals,
  calculateStatChange,
  calculateStatConversion,
  evaluateMagicSealChoice
} from '../src/utils/statCalculator.js'
import {
  calculateCritDamageMultiplier,
  calculateDamageDifferenceRate,
  calculateDamageMultiplier,
  calculateElementDamageMultiplier,
  calculateExpectedDamage,
  calculatePanelSkillAttackMultiplier,
  calculateSkillAttackMultiplier
} from '../src/utils/damageCalculator.js'
import {
  MAX_SAVED_DAMAGE_RECORDS,
  addDamageRecord,
  normalizeDamageRecords
} from '../src/utils/damageRecords.js'

// ---------- 源石 ----------

test('源石品级与词条数为游戏内数值', () => {
  assert.equal(GRADE_CONFIG[STONE_GRADES.EPIC].entryCount, 4)
  assert.equal(GRADE_CONFIG[STONE_GRADES.ARTIFACT].entryCount, 3)
  assert.equal(GRADE_CONFIG[STONE_GRADES.RARE].entryCount, 2)
})

test('跨品级概率保持游戏内原始数值，未取整', () => {
  const expected = {
    '史诗+神器': { 史诗: 20.22, 神器: 6.37 },
    '神器+史诗': { 史诗: 20.22, 神器: 6.37 },
    '史诗+稀有': { 史诗: 22.89, 稀有: 4.21 },
    '稀有+史诗': { 史诗: 22.89, 稀有: 4.21 },
    '神器+稀有': { 神器: 23.57, 稀有: 14.64 },
    '稀有+神器': { 神器: 23.57, 稀有: 14.64 }
  }
  assert.deepEqual(CROSS_GRADE_PROBABILITIES, expected)
})

test('跨品级概率说明文案与数据一致（文案表述为「权重」而非「概率」）', () => {
  const texts = crossGradeProbabilityTexts()
  assert.equal(texts.length, 3)
  assert.equal(texts[0].text, '史诗+神器：史诗词条权重 20.22，神器词条权重 6.37')
  assert.equal(texts[1].text, '史诗+稀有：史诗词条权重 22.89，稀有词条权重 4.21')
  assert.equal(texts[2].text, '神器+稀有：神器词条权重 23.57，稀有词条权重 14.64')
  // 防止有人把表述改回「概率」，那会与首抽 80.89% 的事实矛盾
  for (const t of texts) {
    assert.ok(!t.text.includes('%'), '权重文案不应带百分号')
  }
})

// 概率模型的权威口径：
// 1) 同品级 → 剩余词条等概率
// 2) 不同品级 → 按 CROSS_GRADE_PROBABILITIES 里的权重加权
// 3) 抽取不放回 → 每抽一条后剩余比例重新计算
// 下面用精确枚举（Plackett-Luce）把这三条钉死。

/** 精确枚举：按品级权重、不放回地抽取，返回结果中 A 品级词条数的分布 */
function exactSourceACounts (gradeA, gradeB) {
  const probs = CROSS_GRADE_PROBABILITIES[`${gradeA}+${gradeB}`]
  const wA = probs[gradeA]
  const wB = probs[gradeB]
  const a0 = GRADE_CONFIG[gradeA].entryCount
  const b0 = GRADE_CONFIG[gradeB].entryCount
  const memo = new Map()
  const rec = (a, b, left) => {
    if (left === 0) return new Map([[0, 1]])
    const key = `${a},${b},${left}`
    if (memo.has(key)) return memo.get(key)
    const out = new Map()
    const total = a * wA + b * wB
    if (a > 0) {
      const pr = (a * wA) / total
      for (const [k, v] of rec(a - 1, b, left - 1)) {
        out.set(k + 1, (out.get(k + 1) || 0) + pr * v)
      }
    }
    if (b > 0) {
      const pr = (b * wB) / total
      for (const [k, v] of rec(a, b - 1, left - 1)) {
        out.set(k, (out.get(k) || 0) + pr * v)
      }
    }
    memo.set(key, out)
    return out
  }
  return rec(a0, b0, a0)
}

test('抽取不放回：结果中 A 品级词条数的分布符合精确枚举', () => {
  const cases = [
    ['史诗', '神器', { 1: 1.01, 2: 19.65, 3: 57.86, 4: 21.48 }],
    ['史诗', '稀有', { 2: 3.91, 3: 45.71, 4: 50.37 }],
    ['神器', '稀有', { 1: 17.19, 2: 63.35, 3: 19.45 }],
    ['稀有', '史诗', { 0: 81.58, 1: 18.05, 2: 0.37 }]
  ]
  for (const [gradeA, gradeB, expected] of cases) {
    const dist = exactSourceACounts(gradeA, gradeB)
    for (const [count, expectPct] of Object.entries(expected)) {
      const actualPct = (dist.get(Number(count)) || 0) * 100
      assert.ok(
        Math.abs(actualPct - expectPct) < 0.02,
        `${gradeA}+${gradeB} 抽到 ${count} 条 ${gradeA}: 期望 ${expectPct}%, 实际 ${actualPct.toFixed(2)}%`
      )
    }
  }
})

test('抽取不放回：实测分布与精确枚举一致（含顺序影响）', () => {
  // 不放回的关键证据：把 A/B 顺序调换后分布不同（因为各自条数不同）
  const forward = exactSourceACounts('史诗', '神器')
  const reverse = exactSourceACounts('神器', '史诗')
  const mean = (dist) => [...dist.entries()].reduce((s, [k, v]) => s + k * v, 0)
  assert.ok(mean(forward) > 2.9, '史诗在前时结果以史诗词条为主')
  assert.ok(mean(reverse) < 0.8, '神器在前时结果以神器词条为主')

  // 实测抽样收敛到理论值
  const N = 60000
  const hist = {}
  for (let i = 0; i < N; i++) {
    const r = synthesize({ grade: '史诗', crownCount: 0 }, { grade: '神器', crownCount: 0 })
    const k = r.entries.filter(e => e.source === 'A').length
    hist[k] = (hist[k] || 0) + 1
  }
  for (const [k, v] of forward) {
    const simulated = (hist[k] || 0) / N
    assert.ok(
      Math.abs(simulated - v) < 0.01,
      `${k} 条: 理论 ${(v * 100).toFixed(2)}%, 实测 ${(simulated * 100).toFixed(2)}%`
    )
  }
})

test('首次抽取概率不等于权重本身（权重需按条数放大）', () => {
  const first = firstDrawProbabilities('史诗', '神器')
  const epic = first.find(f => f.grade === '史诗')
  const artifact = first.find(f => f.grade === '神器')
  // 4×20.22 vs 3×6.37
  assert.ok(Math.abs(epic.probability - 80.89) < 0.02, `史诗首抽应为 80.89%，实际 ${epic.probability.toFixed(2)}%`)
  assert.ok(Math.abs(artifact.probability - 19.11) < 0.02)
  assert.ok(Math.abs(epic.probability + artifact.probability - 100) < 1e-9, '同一组首抽概率应合计 100%')
})

test('同品级合成时所有剩余词条等概率（不受权重影响）', () => {
  // 同品级时不存在跨品级权重，应退化为等概率：
  // 史诗2冠 + 史诗2冠，抽 4 条，皇冠数服从超几何分布，均值 2
  const N = 40000
  let sum = 0
  for (let i = 0; i < N; i++) {
    const r = synthesize({ grade: '史诗', crownCount: 2 }, { grade: '史诗', crownCount: 2 })
    sum += r.entries.filter(e => e.isCrown).length
  }
  assert.ok(Math.abs(sum / N - 2) < 0.03, `同品级等概率时平均皇冠数应为 2，实际 ${(sum / N).toFixed(3)}`)
})

test('合成结果条数取决于源石A的品级', () => {
  const a = { grade: '稀有', crownCount: 0 }
  const b = { grade: '史诗', crownCount: 0 }
  const result = synthesize(a, b)
  assert.equal(result.grade, '稀有')
  assert.equal(result.entries.length, GRADE_CONFIG['稀有'].entryCount)
})

test('同品级合成时概率均等，皇冠数不会超过源石总词条', () => {
  const a = { grade: '史诗', crownCount: 2 }
  const b = { grade: '史诗', crownCount: 2 }
  for (let i = 0; i < 200; i++) {
    const crowns = synthesize(a, b).entries.filter(e => e.isCrown).length
    assert.ok(crowns >= 0 && crowns <= 4, `皇冠数越界: ${crowns}`)
  }
})

test('generateEntries 皇冠数正确', () => {
  const entries = generateEntries('史诗', 3)
  assert.equal(entries.length, 4)
  assert.equal(entries.filter(e => e.isCrown).length, 3)
})

// ---------- 超武盒子 ----------

test('盒子概率合计正好 100%', () => {
  const sum = BOX_ITEMS.reduce((s, item) => s + item.probability, 0)
  assert.ok(Math.abs(sum - 100) < 1e-9, `合计为 ${sum}`)
})

test('盒子数值保持游戏内原始精度', () => {
  const byKey = Object.fromEntries(BOX_ITEMS.map(i => [`${i.name}*${i.amount}`, i.probability]))
  assert.equal(byKey['太古龙晶*10'], 0.0010)
  assert.equal(byKey['太古龙晶*2'], 0.0101)
  assert.equal(byKey['龙之雷焰*10'], 0.15)
  assert.equal(byKey['龙之雷焰*2'], 9.25)
  assert.equal(byKey['矛盾的结晶体*1'], 10)
  assert.equal(byKey['深渊-调律之痕*5'], 74.6286)
})

test('盒子展示字符串保留原始小数位（0.0010 不塌成 0.001）', () => {
  const first = BOX_ITEMS[0]
  assert.equal(first.display, '0.0010%')
  assert.equal(first.probability.toString(), '0.001', 'JS 数值本身会丢失尾随零，靠 display 字段保留')
})

test('概率说明分组覆盖全部物品且不重复', () => {
  const named = BOX_ITEM_GROUPS.filter(g => g.itemName).map(g => g.itemName)
  const rest = BOX_ITEMS.filter(i => !named.includes(i.name))
  const covered = [
    ...BOX_ITEMS.filter(i => named.includes(i.name)),
    ...rest
  ]
  assert.equal(covered.length, BOX_ITEMS.length)
  assert.equal(rest.length, 2, '其他物品应为矛盾的结晶体与深渊-调律之痕')
})

test('开启数量选项与默认值', () => {
  assert.deepEqual(BOX_COUNT_OPTIONS, [100, 200, 500, 1000, 10000])
})

// ---------- 增幅 ----------

test('增幅规则共 12 级且等级连续', () => {
  assert.equal(AMPLIFY_RULES.length, MAX_LEVEL)
  AMPLIFY_RULES.forEach((rule, index) => assert.equal(rule.level, index + 1))
})

test('增幅概率与消耗保持游戏内原始数值', () => {
  const rule = (lv) => AMPLIFY_RULES.find(r => r.level === lv)
  assert.equal(rule(1).rate, 100)
  assert.equal(rule(5).rate, 80)
  assert.equal(rule(10).rate, 50)
  assert.equal(rule(12).rate, 30)
  assert.equal(rule(1).weaponContradiction, 35)
  assert.equal(rule(10).weaponContradiction, 472)
  assert.equal(rule(12).nonWeaponContradiction, 484)
  assert.equal(rule(11).luckyCharm, 2)
})

test('幸运符加成为 5 个百分点', () => {
  assert.equal(LUCKY_CHARM_BONUS, 5)
})

test('失败规则边界与游戏内一致', () => {
  assert.equal(getFailureRule(4).action, 'keep')
  for (const lv of [5, 6, 7]) {
    assert.deepEqual(
      { action: getFailureRule(lv).action, amount: getFailureRule(lv).amount },
      { action: 'down', amount: 1 },
      `目标等级 ${lv} 应 -1`
    )
  }
  for (const lv of [8, 9, 10]) {
    assert.deepEqual(
      { action: getFailureRule(lv).action, amount: getFailureRule(lv).amount },
      { action: 'down', amount: 3 },
      `目标等级 ${lv} 应 -3`
    )
  }
  for (const lv of [11, 12]) {
    assert.equal(getFailureRule(lv).action, 'break', `目标等级 ${lv} 应损坏`)
  }
})

test('失败规则说明文案由数据生成且与判定一致', () => {
  const summaries = failureRuleSummaries()
  assert.deepEqual(summaries.map(s => s.range), ['5~7', '8~10', '11+'])
  assert.deepEqual(summaries.map(s => s.label), ['失败等级 -1', '失败等级 -3', '胚子直接损坏'])
})

test('失败规则按 minLevel 降序排列，保证首个匹配即最严格', () => {
  for (let i = 1; i < FAILURE_RULES.length; i++) {
    assert.ok(
      FAILURE_RULES[i].minLevel < FAILURE_RULES[i - 1].minLevel,
      'FAILURE_RULES 必须从高到低排列'
    )
  }
})

// ---------- 派生配置（页面不再硬编码） ----------

test('皇冠档位上限由品级词条数派生', () => {
  const maxEntry = Math.max(...Object.values(GRADE_CONFIG).map(c => c.entryCount))
  assert.equal(MAX_ENTRY_COUNT, maxEntry, 'MAX_ENTRY_COUNT 必须跟随最高品级')
  assert.equal(MAX_ENTRY_COUNT, 4, '当前最高品级为史诗 4 条')
})

test('盒子统计项覆盖全部掉落物且去重', () => {
  const names = BOX_STAT_ITEMS.map(item => item.name)
  assert.deepEqual([...new Set(names)], names, '统计项不得重名')
  for (const item of BOX_ITEMS) {
    assert.ok(
      names.includes(item.name),
      `统计项缺少 ${item.name}，该物品会被静默忽略、不计数`
    )
  }
  // BOX_ITEMS 里太古龙晶有 5 档数量，去重后应只剩 4 个统计项
  assert.equal(names.length, new Set(BOX_ITEMS.map(i => i.name)).size)
  assert.equal(names.length, 4)
})

test('盒子统计项各自带卡片配色', () => {
  for (const item of BOX_STAT_ITEMS) {
    assert.ok(item.cardClass, `${item.name} 缺少 cardClass`)
    assert.ok(item.textClass, `${item.name} 缺少 textClass`)
  }
})

test('README 的跨品级数值与常量一致，且不把权重写成概率', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')

  for (const [key, probs] of Object.entries(CROSS_GRADE_PROBABILITIES)) {
    for (const value of Object.values(probs)) {
      assert.ok(
        readme.includes(String(value)),
        `README 未包含 ${key} 的权重 ${value}，文档已与常量脱节`
      )
    }
  }

  assert.ok(
    !/20\.22\s*%/.test(readme),
    '权重 20.22 不能写成 20.22%：它是逐条抽取权重，不是成品概率'
  )
  assert.ok(
    !readme.includes('不同品级合成概率'),
    'README 不得再把权重表述为「合成概率」'
  )
})

// ---------- 团武属强 ----------

test('团武属强白字提升比率为 20', () => {
  assert.equal(GROUP_WEAPON_ELEMENT_WHITE_RATE, 20)
})

// ---------- 力智 / 物魔攻面板换算 ----------

test('面板物魔攻公式除数为游戏内常数 250', () => {
  assert.equal(STAT_PANEL_DIVISOR, 250)
})

test('百分比快速选择数据保持游戏内数值', () => {
  const byKey = (type) => Object.fromEntries(PERCENT_QUICK_GROUPS[type].map(group => [group.key, group]))
  const intGroups = byKey('int')
  const atkGroups = byKey('atk')

  assert.deepEqual(intGroups.top.options.map(option => option.value), [52, 56, 60, 64])
  assert.equal(intGroups.film, undefined)
  assert.deepEqual(intGroups.accessory.options.map(option => option.value), [20, 30, 40, 50, 60])
  assert.equal(intGroups.setPotential.shared, true)
  assert.deepEqual(intGroups.setPotential.grades, ['稀有', '神器', '史诗', '传世', '超凡'])
  assert.deepEqual(intGroups.setPotential.levels, ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ'])

  const intSet = intGroups.setPotential.options
  assert.equal(intSet.length, 21)
  assert.deepEqual(intSet.slice(0, 5).map(option => option.value), [60, 61, 62, 63, 64])
  assert.deepEqual([0, 5, 10, 15, 20].map(index => intSet[index].value), [60, 67, 74, 81, 88])
  assert.equal(intSet[0].label, '稀有Ⅰ')
  assert.equal(intSet[20].label, '超凡')

  assert.deepEqual(atkGroups.weapon.options.map(option => option.value), [80, 160, 180])
  assert.equal(atkGroups.weapon.default, 80)
  assert.equal(atkGroups.weaponCostume.type, 'single')
  assert.equal(atkGroups.weaponCostume.default, 10)
  assert.deepEqual(atkGroups.weaponCostume.options.map(option => option.value), [10, 5])
  assert.deepEqual(atkGroups.pants.options.map(option => option.value), [50, 56, 62, 68])
  assert.equal(atkGroups.film, undefined)
  assert.deepEqual(atkGroups.earring.options.map(option => option.value), [20, 35, 50, 65, 80])
  assert.equal(atkGroups.halo.value, 3)
  assert.equal(atkGroups.halo.default, true)
  assert.equal(atkGroups.setPotential.shared, true)

  // 时装类部位：可多选，武器装扮同属时装
  assert.equal(atkGroups.weaponCostume.category, 'fashion')
  const fashionGroup = (group, expected) => {
    assert.equal(group.type, 'toggle')
    assert.equal(group.default, false)
    assert.equal(group.category, 'fashion')
    assert.equal(group.value, expected)
  }
  assert.equal(intGroups.fashionFace.label, '脸部')
  fashionGroup(intGroups.fashionFace, 1)
  assert.equal(intGroups.fashionChest.label, '胸部')
  fashionGroup(intGroups.fashionChest, 1)
  assert.equal(intGroups.fashionSet3.label, '3件套')
  fashionGroup(intGroups.fashionSet3, 5)
  assert.equal(intGroups.fashionSet8.label, '8件套')
  fashionGroup(intGroups.fashionSet8, 5)
  assert.equal(atkGroups.fashionWaist.label, '腰部')
  fashionGroup(atkGroups.fashionWaist, 1)
  assert.equal(atkGroups.fashionShoes.label, '鞋部')
  fashionGroup(atkGroups.fashionShoes, 1)

  const atkSet = atkGroups.setPotential.options
  assert.equal(atkSet.length, 21)
  assert.deepEqual(atkSet.slice(0, 5).map(option => option.value), [90, 91, 92, 93, 94])
  assert.deepEqual([0, 5, 10, 15, 20].map(index => atkSet[index].value), [90, 97, 104, 111, 118])
  assert.deepEqual(atkSet.map(option => option.key), intSet.map(option => option.key), '套装潜能档位 key 需跨类型一致以共享选择')
})

test('装备毕业提升空间按部位当前档位与最高档位求差', () => {
  // 示例：上衣 史诗(60)→传世(64) +4；辅助装备 神器(30)→超凡(60) +30，合计 34%
  const gaps = calculateGraduationGaps({
    int: { top: 60, accessory: 30 },
    atk: { weapon: 180, weaponCostume: 10, pants: 68, earring: 80, halo: true }
  })
  assert.equal(gaps.int.total, 34)
  assert.deepEqual(gaps.int.rows.map(row => [row.key, row.currentLabel, row.maxLabel, row.gap]), [
    ['top', '史诗', '传世', 4],
    ['accessory', '神器', '超凡', 30]
  ])
  assert.equal(gaps.atk.total, 0)
  assert.deepEqual(gaps.atk.rows, [])

  // 武器档位同样计入：75级7星(80)→80级高级传世(180) +100
  const weaponGap = calculateGraduationGaps({ atk: { weapon: 80 } })
  assert.equal(weaponGap.atk.total, 100)
  assert.equal(weaponGap.int.total, 0)

  // 无快速选择状态时返回空结构
  assert.deepEqual(calculateGraduationGaps(null), { int: { rows: [], total: 0 }, atk: { rows: [], total: 0 } })
})

test('职业使用记录只保留最近 3 天并按次数排序', () => {
  const now = 10 * CLASS_USAGE_WINDOW_MS
  const day = 24 * 60 * 60 * 1000
  const events = [
    { groupKey: 'swordman', branchKey: 'berserker', ts: now - 1 * day },
    { groupKey: 'swordman', branchKey: 'blade', ts: now - 2 * day },
    { groupKey: 'swordman', branchKey: 'blade', ts: now - 1 * day },
    { groupKey: 'swordman', branchKey: 'blade', ts: now - 3 * day - 1 }, // 超过 3 天，淘汰
    { groupKey: 'female-swordman', branchKey: 'blade-dancer', ts: now }
  ]
  assert.equal(pruneClassUsage(events, now).length, 4)

  const ranked = rankClassUsage(events, now)
  assert.equal(ranked[0].branchKey, 'blade')
  assert.equal(ranked[0].count, 2)

  const next = recordClassUsage(events, { groupKey: 'swordman', branchKey: 'berserker' }, now)
  assert.ok(next.every(event => now - event.ts <= CLASS_USAGE_WINDOW_MS))
  assert.equal(next.filter(event => event.branchKey === 'berserker').length, 2)

  // 默认快捷职业固定为 狂战士 / 剑魂 / 刃影
  assert.deepEqual(DEFAULT_QUICK_CLASSES.map(item => item.branchKey), ['berserker', 'blade', 'blade-dancer'])
})

test('由站街面板倒推基础力智与基础物魔攻', () => {
  const result = calculateStatConversion({
    panelInt: 5000,
    panelAtk: 3000,
    intPercent: 30,
    atkPercent: 20
  })

  assert.ok(Math.abs(result.baseInt - 5000 / 1.3) < 1e-9)
  assert.ok(Math.abs(result.baseAtk - 125) < 1e-9)

  // 用倒推出的基础值还原面板，必须回到输入值
  assert.ok(Math.abs(result.baseInt * result.intRate - 5000) < 1e-9)
  assert.ok(
    Math.abs((5000 / STAT_PANEL_DIVISOR) * result.baseAtk * result.atkRate - 3000) < 1e-9
  )
})

test('1 点基础物魔攻的等效力智与面板提升量一致', () => {
  const result = calculateStatConversion({
    panelInt: 5000,
    panelAtk: 3000,
    intPercent: 30,
    atkPercent: 20
  })

  assert.ok(Math.abs(result.panelAtkPerBaseAtk - 24) < 1e-9)
  assert.ok(Math.abs(result.panelAtkPerBaseInt - 0.78) < 1e-9)
  assert.ok(Math.abs(result.equivalentBaseInt - 30.76923076923077) < 1e-9)
  assert.ok(Math.abs(result.equivalentPanelInt - 40) < 1e-9)

  // 把等量的基础力智加回去，面板物魔攻增量应与 1 点基础物魔攻相同
  const increasedPanelInt = (result.baseInt + result.equivalentBaseInt) * result.intRate
  const increasedPanelAtk = (increasedPanelInt / STAT_PANEL_DIVISOR) * result.baseAtk * result.atkRate
  assert.ok(Math.abs(increasedPanelAtk - 3000 - result.panelAtkPerBaseAtk) < 1e-9)
})

test('百分比为 0 时换算退化为直观比例', () => {
  const result = calculateStatConversion({
    panelInt: 2500,
    panelAtk: 1000,
    intPercent: 0,
    atkPercent: 0
  })

  assert.equal(result.baseInt, 2500)
  assert.equal(result.baseAtk, 100)
  assert.equal(result.panelAtkPerBaseAtk, 10)
  assert.equal(result.panelAtkPerBaseInt, 0.4)
  assert.equal(result.equivalentBaseInt, 25)
  assert.equal(result.equivalentPanelInt, 25)
})

test('魔法封印按 23/9 阈值推荐词条', () => {
  assert.deepEqual(MAGIC_SEAL_STATS, { atk: 9, int: 23 })

  const attackChoice = evaluateMagicSealChoice(2.6)
  assert.equal(attackChoice.recommended, 'atk')
  assert.ok(Math.abs(attackChoice.threshold - 23 / 9) < 1e-9)
  assert.ok(Math.abs(attackChoice.attackEquivalentInt - 23.4) < 1e-9)

  assert.equal(evaluateMagicSealChoice(2.5).recommended, 'int')
  // 等于判定线时按「不大于」处理，推荐力智
  assert.equal(evaluateMagicSealChoice(MAGIC_SEAL_STATS.int / MAGIC_SEAL_STATS.atk).recommended, 'int')
})

test('基础属性与百分比变化后可计算新的面板物魔攻', () => {
  const base = calculateStatConversion({
    panelInt: 5000,
    panelAtk: 3000,
    intPercent: 30,
    atkPercent: 20
  })
  const change = calculateStatChange({
    baseInt: base.baseInt,
    baseAtk: base.baseAtk,
    intPercent: 30,
    atkPercent: 20,
    deltaBaseInt: 100,
    deltaBaseAtk: 10,
    deltaIntPercent: 5,
    deltaAtkPercent: 5
  })

  assert.ok(Math.abs(change.oldPanelAtk - 3000) < 1e-9)
  assert.ok(Math.abs(change.newBaseInt - (base.baseInt + 100)) < 1e-9)
  assert.ok(Math.abs(change.newBaseAtk - (base.baseAtk + 10)) < 1e-9)
  assert.equal(change.newIntPercent, 35)
  assert.equal(change.newAtkPercent, 25)

  const expectedNewPanelAtk = (change.newPanelInt / STAT_PANEL_DIVISOR) * change.newBaseAtk * 1.25
  assert.ok(Math.abs(change.newPanelAtk - expectedNewPanelAtk) < 1e-9)
  assert.ok(change.panelAtkDelta > 0)
  assert.ok(change.panelAtkChangeRate > 0)
})

test('负向变化会返回负提升', () => {
  const base = calculateStatConversion({
    panelInt: 5000,
    panelAtk: 3000,
    intPercent: 30,
    atkPercent: 20
  })
  const change = calculateStatChange({
    baseInt: base.baseInt,
    baseAtk: base.baseAtk,
    intPercent: 30,
    atkPercent: 20,
    deltaBaseAtk: -20,
    deltaAtkPercent: -10
  })

  assert.ok(change.newPanelAtk < change.oldPanelAtk)
  assert.ok(change.panelAtkDelta < 0)
  assert.ok(change.panelAtkChangeRate < 0)
})

test('剑魔职业技能数据：物魔攻被动按独立乘区', () => {
  const branch = findClassBranch('female-swordman', 'demon-slayer')
  assert.ok(branch)
  assert.equal(branch.label, '契魔者（剑魔）')
  assert.equal(branch.atkPercentPassiveMultiplicative, true)
  assert.deepEqual(branch.passiveSkills.map(skill => [skill.label, skill.stats]), [
    ['魔剑控制', { atkPercent: 18.2 }],
    ['威慑本能', { skillAttack: 14 }],
    ['幻影随行', { skillAttack: 14 }]
  ])
  assert.deepEqual(branch.activeSkills.map(skill => [skill.label, skill.stats, skill.defaultActive]), [
    ['唤魔狂暴', { skillAttack: 13 }, true]
  ])
  const passive = sumSkillStats(branch.passiveSkills)
  assert.equal(passive.atkPercent, 18.2)
  assert.equal(passive.skillAttack, 28)
  assert.equal(sumSkillStats(branch.activeSkills).skillAttack, 13)
  // 其他职业的物魔攻被动仍按常规加算
  assert.notEqual(findClassBranch('swordman', 'berserker').atkPercentPassiveMultiplicative, true)
})

test('剑魔物魔攻被动按 (1 + 百分比) × (1 + 被动) 独立乘区', () => {
  const added = calculateStatConversion({ panelInt: 5000, panelAtk: 3000, intPercent: 30, atkPercent: 20 })
  const multiplied = calculateStatConversion({
    panelInt: 5000,
    panelAtk: 3000,
    intPercent: 30,
    atkPercent: 20,
    atkPercentMultiplier: 1.182
  })
  assert.ok(Math.abs(multiplied.atkRate - 1.2 * 1.182) < 1e-9)
  assert.ok(Math.abs(multiplied.baseAtk - (3000 * STAT_PANEL_DIVISOR) / (5000 * 1.2 * 1.182)) < 1e-9)
  assert.ok(multiplied.baseAtk < added.baseAtk)

  const panel = calculateFilmPanel({
    panelInt: 5000,
    panelAtk: 3000,
    intPercent: 30,
    atkPercent: 20,
    atkPercentMultiplier: 1.182,
    filmStats: { ...createEmptyFilmStats(), atkPercent: 8 }
  })
  assert.ok(Math.abs(panel.newPanelAtk - (panel.newPanelInt / STAT_PANEL_DIVISOR) * panel.newBaseAtk * 1.28 * 1.182) < 1e-9)
})

test('龙鳞套装技攻按整千力智与层数向下取整', () => {
  assert.deepEqual(DRAGON_SCALE, {
    strengthStep: 1000,
    basePerLayer: 1,
    perThousand: 0.07,
    tiers: [
      { grade: '史诗', layers: 70, buffCap: 9500 },
      { grade: '传世', layers: 90, buffCap: 10500 },
      { grade: '超凡', layers: 120, buffCap: 11500 }
    ]
  })

  const result = calculateDragonScaleSkillAttack({
    strength: 22777,
    layers: 70
  })
  assert.equal(result.strengthTier, 22)
  assert.ok(Math.abs(result.perLayer - 2.54) < 1e-9)
  assert.ok(Math.abs(result.rawSetSkillAttack - 177.8) < 1e-9)
  assert.equal(result.setSkillAttack, 177)

  assert.equal(calculateDragonScaleSkillAttack({ strength: 22999, layers: 70 }).setSkillAttack, 177)
  assert.equal(calculateDragonScaleSkillAttack({ strength: 23000, layers: 70 }).setSkillAttack, 182)
  assert.equal(calculateDragonScaleSkillAttack({ strength: 22777, layers: 69 }).setSkillAttack, 175)
  assert.equal(calculateDragonScaleSkillAttack({ strength: 22777, layers: 90 }).setSkillAttack, 228)
  assert.equal(calculateDragonScaleSkillAttack({ strength: 22777, layers: 120 }).setSkillAttack, 304)

  // 120 × (1 + 15 × 0.07) 数学上是 246，不能被浮点误差 floor 成 245
  const exactBoundary = calculateDragonScaleSkillAttack({ strength: 15000, layers: 120 })
  assert.ok(Math.abs(exactBoundary.perLayer - 2.05) < 1e-9)
  assert.ok(Math.abs(exactBoundary.rawSetSkillAttack - 246) < 1e-9)
  assert.equal(exactBoundary.setSkillAttack, 246)
})

test('技能被动技攻快速档位与龙鳞成长提示计算', () => {
  assert.deepEqual(PASSIVE_SKILL_ATTACK_PRESETS, [14, 27])
  assert.deepEqual(BUFF_SKILL_ATTACK_PRESETS, [12.5, 13])
  assert.deepEqual(FILM_SKILL_ATTACK_PRESETS, [2.5, 2.5, 5])
  assert.ok(Math.abs(calculateEquipmentSkillAttackProduct(FILM_SKILL_ATTACK_PRESETS) - 10.315625) < 1e-9)

  const progress = calculateDragonProgress({
    strength: 22777,
    layers: 70,
    intPercent: 30,
    setSkillAttack: 177,
    baseEquipmentSkillAttack: 0,
    filmSkillAttack: 0,
    buffCap: 9500
  })
  assert.equal(progress.nextTierPanelInt, 23000)
  assert.equal(progress.nextTierBaseInt, 172)
  // 或提升力智加成到下一档：Δ进图力智 = (strength / rate) × Δ力智%
  const nextTierRate = 1 + 30 / 100
  const expectedNextTierIntPercent = (progress.nextTierPanelInt - 22777) * nextTierRate / 22777 * 100
  assert.ok(Math.abs(progress.nextTierIntPercent - expectedNextTierIntPercent) < 1e-9)
  const expectedEquipmentSkillAttack = ((1 + 9500 / 100) / (1 + 177 / 100) - 1) * 100
  assert.ok(Math.abs(progress.capEquipmentSkillAttack - expectedEquipmentSkillAttack) < 1e-9)
  assert.ok(Math.abs(progress.targetSetSkillAttack - 9500) < 1e-9)
  assert.equal(progress.capBaseInt, 1463249)
  // 或提升力智加成（乘在当前基础力智上）到同一档：Δ进图力智 = (strength / rate) × Δ力智%
  const capRate = 1 + 30 / 100
  const expectedCapIntPercent = (progress.capBaseInt * capRate) / (22777 / capRate) * 100
  assert.ok(Math.abs(progress.capIntPercent - expectedCapIntPercent) < 0.01)

  const nearCap = calculateDragonProgress({
    strength: 23766.18,
    layers: 90,
    intPercent: 0,
    setSkillAttack: 234,
    baseEquipmentSkillAttack: 2989.473684210526,
    filmSkillAttack: 2.5,
    buffCap: 10500
  })
  assert.ok(Math.abs(nearCap.capEquipmentSkillAttack - 0.2192233308759839) < 1e-9)
  // 力智加成为 0 时 rate=1，所需提升 ≈ 234 / 23766.18 × 100
  assert.ok(Math.abs(nearCap.capIntPercent - 0.9838) < 1e-3)
})

test('基础装备技攻、装备总技攻与最终技攻按技攻公式计算', () => {
  const totals = calculateSkillAttackTotals({
    standingSkillAttack: 100,
    passiveSkillAttack: 0,
    dragonScaleSkillAttack: 177,
    filmSkillAttack: 2.5
  })

  assert.equal(totals.baseEquipmentSkillAttack, 100)
  assert.ok(Math.abs(totals.equipmentSkillAttack - 467.85) < 1e-9)
  assert.ok(Math.abs(totals.finalSkillAttack - 467.85) < 1e-9)

  const reference = calculateSkillAttackTotals({
    standingSkillAttack: 0,
    passiveSkillAttack: 0,
    dragonScaleSkillAttack: 177,
    filmSkillAttack: 2.5
  })
  assert.ok(Math.abs(reference.equipmentSkillAttack - 183.925) < 1e-9)

  const withPassive = calculateSkillAttackTotals({
    standingSkillAttack: 100,
    passiveSkillAttack: 100,
    dragonScaleSkillAttack: 0,
    filmSkillAttack: 0
  })
  assert.equal(withPassive.baseEquipmentSkillAttack, 0)
  assert.equal(withPassive.equipmentSkillAttack, 0)
  assert.equal(withPassive.finalSkillAttack, 100)
})

// ---------- 伤害倍率计算 ----------

test('伤害倍率的固定数值符合游戏口径', () => {
  assert.equal(BASE_CRIT_DAMAGE_BONUS_RATE, 50)
  assert.equal(ELEMENT_ATTACK_BASE_DAMAGE_RATE, 5)
  assert.equal(ELEMENT_STRENGTH_PER_100_PERCENT, 220)
  assert.equal(MAX_CRIT_RATE, 100)
  assert.equal(DAMAGE_SKILL_ATTACK_RATE, 100)
})

test('有效属强与属强乘区按 1 + 5% + 有效属强/220 计算', () => {
  const element = calculateElementDamageMultiplier({
    elementalStrength: 300,
    elementalResistance: 80
  })
  assert.equal(element.effectiveStrength, 220)
  assert.ok(Math.abs(element.multiplier - 2.05) < 1e-9)

  // 怪物属抗允许为负数（减抗），等效于提高有效属强
  const negativeResistance = calculateElementDamageMultiplier({
    elementalStrength: 200,
    elementalResistance: -20
  })
  assert.equal(negativeResistance.effectiveStrength, 220)
  assert.ok(Math.abs(negativeResistance.multiplier - 2.05) < 1e-9)

  const noElement = calculateElementDamageMultiplier({
    elementalStrength: 0,
    elementalResistance: 0
  })
  assert.ok(Math.abs(noElement.multiplier - 1.05) < 1e-9)
})

test('暴击乘区按暴击率与基础 50% 暴伤计算期望值', () => {
  // 满暴击且面板 +100% 暴伤时，实际暴击伤害为 1 × (1 + 50% + 100%) = 2.5 倍
  const fullCrit = calculateCritDamageMultiplier({
    critRate: 100,
    critDamageBonus: 100
  })
  assert.equal(fullCrit.totalCritDamage, 150)
  assert.equal(fullCrit.multiplier, 2.5)

  const halfCrit = calculateCritDamageMultiplier({
    critRate: 50,
    critDamageBonus: 0
  })
  assert.equal(halfCrit.totalCritDamage, 50)
  assert.ok(Math.abs(halfCrit.multiplier - 1.25) < 1e-9)
})

test('多条技攻按乘算合并', () => {
  assert.ok(Math.abs(calculateSkillAttackMultiplier([10, 20]) - 1.32) < 1e-9)
  assert.equal(calculateSkillAttackMultiplier([]), 1)
})

test('异常伤害作为独立乘区与黄白字乘算', () => {
  const withoutAbnormal = calculateDamageMultiplier({})
  const withAbnormal = calculateDamageMultiplier({ abnormalDamage: 30 })

  assert.ok(Math.abs(withAbnormal.abnormalMultiplier - 1.3) < 1e-9)
  assert.ok(
    Math.abs(withAbnormal.finalMultiplier / withoutAbnormal.finalMultiplier - 1.3) < 1e-9
  )
})

test('属性伤害与属性白字同义，按属强乘区折算后计入白字乘区', () => {
  const result = calculateDamageMultiplier({
    elementalWhite: 20,
    elementalStrength: 220,
    elementalResistance: 0
  })

  // 属性白字 20% × 属强乘区 2.05 = 41%，只放大白字乘区，不存在独立的属性伤害乘区
  assert.ok(Math.abs(result.elementalWhiteDamage - 41) < 1e-9)
  assert.ok(Math.abs(result.whiteMultiplier - 1.41) < 1e-9)
  assert.equal(result.elementalDamageMultiplier, undefined)
})

test('站街技攻、被动技攻、buff技攻按面板技攻口径折算', () => {
  // 站街技攻 100%、被动 14%：还原为基础装备技攻 75.4386%，再乘回被动 = 200%
  const standing = calculatePanelSkillAttackMultiplier({
    standingSkillAttack: 100,
    passiveSkillAttack: 14
  })
  assert.ok(Math.abs(standing.baseEquipmentSkillAttack - ((2 / 1.14) - 1) * 100) < 1e-9)
  assert.ok(Math.abs(standing.multiplier - 2) < 1e-9)

  // 进图主动释放 12.5% buff：技能技攻击部分变为 1 + 14% + 12.5% = 1.265
  const withBuff = calculatePanelSkillAttackMultiplier({
    standingSkillAttack: 100,
    passiveSkillAttack: 14,
    buffSkillAttack: 12.5,
    buffSkillAttackActive: true
  })
  assert.ok(Math.abs(withBuff.effectiveSkillAttack - 26.5) < 1e-9)
  assert.ok(Math.abs(withBuff.multiplier - (2 / 1.14) * 1.265) < 1e-9)

  // 未勾选进图释放时不计算 buff
  const withoutBuff = calculatePanelSkillAttackMultiplier({
    standingSkillAttack: 100,
    passiveSkillAttack: 14,
    buffSkillAttack: 12.5,
    buffSkillAttackActive: false
  })
  assert.ok(Math.abs(withoutBuff.multiplier - 2) < 1e-9)

  // 额外技攻在装备技攻部分乘算：100% 站街 + 10% 额外 = 220%
  const withExtra = calculatePanelSkillAttackMultiplier({
    standingSkillAttack: 100,
    passiveSkillAttack: 14,
    extraSkillAttackEntries: [10]
  })
  assert.ok(Math.abs(withExtra.multiplier - 2.2) < 1e-9)
})

test('伤害倍率汇总黄字、白字、暴击、属性与技攻乘区', () => {
  const result = calculateDamageMultiplier({
    yellowDamage: 10,
    whiteDamage: 20,
    critRate: 50,
    critDamageBonus: 100,
    elementalStrength: 220,
    elementalResistance: 0,
    elementalWhite: 20,
    skillAttackEntries: [10, 20]
  })

  // 属性乘区 = 1.05 + 220 / 220 = 2.05；属性白字 20% 实际为 41%
  assert.ok(Math.abs(result.elementMultiplier - 2.05) < 1e-9)
  assert.ok(Math.abs(result.elementalWhiteDamage - 41) < 1e-9)
  assert.ok(Math.abs(result.totalWhiteDamage - 61) < 1e-9)
  assert.ok(Math.abs(result.whiteMultiplier - 1.61) < 1e-9)
  assert.ok(Math.abs(result.critMultiplier - 1.75) < 1e-9)

  // 1.1 × 1.61 × 1.75 × 2.05 × 1.32
  assert.ok(Math.abs(result.finalMultiplier - 8.3865705) < 1e-9)
  assert.ok(Math.abs(result.finalIncrease - 7.3865705) < 1e-9)
})

test('100% 物魔攻技能预期伤害 = 攻击力 × 最终倍率', () => {
  const result = calculateExpectedDamage({
    attack: 1000,
    yellowDamage: 10,
    whiteDamage: 20,
    critRate: 50,
    critDamageBonus: 100,
    elementalStrength: 220,
    elementalResistance: 0,
    elementalWhite: 20,
    skillAttackEntries: [10, 20]
  })

  assert.equal(result.skillDamage, 1000)
  assert.ok(Math.abs(result.expectedDamage - 8386.5705) < 1e-6)
})

test('已保存记录与当前预期伤害的比较返回带符号变化率', () => {
  assert.ok(Math.abs(calculateDamageDifferenceRate(1100, 1000) - 0.1) < 1e-9)
  assert.ok(Math.abs(calculateDamageDifferenceRate(900, 1000) + 0.1) < 1e-9)
  assert.equal(calculateDamageDifferenceRate(1000, 1000), 0)
  assert.equal(calculateDamageDifferenceRate(1000, 0), null)
  assert.equal(calculateDamageDifferenceRate(null, 1000), null)
})

const makeDamageRecord = (index) => ({
  id: `damage-record-${index}`,
  savedAt: 1000 + index,
  attack: 3000 + index,
  panelInt: 5000 + index,
  panelAtk: 3000 + index,
  intPercent: 30,
  atkPercent: 20,
  yellowDamage: 10,
  whiteDamage: 20,
  abnormalDamage: 13,
  critRate: 50,
  critDamageBonus: 100,
  elementalStrength: 220,
  elementalResistance: 0,
  elementalWhite: 20,
  standingSkillAttack: 100,
  passiveSkillAttack: 14,
  buffSkillAttack: 12.5,
  buffSkillAttackActive: true,
  skillAttackEntries: [10, 20],
  filmSelections: {
    weapon: { enabled: true, word1: 'damage', word2: 'skillAttack' }
  }
})

test('伤害倍率词条记录上限为 20 条，超出后删除最早记录', () => {
  assert.equal(MAX_SAVED_DAMAGE_RECORDS, 20)

  const records = Array.from({ length: MAX_SAVED_DAMAGE_RECORDS }, (_, i) => makeDamageRecord(i))
  const next = addDamageRecord(records, makeDamageRecord(20))

  assert.equal(next.length, MAX_SAVED_DAMAGE_RECORDS)
  assert.equal(next[0].id, 'damage-record-20')
  assert.ok(!next.some(record => record.id === `damage-record-${MAX_SAVED_DAMAGE_RECORDS - 1}`))
})

test('异常伤害倍率记录会被过滤', () => {
  const records = [
    makeDamageRecord(0),
    null,
    { ...makeDamageRecord(1), attack: '3000' },
    { ...makeDamageRecord(2), yellowDamage: -1 },
    { ...makeDamageRecord(3), abnormalDamage: -1 },
    { ...makeDamageRecord(4), skillAttackEntries: [10, Number.NaN] },
    { ...makeDamageRecord(5), savedAt: 1e308 }
  ]

  const normalized = normalizeDamageRecords(records)
  assert.equal(normalized.length, 1)
  assert.equal(normalized[0].id, 'damage-record-0')
  assert.equal(normalizeDamageRecords('not-an-array').length, 0)
})

test('旧版伤害倍率记录缺少新增字段时按默认值兼容', () => {
  const legacyRecord = { ...makeDamageRecord(0) }
  delete legacyRecord.abnormalDamage
  delete legacyRecord.standingSkillAttack
  delete legacyRecord.passiveSkillAttack
  delete legacyRecord.buffSkillAttack
  delete legacyRecord.buffSkillAttackActive
  delete legacyRecord.panelInt
  delete legacyRecord.panelAtk
  delete legacyRecord.intPercent
  delete legacyRecord.atkPercent
  delete legacyRecord.filmSelections
  delete legacyRecord.film80Selections
  delete legacyRecord.quickSelectState

  const normalized = normalizeDamageRecords([legacyRecord])
  assert.equal(normalized.length, 1)
  assert.equal(normalized[0].abnormalDamage, 0)
  assert.equal(normalized[0].standingSkillAttack, 0)
  assert.equal(normalized[0].passiveSkillAttack, 0)
  assert.equal(normalized[0].buffSkillAttack, 0)
  assert.equal(normalized[0].buffSkillAttackActive, false)
  assert.equal(normalized[0].panelInt, null)
  assert.equal(normalized[0].panelAtk, null)
  assert.equal(normalized[0].intPercent, 0)
  assert.equal(normalized[0].atkPercent, 0)
  assert.equal(normalized[0].filmSelections, null)
  assert.equal(normalized[0].film80Selections, null)
  assert.equal(normalized[0].quickSelectState, null)
})

test('80级防具贴膜选择随记录保存与恢复', () => {
  const film80Selections = {
    shoulder: 'huamian-legacy',
    top: 'huajin-epic',
    pants: null,
    belt: 'huajin-artifact',
    shoes: 'huamian-artifact'
  }
  const records = addDamageRecord([], { ...makeDamageRecord(0), film80Selections })
  assert.equal(records.length, 1)
  assert.deepEqual(records[0].film80Selections, film80Selections)

  // 持久化后重新读取仍需保留80级贴膜选择
  const reloaded = normalizeDamageRecords(JSON.parse(JSON.stringify(records)))
  assert.deepEqual(reloaded[0].film80Selections, film80Selections)

  // 非对象类型会被过滤
  assert.equal(normalizeDamageRecords([{ ...makeDamageRecord(1), film80Selections: 'bad' }]).length, 0)
})

test('快速选择的力智/物魔攻勾选状态随记录保存与恢复', () => {
  const quickSelectState = {
    int: { top: 60, film: true, accessory: 40, setPotential: null },
    atk: { weapon: 80, weaponCostume: 10, pants: 62, film: true, earring: null, halo: true },
    setPotentialGrade: '传世',
    setPotentialLevel: 'Ⅳ'
  }
  const records = addDamageRecord([], { ...makeDamageRecord(0), quickSelectState })
  assert.equal(records.length, 1)
  assert.deepEqual(records[0].quickSelectState, quickSelectState)

  // 持久化后重新读取仍需保留勾选状态
  const reloaded = normalizeDamageRecords(JSON.parse(JSON.stringify(records)))
  assert.deepEqual(reloaded[0].quickSelectState, quickSelectState)
})

test('自定义属性微调随记录保存与恢复', () => {
  const customAdjustments = {
    flatInt: -120,
    flatAtk: 13,
    critValue: 41.4,
    elementalStrength: 16,
    damageBonus: 4.5,
    additionalDamage: -2,
    intPercent: 3,
    atkPercent: -1
  }
  const records = addDamageRecord([], { ...makeDamageRecord(0), customAdjustments })
  assert.equal(records.length, 1)
  assert.deepEqual(records[0].customAdjustments, customAdjustments)

  // 持久化后重新读取仍需保留，缺失时按 null 兼容旧记录
  const reloaded = normalizeDamageRecords(JSON.parse(JSON.stringify(records)))
  assert.deepEqual(reloaded[0].customAdjustments, customAdjustments)
  const legacy = { ...makeDamageRecord(1) }
  delete legacy.customAdjustments
  assert.equal(normalizeDamageRecords([legacy])[0].customAdjustments, null)
})

test('旧版记录中的属性伤害合并进属性白字', () => {
  const legacyRecord = { ...makeDamageRecord(0), elementalDamage: 2 }
  const normalized = normalizeDamageRecords([legacyRecord])

  assert.equal(normalized.length, 1)
  assert.equal(normalized[0].elementalWhite, 22)
  assert.equal('elementalDamage' in normalized[0], false)
})

// ---------- 75级贴膜 ----------

test('75级贴膜字典仅保留武器/首饰/特殊装备，防具贴膜已下线', () => {
  assert.equal(CRIT_VALUE_PER_CRIT_RATE, 41.4)
  assert.equal(FILM_SLOTS.length, 7)
  assert.equal(FILM_TOTAL_SLOT_COUNT, 12)
  assert.deepEqual(FILM_GROUPS.map(group => group.label), ['武器', '首饰', '特殊装备'])
  assert.equal(FILM_GROUPS.some(group => group.key === 'armor'), false)
  assert.equal(FILM_SLOTS.some(slot => ['shoulder', 'top', 'pants', 'belt', 'shoes'].includes(slot.key)), false)

  const byKey = Object.fromEntries(FILM_SLOTS.map(slot => [slot.key, slot]))
  assert.deepEqual(byKey.weapon.word1Options.map(option => option.label), [
    '力智 +200',
    '属强 +20',
    '伤害 +10%',
    '附加伤害 +10%'
  ])
  assert.deepEqual(byKey.weapon.word1Options[0].stats, { flatInt: 200 })
  assert.deepEqual(byKey.weapon.word2Options.map(option => option.label), ['技攻 +5%', '异常伤害 +5%'])
  assert.deepEqual(byKey.weapon.word2Options[0].stats, { skillAttack: 5 })
  assert.deepEqual(byKey.necklace.word2Options.map(option => option.label), ['物魔攻 +7%', '物魔攻 +8%', '属强 +16'])
  assert.deepEqual(byKey.ring.word2Options.map(option => option.label), ['附加伤害 +6%', '附加伤害 +7%', '属强 +16'])
  assert.deepEqual(byKey.bracelet.word2Options.map(option => option.label), ['技攻 +2.5%', '异常伤害 +1.8%'])
  assert.deepEqual(byKey.bracelet.word2Options[1].stats, { abnormalDamage: 1.8 })
  assert.deepEqual(byKey.earring.word2Options.map(option => option.label), ['技攻 +2.5%', '异常伤害 +1.8%'])
  assert.deepEqual(byKey.earring.word2Options[1].stats, { abnormalDamage: 1.8 })

  // 旧防具贴膜数据仅用于迁移
  assert.deepEqual(LEGACY_75_ARMOR_FILM_SLOTS.map(slot => slot.label), ['头肩', '上衣', '下装', '腰带', '鞋'])
  const legacyTop = LEGACY_75_ARMOR_FILM_SLOTS.find(slot => slot.key === 'top')
  assert.deepEqual(legacyTop.word2Options.map(option => option.label), ['伤害 +5%', '异常伤害 +1.8%'])
  const legacyShoulder = LEGACY_75_ARMOR_FILM_SLOTS.find(slot => slot.key === 'shoulder')
  assert.deepEqual(legacyShoulder.word2Options.map(option => option.label), ['力智 +5%', '属性白字 +2%'])
  assert.deepEqual(legacyShoulder.word2Options[1].stats, { elementalWhite: 2 })
})

test('贴膜词条按已启用部位汇总，未启用部位不计入', () => {
  const selections = {
    weapon: { enabled: true, word1: 'damage', word2: 'skillAttack' },
    bracelet: { enabled: true, word1: 'damage', word2: 'abnormal' },
    necklace: { enabled: false, word1: 'critDamage', word2: 'atk7' }
  }
  const stats = aggregateFilmStats(selections)

  assert.equal(stats.selectedSlotCount, 2)
  assert.equal(stats.flatInt, 0)
  assert.equal(stats.elementalStrength, 0)
  assert.equal(stats.damageBonus, 12) // 武器10 + 手镯词条1 2
  assert.equal(stats.additionalDamage, 0)
  assert.equal(stats.abnormalDamage, 1.8)
  assert.equal(stats.skillAttack, 5)
  assert.ok(Math.abs(stats.critRateIncrease) < 1e-9)

  const necklaceStats = aggregateFilmStats({
    necklace: { enabled: true, word1: 'atk', word2: 'atk7' }
  })
  assert.equal(necklaceStats.flatAtk, 13)
  assert.equal(necklaceStats.atkPercent, 7)

  const critDamageStats = aggregateFilmStats({
    bracelet: { enabled: true, word1: 'critDamage', word2: null }
  })
  assert.equal(critDamageStats.critDamageBonus, 3)
})

test('贴膜词条里的多条技攻按乘算合并', () => {
  const stats = aggregateFilmStats({
    weapon: { enabled: true, word1: 'damage', word2: 'skillAttack' },
    bracelet: { enabled: true, word1: 'damage', word2: 'skillAttack' },
    earring: { enabled: true, word1: 'damage', word2: 'skillAttack' }
  })

  // 5% / 2.5% / 2.5% 乘算后约 10.33%，不是相加的 10%
  assert.ok(Math.abs(stats.skillAttack - (1.05 * 1.025 * 1.025 - 1) * 100) < 1e-9)
  assert.ok(stats.skillAttack > 10.3 && stats.skillAttack < 10.4)
})

test('贴膜词条支持单选或取消', () => {
  const single = aggregateFilmStats({
    weapon: { enabled: true, word1: 'damage', word2: null }
  })
  assert.equal(single.selectedSlotCount, 1)
  assert.equal(single.damageBonus, 10)
  assert.equal(single.skillAttack, 0)

  const cleared = aggregateFilmStats({
    weapon: { enabled: false, word1: null, word2: null }
  })
  assert.equal(cleared.selectedSlotCount, 0)
  assert.equal(cleared.damageBonus, 0)
})

test('贴膜固定/百分比属性计算进图力智与物魔攻', () => {
  const stats = {
    ...createEmptyFilmStats(),
    flatInt: 200,
    intPercent: 5,
    flatAtk: 13,
    atkPercent: 8
  }
  const result = calculateFilmPanel({
    panelInt: 5000,
    panelAtk: 3000,
    intPercent: 30,
    atkPercent: 20,
    filmStats: stats
  })

  // 基础力智 3846.1538，进图力智 (3846.1538+200)×1.35 = 5462.3077
  assert.ok(Math.abs(result.baseInt - 5000 / 1.3) < 1e-9)
  assert.ok(Math.abs(result.newPanelInt - (5000 / 1.3 + 200) * 1.35) < 1e-9)
  assert.ok(Math.abs(result.baseAtk - 125) < 1e-9)
  assert.ok(Math.abs(result.newBaseAtk - 138) < 1e-9)
  const expectedPanelAtk = ((5000 / 1.3 + 200) * 1.35 / 250) * 138 * 1.28
  assert.ok(Math.abs(result.newPanelAtk - expectedPanelAtk) < 1e-9)
})

// ---------- 80级防具贴膜 ----------

test('80级防具贴膜字典：花冕/花烬 × 神器/史诗/传世 共 30 条属性', () => {
  assert.deepEqual(FILM_80_ARMOR_SLOTS.map(slot => slot.label), ['头肩', '上衣', '下装', '腰带', '鞋'])
  assert.deepEqual(FILM_80_SERIES.map(series => series.label), ['花冕系列', '花烬系列'])
  assert.deepEqual(FILM_80_GRADES.map(grade => grade.label), ['神器', '史诗', '传世'])
  assert.deepEqual(FILM_80_OPTIONS.map(option => option.key), [
    'huamian-artifact',
    'huamian-epic',
    'huamian-legacy',
    'huajin-artifact',
    'huajin-epic',
    'huajin-legacy'
  ])

  const expectedSlots = {
    'huamian-artifact': {
      shoulder: { damageBonus: 10, intPercent: 7 },
      top: { intPercent: 16 },
      pants: { intPercent: 7, atkPercent: 10 },
      belt: { damageBonus: 10, intPercent: 7 },
      shoes: { critDamageBonus: 13, intPercent: 7 }
    },
    'huamian-epic': {
      shoulder: { damageBonus: 11, intPercent: 8 },
      top: { intPercent: 18 },
      pants: { intPercent: 8, atkPercent: 11 },
      belt: { damageBonus: 11, intPercent: 8 },
      shoes: { critDamageBonus: 14, intPercent: 8 }
    },
    'huamian-legacy': {
      shoulder: { damageBonus: 12, intPercent: 8 },
      top: { intPercent: 19 },
      pants: { intPercent: 8, atkPercent: 12 },
      belt: { damageBonus: 12, intPercent: 8 },
      shoes: { critDamageBonus: 15, intPercent: 8 }
    },
    'huajin-artifact': {
      shoulder: { damageBonus: 11, critValue: 70 },
      top: { intPercent: 10, critValue: 70 },
      pants: { atkPercent: 11, critValue: 70 },
      belt: { damageBonus: 11, critValue: 70 },
      shoes: { critDamageBonus: 15, critValue: 70 }
    },
    'huajin-epic': {
      shoulder: { damageBonus: 12, critValue: 80 },
      top: { intPercent: 11, critValue: 80 },
      pants: { atkPercent: 12, critValue: 80 },
      belt: { damageBonus: 12, critValue: 80 },
      shoes: { critDamageBonus: 16, critValue: 80 }
    },
    'huajin-legacy': {
      shoulder: { damageBonus: 13, critValue: 80 },
      top: { intPercent: 12, critValue: 80 },
      pants: { atkPercent: 13, critValue: 80 },
      belt: { damageBonus: 13, critValue: 80 },
      shoes: { critDamageBonus: 17, critValue: 80 }
    }
  }
  Object.entries(expectedSlots).forEach(([key, slots]) => {
    assert.deepEqual(FILM_80_OPTION_MAP[key].slots, slots)
  })
})

test('80级防具贴膜按部位汇总属性，暴击值换算暴击率', () => {
  const stats = aggregateFilm80Stats({
    shoulder: 'huamian-legacy', // 黄字12% 力智8%
    top: 'huajin-epic', // 力智11% 暴击80
    pants: 'huajin-legacy', // 物魔攻13% 暴击80
    belt: null,
    shoes: 'huamian-artifact' // 暴伤13% 力智7%
  })

  assert.equal(stats.selectedSlotCount, 4)
  assert.equal(stats.damageBonus, 12)
  assert.equal(stats.intPercent, 8 + 11 + 7)
  assert.equal(stats.atkPercent, 13)
  assert.equal(stats.critValue, 160)
  assert.equal(stats.critDamageBonus, 13)
  assert.ok(Math.abs(stats.critRateIncrease - 160 / CRIT_VALUE_PER_CRIT_RATE) < 1e-9)
  assert.equal(stats.flatInt, 0)
  assert.equal(stats.skillAttack, 0)

  const empty = aggregateFilm80Stats({})
  assert.equal(empty.selectedSlotCount, 0)
  assert.equal(empty.intPercent, 0)
  // 非法选项、非防具部位与非字符串选择都会被忽略
  const invalid = aggregateFilm80Stats({ shoulder: 'not-a-film', weapon: 'huamian-legacy', top: 123 })
  assert.equal(invalid.selectedSlotCount, 0)
})

test('80级防具贴膜选择默认全空并过滤非法选项', () => {
  assert.deepEqual(createFilm80Selections(), {
    shoulder: null,
    top: null,
    pants: null,
    belt: null,
    shoes: null
  })

  const normalized = normalizeFilm80Selections({
    shoulder: 'huajin-epic',
    top: 'bad-key',
    pants: null,
    belt: 'huamian-legacy',
    shoes: 123
  })
  assert.deepEqual(normalized, {
    shoulder: 'huajin-epic',
    top: null,
    pants: null,
    belt: 'huamian-legacy',
    shoes: null
  })
  assert.deepEqual(normalizeFilm80Selections(null), createFilm80Selections())
})

test('80级贴膜与75级非防具贴膜按部位并存，旧75防具贴膜选择被移除', () => {
  const resolved = resolveFilmSlotConflicts({
    weapon: { enabled: true, word1: 'damage', word2: 'skillAttack' },
    bracelet: { enabled: true, word1: 'damage', word2: 'abnormal' },
    shoulder: { enabled: true, word1: 'damage', word2: 'intPercent' }
  }, {
    shoulder: 'huamian-legacy'
  })

  assert.equal('shoulder' in resolved.filmSelections, false)
  assert.equal(resolved.filmSelections.weapon.enabled, true)
  assert.equal(resolved.filmSelections.weapon.word1, 'damage')
  assert.equal(resolved.filmSelections.bracelet.enabled, true)
  assert.equal(resolved.film80Selections.shoulder, 'huamian-legacy')
})

test('旧75级防具贴膜选择迁移到自定义属性微调并移除防具选择', () => {
  const migrated = migrateLegacyArmorFilmSelections({
    weapon: { enabled: true, word1: 'damage', word2: 'skillAttack' },
    shoulder: { enabled: true, word1: 'damage', word2: 'intPercent' },
    top: { enabled: true, word1: 'critValue', word2: 'abnormal' },
    pants: { enabled: true, word1: 'int', word2: 'elementalWhite' },
    belt: { enabled: false, word1: 'atk', word2: 'intPercent' },
    shoes: { enabled: true, word1: 'atk', word2: 'elementalWhite' }
  }, {
    damageBonus: 3,
    flatInt: 10,
    elementalWhite: 1
  })

  assert.equal(migrated.migrated, true)
  // 防具部位全部从贴膜选择中移除，非防具部位保留
  assert.deepEqual(Object.keys(migrated.filmSelections), ['weapon'])
  assert.equal(migrated.filmSelections.weapon.enabled, true)
  // 词条1/词条2 按 stats 累加到已有微调上
  assert.equal(migrated.customAdjustments.damageBonus, 5) // 原有3 + 头肩词条1 2
  assert.equal(migrated.customAdjustments.intPercent, 5)
  assert.equal(migrated.customAdjustments.critValue, 40)
  assert.equal(migrated.customAdjustments.abnormalDamage, 1.8)
  assert.equal(migrated.customAdjustments.flatInt, 50) // 原有10 + 下装词条1 40
  assert.equal(migrated.customAdjustments.elementalWhite, 5) // 原有1 + 下装2 + 鞋2
  assert.equal(migrated.customAdjustments.flatAtk, 13)
  // 停用部位不计入
  assert.equal(migrated.customAdjustments.atkPercent, 0)

  // 再迁移一次不会重复累加
  const again = migrateLegacyArmorFilmSelections(migrated.filmSelections, migrated.customAdjustments)
  assert.equal(again.migrated, false)
  assert.deepEqual(again.customAdjustments, migrated.customAdjustments)
})

test('旧伤害倍率记录加载时把75防具贴膜迁移到自定义微调', () => {
  const legacyRecord = {
    ...makeDamageRecord(0),
    filmSelections: {
      weapon: { enabled: true, word1: 'damage', word2: 'skillAttack' },
      shoulder: { enabled: true, word1: 'damage', word2: 'intPercent' },
      top: { enabled: true, word1: 'critValue', word2: 'damage' }
    },
    customAdjustments: { damageBonus: 1 }
  }
  const normalized = normalizeDamageRecords([legacyRecord])

  assert.equal(normalized.length, 1)
  assert.equal('shoulder' in normalized[0].filmSelections, false)
  assert.equal('top' in normalized[0].filmSelections, false)
  assert.equal(normalized[0].filmSelections.weapon.enabled, true)
  assert.equal(normalized[0].customAdjustments.damageBonus, 8) // 原有1 + 头肩词条1 2 + 上衣词条2 5
  assert.equal(normalized[0].customAdjustments.intPercent, 5)
  assert.equal(normalized[0].customAdjustments.critValue, 40)

  // 再次归一化不重复累加
  const again = normalizeDamageRecords(normalized)
  assert.deepEqual(again[0].customAdjustments, normalized[0].customAdjustments)
  assert.deepEqual(again[0].filmSelections, normalized[0].filmSelections)
})

test('80级防具贴膜站街生效：力智%/物魔攻%计入站街总百分比，不重复作为进图增量', () => {
  const stats = aggregateFilm80Stats({
    shoulder: 'huamian-legacy', // 黄字12% 力智8%
    pants: 'huajin-artifact' // 物魔攻11% 暴击70
  })
  assert.equal(stats.intPercent, 8)
  assert.equal(stats.atkPercent, 11)

  // 80级贴膜的力智%/物魔攻%已经包含在站街总百分比中
  const standingIntPercent = 30 + stats.intPercent
  const standingAtkPercent = 20 + stats.atkPercent
  const inDungeon = toInDungeonFilm80Stats(stats)
  assert.equal(inDungeon.intPercent, 0)
  assert.equal(inDungeon.atkPercent, 0)
  assert.equal(inDungeon.damageBonus, 12)
  assert.equal(inDungeon.critValue, 70)

  const panel = calculateFilmPanel({
    panelInt: 5000,
    panelAtk: 3000,
    intPercent: standingIntPercent,
    atkPercent: standingAtkPercent,
    filmStats: inDungeon
  })
  // 站街面板已含80级贴膜的力智%/物魔攻%，进图不应再次放大
  assert.ok(Math.abs(panel.baseInt - 5000 / 1.38) < 1e-9)
  assert.ok(Math.abs(panel.newPanelInt - 5000) < 1e-9)
  assert.ok(Math.abs(panel.newPanelAtk - 3000) < 1e-9)

  // 伤害词条仍进入伤害乘区
  const merged = mergeFilmStats(createEmptyFilmStats(), inDungeon)
  assert.equal(merged.damageBonus, 12)
  assert.ok(Math.abs(merged.critRateIncrease - 70 / CRIT_VALUE_PER_CRIT_RATE) < 1e-9)
})

// ---------- 自定义属性微调 ----------

test('自定义微调默认全为 0，并允许负数', () => {
  const empty = createEmptyCustomAdjustments()
  assert.deepEqual(Object.values(empty), Object.values(empty).map(() => 0))
  assert.equal(Object.keys(empty).length, 12)

  const normalized = normalizeCustomAdjustments({
    flatInt: -100,
    flatAtk: 13.5,
    critValue: 'abc',
    elementalStrength: -20,
    intPercent: 5,
    damageBonus: -2.5,
    abnormalDamage: 1.8,
    elementalWhite: 2,
    atkPercent: undefined
  })
  assert.equal(normalized.flatInt, -100)
  assert.equal(normalized.flatAtk, 13.5)
  assert.equal(normalized.critValue, 0)
  assert.equal(normalized.elementalStrength, -20)
  assert.equal(normalized.intPercent, 5)
  assert.equal(normalized.damageBonus, -2.5)
  assert.equal(normalized.abnormalDamage, 1.8)
  assert.equal(normalized.elementalWhite, 2)
  assert.equal(normalized.atkPercent, 0)
  assert.equal(normalized.additionalDamage, 0)

  assert.deepEqual(normalizeCustomAdjustments(null), empty)
})

test('自定义微调折算为属性，暴击值按 41.4 换算暴击率', () => {
  const stats = createCustomStats({
    flatInt: 100,
    flatAtk: -10,
    critValue: 41.4,
    elementalStrength: 20,
    damageBonus: 5,
    additionalDamage: 3,
    abnormalDamage: 1.8,
    elementalWhite: 2,
    intPercent: 2,
    atkPercent: -1
  })

  assert.equal(stats.flatInt, 100)
  assert.equal(stats.flatAtk, -10)
  assert.equal(stats.critValue, 41.4)
  assert.equal(stats.elementalStrength, 20)
  assert.equal(stats.damageBonus, 5)
  assert.equal(stats.additionalDamage, 3)
  assert.equal(stats.abnormalDamage, 1.8)
  assert.equal(stats.elementalWhite, 2)
  assert.equal(stats.intPercent, 2)
  assert.equal(stats.atkPercent, -1)
  assert.ok(Math.abs(stats.critRateIncrease - 1) < 1e-9)
  // 微调不涉及技攻等未开放项
  assert.equal(stats.skillAttack, 0)
})

test('自定义微调可直接填写暴击率与暴击伤害', () => {
  const stats = createCustomStats({ critRate: 5, critDamageBonus: 20 })
  assert.equal(stats.critRate, 5)
  assert.equal(stats.critDamageBonus, 20)
  // 直接暴击率与暴击值换算叠加
  assert.ok(Math.abs(stats.critRateIncrease - 5) < 1e-9)

  const merged = mergeFilmStats(createEmptyFilmStats(), createCustomStats({ critRate: 5, critDamageBonus: 20 }))
  assert.ok(Math.abs(merged.critRateIncrease - 5) < 1e-9)
  assert.equal(merged.critDamageBonus, 20)
})

test('贴膜词条与自定义微调按同名字段叠加', () => {
  const film = aggregateFilmStats({
    weapon: { enabled: true, word1: 'damage', word2: 'skillAttack' }
  })
  const merged = mergeFilmStats(film, createCustomStats({ damageBonus: 5, critValue: 20 }))

  assert.equal(merged.damageBonus, 15)
  assert.equal(merged.skillAttack, 5)
  assert.ok(Math.abs(merged.critRateIncrease - 20 / CRIT_VALUE_PER_CRIT_RATE) < 1e-9)
  // 合并结果不参与贴膜部位计数
  assert.equal(merged.selectedSlotCount, undefined)
})
