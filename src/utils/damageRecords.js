// 伤害倍率计算器的输入记录存储。
// 记录按保存时间倒序排列：第 0 条最新，最后一条最早；最多保留 20 条。
import { migrateLegacyArmorFilmSelections } from './filmCalculator'

export const MAX_SAVED_DAMAGE_RECORDS = 20

const STORAGE_KEY = 'dnfm.damageMultiplier.savedRecords'

// ECMAScript Date 支持的最大时间戳，超出后 new Date(...).toISOString() 会抛 RangeError
const MAX_DATE_TIMESTAMP = 8640000000000000

// 单条记录最多保存多少条技攻，防止异常数据把页面撑爆
const MAX_SKILL_ATTACK_ENTRIES = 50

const isNonNegativeNumber = (value) => Number.isFinite(value) && value >= 0

// 兼容旧版本保存的记录：新增字段缺失时按 0/false/null 处理
// 属性伤害曾按独立乘区计算，确认与属性白字同义后，旧记录的取值合并进属性白字
const withRecordDefaults = (record) => {
  const { elementalDamage, ...rest } = record
  const base = {
    ...rest,
    panelInt: Number.isFinite(record.panelInt) && record.panelInt > 0 ? record.panelInt : null,
    panelAtk: Number.isFinite(record.panelAtk) && record.panelAtk > 0 ? record.panelAtk : null,
    intPercent: record.intPercent ?? 0,
    atkPercent: record.atkPercent ?? 0,
    abnormalDamage: record.abnormalDamage ?? 0,
    elementalWhite: (Number.isFinite(record.elementalWhite) ? record.elementalWhite : 0) +
      (Number.isFinite(elementalDamage) ? elementalDamage : 0),
    standingSkillAttack: record.standingSkillAttack ?? 0,
    passiveSkillAttack: record.passiveSkillAttack ?? 0,
    buffSkillAttack: record.buffSkillAttack ?? 0,
    buffSkillAttackActive: record.buffSkillAttackActive === true,
    filmSelections: record.filmSelections && typeof record.filmSelections === 'object'
      ? record.filmSelections
      : null,
    film80Selections: record.film80Selections && typeof record.film80Selections === 'object'
      ? record.film80Selections
      : null,
    quickSelectState: record.quickSelectState && typeof record.quickSelectState === 'object'
      ? record.quickSelectState
      : null,
    customAdjustments: record.customAdjustments && typeof record.customAdjustments === 'object'
      ? record.customAdjustments
      : null
  }
  // 75级防具贴膜已下线：把旧记录里的防具贴膜词条迁移到自定义属性微调
  const migrated = migrateLegacyArmorFilmSelections(base.filmSelections, base.customAdjustments)
  return {
    ...base,
    filmSelections: migrated.filmSelections,
    customAdjustments: migrated.customAdjustments
  }
}

const isPositiveNumberOrMissing = (value) => value === undefined || value === null ||
  (Number.isFinite(value) && value > 0)

const isValidRecord = (record) => {
  return Boolean(record) &&
    typeof record === 'object' &&
    typeof record.id === 'string' &&
    record.id.length > 0 &&
    Number.isFinite(record.savedAt) &&
    record.savedAt >= 0 &&
    record.savedAt <= MAX_DATE_TIMESTAMP &&
    (record.attack === null || record.attack === undefined || isNonNegativeNumber(record.attack)) &&
    isPositiveNumberOrMissing(record.panelInt) &&
    isPositiveNumberOrMissing(record.panelAtk) &&
    isNonNegativeNumber(record.intPercent ?? 0) &&
    isNonNegativeNumber(record.atkPercent ?? 0) &&
    isNonNegativeNumber(record.yellowDamage) &&
    isNonNegativeNumber(record.whiteDamage) &&
    isNonNegativeNumber(record.abnormalDamage ?? 0) &&
    isNonNegativeNumber(record.critRate) &&
    isNonNegativeNumber(record.critDamageBonus) &&
    isNonNegativeNumber(record.elementalStrength) &&
    Number.isFinite(record.elementalResistance) &&
    isNonNegativeNumber(record.elementalWhite) &&
    isNonNegativeNumber(record.standingSkillAttack ?? 0) &&
    isNonNegativeNumber(record.passiveSkillAttack ?? 0) &&
    isNonNegativeNumber(record.buffSkillAttack ?? 0) &&
    (record.buffSkillAttackActive === undefined || typeof record.buffSkillAttackActive === 'boolean') &&
    (record.passiveSkillAttack ?? 0) <= (record.standingSkillAttack ?? 0) &&
    (record.filmSelections === undefined || record.filmSelections === null || typeof record.filmSelections === 'object') &&
    (record.film80Selections === undefined || record.film80Selections === null || typeof record.film80Selections === 'object') &&
    (record.quickSelectState === undefined || record.quickSelectState === null || typeof record.quickSelectState === 'object') &&
    (record.customAdjustments === undefined || record.customAdjustments === null || typeof record.customAdjustments === 'object') &&
    Array.isArray(record.skillAttackEntries) &&
    record.skillAttackEntries.length <= MAX_SKILL_ATTACK_ENTRIES &&
    record.skillAttackEntries.every(isNonNegativeNumber)
}

export const normalizeDamageRecords = (records) => {
  if (!Array.isArray(records)) return []
  return records.filter(isValidRecord).map(withRecordDefaults).slice(0, MAX_SAVED_DAMAGE_RECORDS)
}

// 新记录插到最前面；超出上限时丢弃数组最后一条（最早保存的记录）
export const addDamageRecord = (records, record) => {
  if (!isValidRecord(record)) return normalizeDamageRecords(records)
  return [withRecordDefaults(record), ...normalizeDamageRecords(records)].slice(0, MAX_SAVED_DAMAGE_RECORDS)
}

export const loadDamageRecords = () => {
  try {
    return normalizeDamageRecords(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'))
  } catch {
    return []
  }
}

export const persistDamageRecords = (records) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeDamageRecords(records)))
  } catch {
    // localStorage 不可用时保留当前页面内的记录，不影响计算
  }
}
