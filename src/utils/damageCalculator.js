import {
  BASE_CRIT_DAMAGE_BONUS_RATE,
  DAMAGE_SKILL_ATTACK_RATE,
  ELEMENT_ATTACK_BASE_DAMAGE_RATE,
  ELEMENT_STRENGTH_PER_100_PERCENT
} from '../constants/damageData'
import { calculateEquipmentSkillAttackProduct, calculateSkillAttackTotals } from './statCalculator'

/**
 * 属强乘区：1 + 5% + 有效属强 / 220
 * 有效属强 = 属强 - 属抗
 */
export const calculateElementDamageMultiplier = ({
  elementalStrength = 0,
  elementalResistance = 0
}) => {
  const effectiveStrength = elementalStrength - elementalResistance
  return {
    effectiveStrength,
    multiplier: 1 + ELEMENT_ATTACK_BASE_DAMAGE_RATE / 100 +
      effectiveStrength / ELEMENT_STRENGTH_PER_100_PERCENT
  }
}

/**
 * 暴击乘区（期望值）：1 + 暴击率 × (基础暴伤 50% + 暴击伤害提升)
 * 暴击率为 100% 时，+100% 暴伤对应 2.5 倍伤害。
 */
export const calculateCritDamageMultiplier = ({
  critRate = 0,
  critDamageBonus = 0
}) => {
  const totalCritDamage = BASE_CRIT_DAMAGE_BONUS_RATE + critDamageBonus
  return {
    totalCritDamage,
    multiplier: 1 + (critRate / 100) * (totalCritDamage / 100)
  }
}

/**
 * 多条技攻按乘算合并：Π(1 + 技攻_i / 100)
 * 复用「面板与技攻计算器」的装备技攻乘算口径。
 */
export const calculateSkillAttackMultiplier = (entries = []) => {
  return 1 + calculateEquipmentSkillAttackProduct(entries) / 100
}

/**
 * 按「面板与技攻计算器」的口径计算技攻乘区：
 * 装备技攻 = (1 + 站街技攻) / (1 + 技能被动技攻) - 1，再乘额外装备技攻
 * 技能技攻 = 1 + 技能被动技攻 + 技能buff技攻（主动释放时）
 * 技攻乘区 = (1 + 装备技攻) × 技能技攻
 */
export const calculatePanelSkillAttackMultiplier = ({
  standingSkillAttack = 0,
  passiveSkillAttack = 0,
  buffSkillAttack = 0,
  buffSkillAttackActive = false,
  extraSkillAttackEntries = []
} = {}) => {
  const extraEquipmentSkillAttack = calculateEquipmentSkillAttackProduct(extraSkillAttackEntries)
  const totals = calculateSkillAttackTotals({
    standingSkillAttack,
    passiveSkillAttack,
    dragonScaleSkillAttack: extraEquipmentSkillAttack,
    filmSkillAttack: 0
  })
  // buff 与被动同属技能技攻，按加算处理；未主动释放时不参与计算
  const effectiveSkillAttack = passiveSkillAttack + (buffSkillAttackActive ? buffSkillAttack : 0)
  return {
    ...totals,
    extraEquipmentSkillAttack,
    effectiveSkillAttack,
    multiplier: (1 + totals.equipmentSkillAttack / 100) * (1 + effectiveSkillAttack / 100)
  }
}

/**
 * 汇总伤害倍率的六个乘区：
 * - 黄字乘区 = 1 + 伤害%
 * - 白字乘区 = 1 + (附加伤害% + 属性白字% × 属强乘区) / 100
 * - 异常伤害乘区 = 1 + 异常伤害%
 * - 暴击乘区 = 1 + 暴击率% × (50% + 暴击伤害提升%) / 100
 * - 属强乘区 = 1 + 5% + 有效属强 / 220
 * - 技攻乘区 = (1 + 装备技攻) × (1 + 技能被动技攻 + 技能buff技攻)
 * 所有百分比参数均按「百分数」传入，例如 20 表示 20%。
 */
export const calculateDamageMultiplier = ({
  yellowDamage = 0,
  whiteDamage = 0,
  abnormalDamage = 0,
  critRate = 0,
  critDamageBonus = 0,
  elementalStrength = 0,
  elementalResistance = 0,
  elementalWhite = 0,
  standingSkillAttack = 0,
  passiveSkillAttack = 0,
  buffSkillAttack = 0,
  buffSkillAttackActive = false,
  skillAttackEntries = []
}) => {
  const yellowMultiplier = 1 + yellowDamage / 100
  const element = calculateElementDamageMultiplier({
    elementalStrength,
    elementalResistance
  })
  // 属性白字按团武属强算法：词条数值 × 属强乘区后计入白字总和
  const elementalWhiteDamage = elementalWhite * element.multiplier
  const totalWhiteDamage = whiteDamage + elementalWhiteDamage
  const whiteMultiplier = 1 + totalWhiteDamage / 100
  // 异常伤害与黄字、白字同类：多个异常伤害词条先加算，再作为独立乘区
  const abnormalMultiplier = 1 + abnormalDamage / 100
  const crit = calculateCritDamageMultiplier({ critRate, critDamageBonus })
  const skillAttack = calculatePanelSkillAttackMultiplier({
    standingSkillAttack,
    passiveSkillAttack,
    buffSkillAttack,
    buffSkillAttackActive,
    extraSkillAttackEntries: skillAttackEntries
  })
  const finalMultiplier = yellowMultiplier * whiteMultiplier * abnormalMultiplier *
    crit.multiplier * element.multiplier * skillAttack.multiplier

  return {
    yellowMultiplier,
    whiteMultiplier,
    abnormalMultiplier,
    critMultiplier: crit.multiplier,
    elementMultiplier: element.multiplier,
    skillAttackMultiplier: skillAttack.multiplier,
    skillAttackBreakdown: skillAttack,
    effectiveElementalStrength: element.effectiveStrength,
    elementalWhiteDamage,
    totalWhiteDamage,
    totalCritDamage: crit.totalCritDamage,
    finalMultiplier,
    finalIncrease: finalMultiplier - 1
  }
}

/**
 * 100% 物魔攻倍率技能的预期伤害 = 攻击力 × 100% × 最终倍率
 */
export const calculateExpectedDamage = ({ attack, ...multiplierInput }) => {
  const multiplier = calculateDamageMultiplier(multiplierInput)
  const skillDamage = (attack * DAMAGE_SKILL_ATTACK_RATE) / 100
  return {
    ...multiplier,
    skillDamage,
    expectedDamage: skillDamage * multiplier.finalMultiplier
  }
}

/**
 * 以参考预期伤害为基准，返回目标预期伤害的相对变化率（0.1 表示 +10%）。
 * 任一数据缺失或基准为 0 时返回 null，页面显示为「—」。
 */
export const calculateDamageDifferenceRate = (targetDamage, referenceDamage) => {
  if (!Number.isFinite(targetDamage) || !Number.isFinite(referenceDamage) || referenceDamage <= 0) {
    return null
  }
  return targetDamage / referenceDamage - 1
}
