// 75级贴膜词条字典与80级贴膜字典。
// 75级贴膜：固定属性直接显示在站街面板中，本文件只定义进图后生效的词条1/词条2；当前仅保留武器/首饰/特殊装备。
// 75级防具贴膜已下线，旧数据通过 LEGACY_75_ARMOR_FILM_SLOTS 迁移到自定义属性微调。
// 80级贴膜：全部属性站街生效；同一部位只能穿戴一件贴膜，与75级贴膜互斥。
// stats 单位：flatInt / flatAtk / critValue / elementalStrength 为固定数值，其余为百分比。

// 暴击值换算暴击率：暴击值 / 41.4 ≈ 增加的暴击率（%）
export const CRIT_VALUE_PER_CRIT_RATE = 41.4

const JEWELRY_WORD1_OPTIONS = [
  { key: 'damage', label: '伤害 +2%', stats: { damageBonus: 2 } },
  { key: 'critDamage', label: '暴击伤害 +3%', stats: { critDamageBonus: 3 } },
  { key: 'additional', label: '附加伤害 +2%', stats: { additionalDamage: 2 } },
  { key: 'atk', label: '物魔攻 +13', stats: { flatAtk: 13 } }
]

const createJewelrySlot = (key, label, word2Options) => ({
  key,
  label,
  word1Options: JEWELRY_WORD1_OPTIONS,
  word2Options
})

export const FILM_GROUPS = [
  {
    key: 'weapon',
    label: '武器',
    slots: [
      {
        key: 'weapon',
        label: '武器',
        word1Options: [
          { key: 'int', label: '力智 +200', stats: { flatInt: 200 } },
          { key: 'elementalStrength', label: '属强 +20', stats: { elementalStrength: 20 } },
          { key: 'damage', label: '伤害 +10%', stats: { damageBonus: 10 } },
          { key: 'additional', label: '附加伤害 +10%', stats: { additionalDamage: 10 } }
        ],
        word2Options: [
          { key: 'skillAttack', label: '技攻 +5%', stats: { skillAttack: 5 } },
          { key: 'abnormal', label: '异常伤害 +5%', stats: { abnormalDamage: 5 } }
        ]
      }
    ]
  },
  {
    key: 'jewelry',
    label: '首饰',
    slots: [
      createJewelrySlot('bracelet', '手镯', [
        { key: 'skillAttack', label: '技攻 +2.5%', stats: { skillAttack: 2.5 } },
        { key: 'abnormal', label: '异常伤害 +1.8%', stats: { abnormalDamage: 1.8 } }
      ]),
      createJewelrySlot('necklace', '项链', [
        { key: 'atk7', label: '物魔攻 +7%', stats: { atkPercent: 7 } },
        { key: 'atk8', label: '物魔攻 +8%', stats: { atkPercent: 8 } },
        { key: 'elementalStrength', label: '属强 +16', stats: { elementalStrength: 16 } }
      ]),
      createJewelrySlot('ring', '戒指', [
        { key: 'additional6', label: '附加伤害 +6%', stats: { additionalDamage: 6 } },
        { key: 'additional7', label: '附加伤害 +7%', stats: { additionalDamage: 7 } },
        { key: 'elementalStrength', label: '属强 +16', stats: { elementalStrength: 16 } }
      ])
    ]
  },
  {
    key: 'special',
    label: '特殊装备',
    slots: [
      createJewelrySlot('support', '辅助装备', [
        { key: 'additional6', label: '附加伤害 +6%', stats: { additionalDamage: 6 } },
        { key: 'additional7', label: '附加伤害 +7%', stats: { additionalDamage: 7 } },
        { key: 'elementalStrength', label: '属强 +16', stats: { elementalStrength: 16 } }
      ]),
      createJewelrySlot('magicStone', '魔法石', [
        { key: 'atk7', label: '物魔攻 +7%', stats: { atkPercent: 7 } },
        { key: 'atk8', label: '物魔攻 +8%', stats: { atkPercent: 8 } },
        { key: 'elementalStrength', label: '属强 +16', stats: { elementalStrength: 16 } }
      ]),
      createJewelrySlot('earring', '耳环', [
        { key: 'skillAttack', label: '技攻 +2.5%', stats: { skillAttack: 2.5 } },
        { key: 'abnormal', label: '异常伤害 +1.8%', stats: { abnormalDamage: 1.8 } }
      ])
    ]
  }
]

export const FILM_SLOTS = FILM_GROUPS.flatMap(group => group.slots)

// 已下线的75级防具贴膜：仅用于把旧记录迁移到「自定义属性微调」，不再出现在贴膜选择列表。
const LEGACY_ARMOR_WORD1_OPTIONS = [
  { key: 'damage', label: '伤害 +2%', stats: { damageBonus: 2 } },
  { key: 'critValue', label: '暴击值 +40', stats: { critValue: 40 } },
  { key: 'int', label: '力智 +40', stats: { flatInt: 40 } },
  { key: 'atk', label: '物魔攻 +13', stats: { flatAtk: 13 } }
]

const LEGACY_ARMOR_WORD2_OPTIONS = [
  { key: 'intPercent', label: '力智 +5%', stats: { intPercent: 5 } },
  // 属性伤害即属性白字，汇总后按属强乘区折算进白字乘区
  { key: 'elementalWhite', label: '属性白字 +2%', stats: { elementalWhite: 2 } }
]

const createLegacyArmorSlot = (key, label, word2Options = LEGACY_ARMOR_WORD2_OPTIONS) => ({
  key,
  label,
  word1Options: LEGACY_ARMOR_WORD1_OPTIONS,
  word2Options
})

export const LEGACY_75_ARMOR_FILM_SLOTS = [
  createLegacyArmorSlot('shoulder', '头肩'),
  createLegacyArmorSlot('top', '上衣', [
    { key: 'damage', label: '伤害 +5%', stats: { damageBonus: 5 } },
    { key: 'abnormal', label: '异常伤害 +1.8%', stats: { abnormalDamage: 1.8 } }
  ]),
  createLegacyArmorSlot('pants', '下装'),
  createLegacyArmorSlot('belt', '腰带'),
  createLegacyArmorSlot('shoes', '鞋')
]

// 80级贴膜：部位、系列、品级与属性（当前仅防具，后续扩展首饰/特殊装备）。
// 暴击为暴击值，按 CRIT_VALUE_PER_CRIT_RATE 换算暴击率；力智%/物魔攻% 站街生效，计入站街总百分比。
export const FILM_80_ARMOR_SLOTS = [
  { key: 'shoulder', label: '头肩' },
  { key: 'top', label: '上衣' },
  { key: 'pants', label: '下装' },
  { key: 'belt', label: '腰带' },
  { key: 'shoes', label: '鞋' }
]

export const FILM_80_GRADES = [
  { key: 'artifact', label: '神器' },
  { key: 'epic', label: '史诗' },
  { key: 'legacy', label: '传世' }
]

export const FILM_80_SERIES = [
  {
    key: 'huamian',
    label: '花冕系列',
    grades: [
      {
        key: 'artifact',
        label: '神器',
        slots: {
          shoulder: { damageBonus: 10, intPercent: 7 },
          top: { intPercent: 16 },
          pants: { intPercent: 7, atkPercent: 10 },
          belt: { damageBonus: 10, intPercent: 7 },
          shoes: { critDamageBonus: 13, intPercent: 7 }
        }
      },
      {
        key: 'epic',
        label: '史诗',
        slots: {
          shoulder: { damageBonus: 11, intPercent: 8 },
          top: { intPercent: 18 },
          pants: { intPercent: 8, atkPercent: 11 },
          belt: { damageBonus: 11, intPercent: 8 },
          shoes: { critDamageBonus: 14, intPercent: 8 }
        }
      },
      {
        key: 'legacy',
        label: '传世',
        slots: {
          shoulder: { damageBonus: 12, intPercent: 8 },
          top: { intPercent: 19 },
          pants: { intPercent: 8, atkPercent: 12 },
          belt: { damageBonus: 12, intPercent: 8 },
          shoes: { critDamageBonus: 15, intPercent: 8 }
        }
      }
    ]
  },
  {
    key: 'huajin',
    label: '花烬系列',
    grades: [
      {
        key: 'artifact',
        label: '神器',
        slots: {
          shoulder: { damageBonus: 11, critValue: 70 },
          top: { intPercent: 10, critValue: 70 },
          pants: { atkPercent: 11, critValue: 70 },
          belt: { damageBonus: 11, critValue: 70 },
          shoes: { critDamageBonus: 15, critValue: 70 }
        }
      },
      {
        key: 'epic',
        label: '史诗',
        slots: {
          shoulder: { damageBonus: 12, critValue: 80 },
          top: { intPercent: 11, critValue: 80 },
          pants: { atkPercent: 12, critValue: 80 },
          belt: { damageBonus: 12, critValue: 80 },
          shoes: { critDamageBonus: 16, critValue: 80 }
        }
      },
      {
        key: 'legacy',
        label: '传世',
        slots: {
          shoulder: { damageBonus: 13, critValue: 80 },
          top: { intPercent: 12, critValue: 80 },
          pants: { atkPercent: 13, critValue: 80 },
          belt: { damageBonus: 13, critValue: 80 },
          shoes: { critDamageBonus: 17, critValue: 80 }
        }
      }
    ]
  }
]

export const FILM_80_OPTIONS = FILM_80_SERIES.flatMap(series =>
  series.grades.map(grade => ({
    key: `${series.key}-${grade.key}`,
    seriesKey: series.key,
    seriesLabel: series.label,
    gradeKey: grade.key,
    gradeLabel: grade.label,
    label: `${series.label}·${grade.label}`,
    slots: grade.slots
  }))
)

export const FILM_80_OPTION_MAP = Object.fromEntries(FILM_80_OPTIONS.map(option => [option.key, option]))

// 当前全部可穿戴贴膜部位数：75级（武器/首饰/特殊装备）+ 80级（防具）
export const FILM_TOTAL_SLOT_COUNT = FILM_SLOTS.length + FILM_80_ARMOR_SLOTS.length
