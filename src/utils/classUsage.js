// 职业选择使用记录：统计最近 3 天内各职业被选择的次数，用于把最常用的 3 个职业
// 顶到快捷按钮位置。超过 3 天的记录在读取/写入时自动丢弃。
export const CLASS_USAGE_WINDOW_MS = 3 * 24 * 60 * 60 * 1000

const STORAGE_KEY = 'dnfm.damageMultiplier.classUsage'

// 默认的 3 个快捷职业：狂战士 / 剑魂 / 刃影
export const DEFAULT_QUICK_CLASSES = [
  { groupKey: 'swordman', branchKey: 'berserker' },
  { groupKey: 'swordman', branchKey: 'blade' },
  { groupKey: 'female-swordman', branchKey: 'blade-dancer' }
]

const isValidEvent = (event) => Boolean(event) &&
  typeof event.groupKey === 'string' && event.groupKey.length > 0 &&
  typeof event.branchKey === 'string' && event.branchKey.length > 0 &&
  Number.isFinite(event.ts) && event.ts >= 0

// 只保留「不晚于 now 且在时间窗内」的记录，旧记录直接丢弃
export const pruneClassUsage = (events, now = Date.now()) => {
  if (!Array.isArray(events)) return []
  return events.filter(event => isValidEvent(event) && event.ts <= now && now - event.ts <= CLASS_USAGE_WINDOW_MS)
}

// 追加一次选择，并按时间窗裁剪旧记录
export const recordClassUsage = (events, { groupKey, branchKey }, now = Date.now()) => {
  const next = pruneClassUsage(events, now)
  if (typeof groupKey === 'string' && groupKey && typeof branchKey === 'string' && branchKey) {
    next.push({ groupKey, branchKey, ts: now })
  }
  return next
}

// 统计窗口内各职业的选择次数，按次数降序；次数相同时最近使用过者优先
export const rankClassUsage = (events, now = Date.now()) => {
  const stats = new Map()
  pruneClassUsage(events, now).forEach(event => {
    const key = `${event.groupKey}/${event.branchKey}`
    const item = stats.get(key) || { groupKey: event.groupKey, branchKey: event.branchKey, count: 0, lastTs: 0 }
    item.count += 1
    item.lastTs = Math.max(item.lastTs, event.ts)
    stats.set(key, item)
  })
  return [...stats.values()].sort((a, b) => (b.count - a.count) || (b.lastTs - a.lastTs))
}

export const loadClassUsage = () => {
  try {
    return pruneClassUsage(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'))
  } catch {
    return []
  }
}

export const persistClassUsage = (events) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pruneClassUsage(events)))
  } catch {
    // localStorage 不可用时仅保留内存中的记录
  }
}
