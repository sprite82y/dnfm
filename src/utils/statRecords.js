// 面板与技攻计算器的输入记录存储。
// 记录按保存时间倒序排列：第 0 条最新，最后一条最早；最多保留 20 条。
export const MAX_SAVED_STAT_RECORDS = 20

const STORAGE_KEY = 'dnfm.statConverter.savedRecords'

// ECMAScript Date 支持的最大时间戳，超出后 new Date(...).toISOString() 会抛 RangeError
const MAX_DATE_TIMESTAMP = 8640000000000000

const isValidRecord = (record) => {
  return Boolean(record) &&
    typeof record === 'object' &&
    typeof record.id === 'string' &&
    record.id.length > 0 &&
    Number.isFinite(record.savedAt) &&
    record.savedAt >= 0 &&
    record.savedAt <= MAX_DATE_TIMESTAMP &&
    Number.isFinite(record.panelInt) &&
    record.panelInt > 0 &&
    Number.isFinite(record.panelAtk) &&
    record.panelAtk > 0 &&
    Number.isFinite(record.intPercent) &&
    record.intPercent >= 0 &&
    Number.isFinite(record.atkPercent) &&
    record.atkPercent >= 0
}

export const normalizeStatRecords = (records) => {
  if (!Array.isArray(records)) return []
  return records.filter(isValidRecord).slice(0, MAX_SAVED_STAT_RECORDS)
}

// 新记录插到最前面；超出上限时丢弃数组最后一条（最早保存的记录）
export const addStatRecord = (records, record) => {
  if (!isValidRecord(record)) return normalizeStatRecords(records)
  return [record, ...normalizeStatRecords(records)].slice(0, MAX_SAVED_STAT_RECORDS)
}

export const loadStatRecords = () => {
  try {
    return normalizeStatRecords(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'))
  } catch {
    return []
  }
}

export const persistStatRecords = (records) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeStatRecords(records)))
  } catch {
    // localStorage 不可用时保留当前页面内的记录，不影响计算
  }
}
