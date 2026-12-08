// 75级贴膜词条字典。
// 贴膜的固定属性会直接显示在站街面板中，本文件只定义进图后生效的词条1/词条2。
// stats 单位：flatInt / flatAtk / critValue / elementalStrength 为固定数值，其余为百分比。

// 暴击值换算暴击率：暴击值 / 41.4 ≈ 增加的暴击率（%）
export const CRIT_VALUE_PER_CRIT_RATE = 41.4

const ARMOR_WORD1_OPTIONS = [
  { key: 'damage', label: '伤害 +2%', stats: { damageBonus: 2 } },
  { key: 'critValue', label: '暴击值 +40', stats: { critValue: 40 } },
  { key: 'int', label: '力智 +40', stats: { flatInt: 40 } },
  { key: 'atk', label: '物魔攻 +13', stats: { flatAtk: 13 } }
]

const ARMOR_WORD2_OPTIONS = [
  { key: 'intPercent', label: '力智 +5%', stats: { intPercent: 5 } },
  // 属性伤害即属性白字，汇总后按属强乘区折算进白字乘区
  { key: 'elementalWhite', label: '属性白字 +2%', stats: { elementalWhite: 2 } }
]

const JEWELRY_WORD1_OPTIONS = [
  { key: 'damage', label: '伤害 +2%', stats: { damageBonus: 2 } },
  { key: 'critDamage', label: '暴击伤害 +3%', stats: { critDamageBonus: 3 } },
  { key: 'additional', label: '附加伤害 +2%', stats: { additionalDamage: 2 } },
  { key: 'atk', label: '物魔攻 +13', stats: { flatAtk: 13 } }
]

const createArmorSlot = (key, label) => ({
  key,
  label,
  word1Options: ARMOR_WORD1_OPTIONS,
  word2Options: ARMOR_WORD2_OPTIONS
})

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
    key: 'armor',
    label: '防具',
    slots: [
      {
        key: 'shoulder',
        label: '头肩',
        word1Options: ARMOR_WORD1_OPTIONS,
        word2Options: ARMOR_WORD2_OPTIONS
      },
      {
        key: 'top',
        label: '上衣',
        word1Options: ARMOR_WORD1_OPTIONS,
        word2Options: [
          { key: 'damage', label: '伤害 +5%', stats: { damageBonus: 5 } },
          { key: 'abnormal', label: '异常伤害 +2.5%', stats: { abnormalDamage: 2.5 } }
        ]
      },
      createArmorSlot('pants', '下装'),
      createArmorSlot('belt', '腰带'),
      createArmorSlot('shoes', '鞋')
    ]
  },
  {
    key: 'jewelry',
    label: '首饰',
    slots: [
      createJewelrySlot('bracelet', '手镯', [
        { key: 'skillAttack', label: '技攻 +2.5%', stats: { skillAttack: 2.5 } },
        { key: 'abnormal', label: '异常伤害 +2.5%', stats: { abnormalDamage: 2.5 } }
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
        { key: 'abnormal', label: '异常伤害 +2.5%', stats: { abnormalDamage: 2.5 } }
      ])
    ]
  }
]

export const FILM_SLOTS = FILM_GROUPS.flatMap(group => group.slots)
