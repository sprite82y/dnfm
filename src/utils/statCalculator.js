import { DRAGON_SCALE, MAGIC_SEAL_STATS, STAT_PANEL_DIVISOR } from '../constants/statData'

/**
 * 由站街面板倒推基础力智/基础物魔攻，并计算 1 点基础物魔攻的等效力智。
 * 百分比参数均按「百分数」传入，例如 30 表示 30%。
 * atkPercentMultiplier 是物魔攻百分比的独立乘区系数（剑魔的物魔攻被动），默认 1。
 */
export const calculateStatConversion = ({ panelInt, panelAtk, intPercent, atkPercent, atkPercentMultiplier = 1 }) => {
  const intRate = 1 + intPercent / 100
  const atkRate = (1 + atkPercent / 100) * atkPercentMultiplier

  // 站街力智 = 基础力智 × (1 + 力智%) → 基础力智 = 站街力智 / (1 + 力智%)
  const baseInt = panelInt / intRate

  // 站街物魔攻 = 站街力智 / 250 × 基础物魔攻 × (1 + 物魔攻%)
  const baseAtk = (panelAtk * STAT_PANEL_DIVISOR) / (panelInt * atkRate)

  // 每点基础物魔攻 / 基础力智 / 站街力智分别带来的面板物魔攻增量
  const panelAtkPerBaseAtk = (panelInt / STAT_PANEL_DIVISOR) * atkRate
  const panelAtkPerBaseInt = (baseAtk / STAT_PANEL_DIVISOR) * atkRate * intRate
  const panelAtkPerPanelInt = (baseAtk / STAT_PANEL_DIVISOR) * atkRate

  // 1 点基础物魔攻 = 多少点基础力智；折合站街力智时再乘一次力智百分比
  const equivalentBaseInt = panelAtkPerBaseAtk / panelAtkPerBaseInt
  const equivalentPanelInt = equivalentBaseInt * intRate

  return {
    baseInt,
    baseAtk,
    intRate,
    atkRate,
    panelAtkPerBaseAtk,
    panelAtkPerBaseInt,
    panelAtkPerPanelInt,
    equivalentBaseInt,
    equivalentPanelInt
  }
}

/**
 * 魔法封印词条推荐：
 * 物魔攻 +9 的等效力智为 equivalentBaseInt × 9，与力智 +23 比较；
 * 等价于 equivalentBaseInt 是否大于 23 / 9。
 */
export const evaluateMagicSealChoice = (equivalentBaseInt) => {
  const threshold = MAGIC_SEAL_STATS.int / MAGIC_SEAL_STATS.atk
  return {
    recommended: equivalentBaseInt > threshold ? 'atk' : 'int',
    threshold,
    attackEquivalentInt: equivalentBaseInt * MAGIC_SEAL_STATS.atk
  }
}

/**
 * 计算基础力智、基础物魔攻、力智百分比、物魔攻百分比变化后的面板物魔攻。
 * 百分比参数均为百分数；deltaIntPercent / deltaAtkPercent 为百分点变化。
 * atkPercentMultiplier 同 calculateStatConversion，为物魔攻百分比的独立乘区系数。
 */
export const calculateStatChange = ({
  baseInt,
  baseAtk,
  intPercent,
  atkPercent,
  atkPercentMultiplier = 1,
  deltaBaseInt = 0,
  deltaBaseAtk = 0,
  deltaIntPercent = 0,
  deltaAtkPercent = 0
}) => {
  const newBaseInt = baseInt + deltaBaseInt
  const newBaseAtk = baseAtk + deltaBaseAtk
  const newIntPercent = intPercent + deltaIntPercent
  const newAtkPercent = atkPercent + deltaAtkPercent

  const oldIntRate = 1 + intPercent / 100
  const oldAtkRate = (1 + atkPercent / 100) * atkPercentMultiplier
  const newIntRate = 1 + newIntPercent / 100
  const newAtkRate = (1 + newAtkPercent / 100) * atkPercentMultiplier

  const oldPanelInt = baseInt * oldIntRate
  const oldPanelAtk = (oldPanelInt / STAT_PANEL_DIVISOR) * baseAtk * oldAtkRate
  const newPanelInt = newBaseInt * newIntRate
  const newPanelAtk = (newPanelInt / STAT_PANEL_DIVISOR) * newBaseAtk * newAtkRate

  return {
    newBaseInt,
    newBaseAtk,
    newIntPercent,
    newAtkPercent,
    oldPanelInt,
    oldPanelAtk,
    newPanelInt,
    newPanelAtk,
    panelAtkDelta: newPanelAtk - oldPanelAtk,
    panelAtkChangeRate: oldPanelAtk === 0 ? 0 : (newPanelAtk - oldPanelAtk) / oldPanelAtk
  }
}

/**
 * 龙鳞套装技攻：
 * 每层 = 1% + floor(力智/1000) × 0.07%
 * 套装技攻 = floor(层数 × 每层)
 */
export const calculateDragonScaleSkillAttack = ({ strength, layers }) => {
  const strengthTier = Math.floor(strength / DRAGON_SCALE.strengthStep)
  // 0.07 无法被二进制浮点精确表示，直接用小数相乘会出现
  // 120 × (1 + 15 × 0.07) = 245.999… 被 floor 成 245 的问题。
  // 这里统一换成 0.01% 的整数单位，先做整数乘法再取整。
  const percentUnit = 100
  const perLayerUnits = Math.round(DRAGON_SCALE.basePerLayer * percentUnit) +
    strengthTier * Math.round(DRAGON_SCALE.perThousand * percentUnit)
  const perLayer = perLayerUnits / percentUnit
  const rawSetSkillAttack = (layers * perLayerUnits) / percentUnit
  const setSkillAttack = Math.floor((layers * perLayerUnits) / percentUnit)

  return {
    strengthTier,
    perLayer,
    rawSetSkillAttack,
    setSkillAttack
  }
}

/**
 * 多个装备技攻词条按乘算合并，返回合并后的百分比。
 */
export const calculateEquipmentSkillAttackProduct = (values) => {
  const product = values.reduce((factor, value) => factor * (1 + value / 100), 1)
  return (product - 1) * 100
}

/**
 * 龙鳞套成长提示：
 * - 距离下一档（每 1000 点进图力智）还需要多少基础力智，或需要提升多少力智加成
 * - 距离当前档 buff 上限还需要多少基础力智，或需要提升多少装备技攻，
 *   或需要提升多少力智加成（额外百分比乘在当前基础力智上）
 * 力智单位均为「进图力智」，基础力智按当前力智百分比折算。
 */
export const calculateDragonProgress = ({
  strength,
  layers,
  intPercent,
  setSkillAttack,
  baseEquipmentSkillAttack,
  filmSkillAttack,
  buffCap
}) => {
  const rate = 1 + intPercent / 100
  const currentTier = Math.floor(strength / DRAGON_SCALE.strengthStep)
  const nextTierPanelInt = (currentTier + 1) * DRAGON_SCALE.strengthStep
  const nextTierBaseInt = Math.max(0, Math.ceil((nextTierPanelInt - strength) / rate))
  // 或提升力智加成到下一档：Δ进图力智 = (strength / rate) × Δ力智%
  const nextTierIntPercent = strength > 0
    ? Math.max(0, (nextTierPanelInt - strength) * rate / strength * 100)
    : 0

  const equipmentSkillAttack = (
    (1 + baseEquipmentSkillAttack / 100) *
    (1 + setSkillAttack / 100) *
    (1 + filmSkillAttack / 100) - 1
  ) * 100
  const capSkillAttack = Math.max(0, buffCap - equipmentSkillAttack)

  let capBaseInt = 0
  let capEquipmentSkillAttack = 0
  let capIntPercent = 0
  let targetSetSkillAttack = setSkillAttack
  if (capSkillAttack > 0) {
    // 装备技攻按乘算处理：当前总技攻因子 × (1 + 新增装备技攻) = buff 上限因子
    capEquipmentSkillAttack = Math.max(0, (
      (1 + buffCap / 100) / (1 + equipmentSkillAttack / 100) - 1
    ) * 100)

    // 固定基础装备与贴膜技攻后，反推达到 buff 上限所需的套装技攻
    const targetSetFactor = (1 + buffCap / 100) /
      ((1 + baseEquipmentSkillAttack / 100) * (1 + filmSkillAttack / 100))
    targetSetSkillAttack = (targetSetFactor - 1) * 100

    const perTierSetSkill = layers * DRAGON_SCALE.perThousand
    let extraTiers = Math.max(0, Math.ceil((targetSetSkillAttack - setSkillAttack) / perTierSetSkill))
    let targetStrength = (currentTier + extraTiers) * DRAGON_SCALE.strengthStep

    // 套装技攻会向下取整，按公式校验并补足可能差的一档
    let guard = 0
    while (
      calculateDragonScaleSkillAttack({ strength: targetStrength, layers }).setSkillAttack < targetSetSkillAttack &&
      guard < 100000
    ) {
      extraTiers += 1
      targetStrength = (currentTier + extraTiers) * DRAGON_SCALE.strengthStep
      guard += 1
    }
    capBaseInt = Math.max(0, Math.ceil((targetStrength - strength) / rate))

    // 或提升力智加成到同一档：额外百分比乘在当前基础力智上，
    // Δ进图力智 = (基础力智 + 贴膜固定力智) × Δ力智% = (strength / rate) × Δ力智%
    capIntPercent = strength > 0
      ? Math.max(0, (targetStrength - strength) * rate / strength * 100)
      : 0
  }

  return {
    nextTierPanelInt,
    nextTierBaseInt,
    nextTierIntPercent,
    capEquipmentSkillAttack,
    capBaseInt,
    capIntPercent,
    targetSetSkillAttack
  }
}

/**
 * 基础装备技攻 = (1 + 角色站街技攻) / (1 + 技能被动技攻) - 1
 * 装备总技攻加成 = (1 + 基础装备技攻) × (1 + 龙鳞套技攻) × (1 + 贴膜技攻) - 1
 * 最终技攻 = (1 + 装备总技攻加成) × (1 + 技能被动技攻) - 1
 * 所有输入/输出百分比均按百分数处理。
 */
export const calculateSkillAttackTotals = ({
  standingSkillAttack,
  passiveSkillAttack,
  dragonScaleSkillAttack,
  filmSkillAttack = 0
}) => {
  const baseEquipmentSkillAttack = ((1 + standingSkillAttack / 100) / (1 + passiveSkillAttack / 100) - 1) * 100
  const equipmentSkillAttack = (
    (1 + baseEquipmentSkillAttack / 100) *
    (1 + dragonScaleSkillAttack / 100) *
    (1 + filmSkillAttack / 100) - 1
  ) * 100
  const finalSkillAttack = (
    (1 + equipmentSkillAttack / 100) *
    (1 + passiveSkillAttack / 100) - 1
  ) * 100

  return {
    baseEquipmentSkillAttack,
    equipmentSkillAttack,
    finalSkillAttack
  }
}
