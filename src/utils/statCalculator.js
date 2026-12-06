import { STAT_PANEL_DIVISOR } from '../constants/statData'

/**
 * 由站街面板倒推基础力智/基础物魔攻，并计算 1 点基础物魔攻的等效力智。
 * 百分比参数均按「百分数」传入，例如 30 表示 30%。
 */
export const calculateStatConversion = ({ panelInt, panelAtk, intPercent, atkPercent }) => {
  const intRate = 1 + intPercent / 100
  const atkRate = 1 + atkPercent / 100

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
