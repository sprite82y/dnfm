import {
  CRIT_VALUE_PER_CRIT_RATE,
  FILM_80_ARMOR_SLOTS,
  FILM_80_OPTION_MAP,
  FILM_SLOTS,
  LEGACY_75_ARMOR_FILM_SLOTS
} from '../constants/filmData'
import { CUSTOM_ADJUSTMENT_FIELDS } from '../constants/damageData'
import { calculateStatChange, calculateStatConversion } from './statCalculator'

export const createFilmSelections = (enabled = false) => {
  const selections = {}
  FILM_SLOTS.forEach(slot => {
    selections[slot.key] = {
      enabled,
      word1: enabled ? slot.word1Options[0].key : null,
      word2: enabled ? slot.word2Options[0].key : null
    }
  })
  return selections
}

export const normalizeFilmSelections = (source) => {
  const selections = createFilmSelections(false)
  if (!source || typeof source !== 'object') return selections

  FILM_SLOTS.forEach(slot => {
    const selected = source[slot.key]
    if (!selected || typeof selected !== 'object') return
    const word1 = slot.word1Options.find(option => option.key === selected.word1)
    const word2 = slot.word2Options.find(option => option.key === selected.word2)
    const enabled = selected.enabled === true && Boolean(word1 || word2)
    selections[slot.key] = {
      enabled,
      word1: enabled && word1 ? word1.key : null,
      word2: enabled && word2 ? word2.key : null
    }
  })
  return selections
}

export const createFilm80Selections = () => {
  const selections = {}
  FILM_80_ARMOR_SLOTS.forEach(slot => {
    selections[slot.key] = null
  })
  return selections
}

export const normalizeFilm80Selections = (source) => {
  const selections = createFilm80Selections()
  if (!source || typeof source !== 'object') return selections
  FILM_80_ARMOR_SLOTS.forEach(slot => {
    const optionKey = source[slot.key]
    if (typeof optionKey !== 'string') return
    const option = FILM_80_OPTION_MAP[optionKey]
    if (option && option.slots[slot.key]) selections[slot.key] = optionKey
  })
  return selections
}

// 同一部位只能穿戴一件贴膜：75级与80级贴膜互斥；数据里同时存在时保留80级贴膜
export const resolveFilmSlotConflicts = (filmSelections, film80Selections) => {
  const normalized75 = normalizeFilmSelections(filmSelections)
  const normalized80 = normalizeFilm80Selections(film80Selections)
  FILM_80_ARMOR_SLOTS.forEach(slot => {
    if (!normalized80[slot.key] || !(slot.key in normalized75)) return
    normalized75[slot.key] = { enabled: false, word1: null, word2: null }
  })
  return { filmSelections: normalized75, film80Selections: normalized80 }
}

export const createEmptyFilmStats = () => ({
  flatInt: 0,
  intPercent: 0,
  flatAtk: 0,
  atkPercent: 0,
  elementalStrength: 0,
  damageBonus: 0,
  additionalDamage: 0,
  critValue: 0,
  critRate: 0,
  critDamageBonus: 0,
  skillAttack: 0,
  abnormalDamage: 0,
  elementalWhite: 0
})

const addFilmStats = (target, stats = {}) => {
  Object.keys(target).forEach(key => {
    if (Number.isFinite(stats[key])) {
      target[key] += stats[key]
    }
  })
}

// 自定义属性微调：默认全 0，未填写的项按 0 处理，允许负数
export const createEmptyCustomAdjustments = () => {
  const adjustments = {}
  CUSTOM_ADJUSTMENT_FIELDS.forEach(field => {
    adjustments[field.key] = 0
  })
  return adjustments
}

export const normalizeCustomAdjustments = (source) => {
  const adjustments = createEmptyCustomAdjustments()
  if (!source || typeof source !== 'object') return adjustments
  CUSTOM_ADJUSTMENT_FIELDS.forEach(field => {
    const value = source[field.key]
    if (Number.isFinite(value)) adjustments[field.key] = value
  })
  return adjustments
}

/**
 * 75级防具贴膜已下线：把旧记录里防具部位已启用的词条1/词条2按 stats 累加到自定义属性微调，
 * 并从 filmSelections 中移除防具部位，保证重复调用不会重复累加。
 */
export const migrateLegacyArmorFilmSelections = (filmSelections, customAdjustments) => {
  if (!filmSelections || typeof filmSelections !== 'object') {
    return { filmSelections, customAdjustments, migrated: false }
  }
  const hasLegacyArmor = LEGACY_75_ARMOR_FILM_SLOTS.some(slot => slot.key in filmSelections)
  if (!hasLegacyArmor) {
    return { filmSelections, customAdjustments, migrated: false }
  }

  const nextSelections = { ...filmSelections }
  let nextAdjustments = customAdjustments
  let adjustments = null
  let statsAdded = false
  LEGACY_75_ARMOR_FILM_SLOTS.forEach(slot => {
    if (!(slot.key in nextSelections)) return
    const selection = nextSelections[slot.key]
    delete nextSelections[slot.key]
    if (!selection || selection.enabled !== true) return
    ;[
      [selection.word1, slot.word1Options],
      [selection.word2, slot.word2Options]
    ].forEach(([optionKey, options]) => {
      const option = options.find(item => item.key === optionKey)
      if (!option) return
      Object.entries(option.stats).forEach(([key, value]) => {
        if (!Number.isFinite(value) || value === 0) return
        if (!adjustments) adjustments = normalizeCustomAdjustments(nextAdjustments)
        if (!Number.isFinite(adjustments[key])) return
        adjustments[key] += value
        statsAdded = true
      })
    })
  })
  if (statsAdded) nextAdjustments = adjustments
  return { filmSelections: nextSelections, customAdjustments: nextAdjustments, migrated: true }
}

/**
 * 把自定义微调折算成与贴膜词条同名的属性，便于统一叠加到面板与伤害乘区。
 * 暴击值按 CRIT_VALUE_PER_CRIT_RATE 换算暴击率。
 */
export const createCustomStats = (adjustments) => {
  const normalized = normalizeCustomAdjustments(adjustments)
  const stats = createEmptyFilmStats()
  CUSTOM_ADJUSTMENT_FIELDS.forEach(field => {
    stats[field.key] = normalized[field.key]
  })
  return {
    ...stats,
    // 暴击率 = 暴击值换算 + 直接填写的暴击率百分比
    critRateIncrease: stats.critValue / CRIT_VALUE_PER_CRIT_RATE + (stats.critRate || 0)
  }
}

/**
 * 合并多份属性（贴膜词条 + 自定义微调），同类数值直接相加，暴击率按暴击值重新换算。
 */
export const mergeFilmStats = (...sources) => {
  const merged = createEmptyFilmStats()
  sources.forEach(source => {
    if (source) addFilmStats(merged, source)
  })
  return {
    ...merged,
    critRateIncrease: merged.critValue / CRIT_VALUE_PER_CRIT_RATE + merged.critRate
  }
}

/**
 * 汇总所有已启用贴膜的词条1 + 词条2属性。
 * selections 形如 { weapon: { enabled: true, word1: 'weaponWord1', word2: 'weaponWord2' }, ... }
 */
export const aggregateFilmStats = (selections = {}) => {
  const totals = createEmptyFilmStats()
  let selectedSlotCount = 0
  let skillAttackFactor = 1

  FILM_SLOTS.forEach(slot => {
    const selection = selections[slot.key]
    if (!selection || selection.enabled === false) return

    const word1 = slot.word1Options.find(option => option.key === selection.word1)
    const word2 = slot.word2Options.find(option => option.key === selection.word2)
    if (word1) {
      addFilmStats(totals, word1.stats)
      skillAttackFactor *= 1 + (word1.stats.skillAttack || 0) / 100
    }
    if (word2) {
      addFilmStats(totals, word2.stats)
      skillAttackFactor *= 1 + (word2.stats.skillAttack || 0) / 100
    }
    if (word1 || word2) selectedSlotCount += 1
  })

  return {
    ...totals,
    // 技攻与其他乘区词条一样按乘算合并，不能直接相加
    // 保留 6 位小数，避免 1.05 - 1 这类二进制浮点误差
    skillAttack: Math.round((skillAttackFactor - 1) * 100 * 1e6) / 1e6,
    selectedSlotCount,
    critRateIncrease: totals.critValue / CRIT_VALUE_PER_CRIT_RATE + totals.critRate
  }
}

/**
 * 汇总80级贴膜属性。selections 形如 { shoulder: 'huamian-legacy', top: null, ... }
 * 80级贴膜全部属性站街生效，返回结构与75级贴膜一致，便于统一叠加与展示。
 */
export const aggregateFilm80Stats = (selections = {}) => {
  const totals = createEmptyFilmStats()
  let selectedSlotCount = 0
  FILM_80_ARMOR_SLOTS.forEach(slot => {
    const optionKey = selections[slot.key]
    const option = typeof optionKey === 'string' ? FILM_80_OPTION_MAP[optionKey] : null
    const stats = option && option.slots[slot.key]
    if (!stats) return
    addFilmStats(totals, stats)
    selectedSlotCount += 1
  })
  return {
    ...totals,
    selectedSlotCount,
    critRateIncrease: totals.critValue / CRIT_VALUE_PER_CRIT_RATE + totals.critRate
  }
}

// 80级贴膜的力智%/物魔攻% 已计入站街总百分比，进图增量里需要剔除，避免重复叠加。
export const toInDungeonFilm80Stats = (stats = {}) => ({
  ...stats,
  intPercent: 0,
  atkPercent: 0
})

/**
 * 根据站街面板 + 贴膜词条固定/百分比加成，计算进图后的力智与物魔攻。
 * 贴膜固定属性已包含在站街面板中，这里只叠加进图生效的词条属性。
 * atkPercentMultiplier 为物魔攻百分比的独立乘区系数（剑魔的物魔攻被动），默认 1。
 */
export const calculateFilmPanel = ({
  panelInt,
  panelAtk,
  intPercent,
  atkPercent,
  atkPercentMultiplier = 1,
  filmStats
}) => {
  const base = calculateStatConversion({ panelInt, panelAtk, intPercent, atkPercent, atkPercentMultiplier })
  const changed = calculateStatChange({
    baseInt: base.baseInt,
    baseAtk: base.baseAtk,
    intPercent,
    atkPercent,
    atkPercentMultiplier,
    deltaBaseInt: filmStats.flatInt,
    deltaBaseAtk: filmStats.flatAtk,
    deltaIntPercent: filmStats.intPercent,
    deltaAtkPercent: filmStats.atkPercent
  })

  return {
    ...changed,
    baseInt: base.baseInt,
    baseAtk: base.baseAtk,
    critRateIncrease: filmStats.critValue / CRIT_VALUE_PER_CRIT_RATE + (filmStats.critRate || 0)
  }
}
