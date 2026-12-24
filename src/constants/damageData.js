// 团武的属强白字提升比率
export const GROUP_WEAPON_ELEMENT_WHITE_RATE = 20

// 伤害倍率计算的固定规则
// 基础暴击伤害：暴击时额外造成 50% 伤害，即实际暴击伤害 = 1 × (1 + 50% + 面板暴伤)
export const BASE_CRIT_DAMAGE_BONUS_RATE = 50
// 属性攻击增加 5% 基础伤害
export const ELEMENT_ATTACK_BASE_DAMAGE_RATE = 5
// 每 220 点有效属强增加 100% 伤害
export const ELEMENT_STRENGTH_PER_100_PERCENT = 220
// 暴击率上限
export const MAX_CRIT_RATE = 100
// 本计算器固定按 100% 物魔攻倍率的技能计算
export const DAMAGE_SKILL_ATTACK_RATE = 100

// 自定义属性微调的可调项（默认 0，可为负数表示扣减）
// unit 为空表示固定数值，% 表示百分比词条；key 与贴膜词条的 stats 字段同名，便于统一折算
export const CUSTOM_ADJUSTMENT_FIELDS = [
  { key: 'flatInt', label: '力智', unit: '', step: 1 },
  { key: 'flatAtk', label: '物魔攻', unit: '', step: 1 },
  { key: 'critValue', label: '暴击值', unit: '', step: 1 },
  { key: 'critRate', label: '暴击率', unit: '%', step: 0.1 },
  { key: 'critDamageBonus', label: '暴击伤害', unit: '%', step: 0.1 },
  { key: 'elementalStrength', label: '属强', unit: '', step: 1 },
  { key: 'damageBonus', label: '伤害（黄字）', unit: '%', step: 0.1 },
  { key: 'abnormalDamage', label: '异常伤害', unit: '%', step: 0.1 },
  { key: 'additionalDamage', label: '附加伤害（白字）', unit: '%', step: 0.1 },
  { key: 'elementalWhite', label: '属性白字', unit: '%', step: 0.1 },
  { key: 'intPercent', label: '力智百分比', unit: '%', step: 0.1 },
  { key: 'atkPercent', label: '物魔攻百分比', unit: '%', step: 0.1 }
]
