// DNF 手游国服职业大类与转职。
//
// 说明（按公开资料整理，职业名单以当前国服手游为准，后续可在此增删）：
// - 大类 = 基础职业；转职 = 具体职业。
// - 每个转职分两类技能加成：
//   · passiveSkills 被动技能：多数直接体现在角色面板上（暴击率 / 暴伤 / 技攻）；
//     其中「力智% / 物魔攻%」面板没有独立选项，需要在此补足（并入站街总百分比）。
//   · activeSkills 主动技能：进图后主动释放才生效，逐项勾选是否计入。
//   · atkPercentPassiveMultiplicative：物魔攻% 被动按独立乘区计算（剑魔），
//     即 1 × (1 + 物魔攻% / 100) × (1 + 被动% / 100)，而不是常规的加算。
//
// 技能数据 schema（数值单位均为「%」百分数，可正可负）：
//   { key: '唯一key', label: '技能名', stats: { intPercent, atkPercent, critRate, critDamageBonus, skillAttack } }
//
// TODO(职业): 各职业技能数值待补充。未填写的转职 passiveSkills / activeSkills 目前为空数组，
// 补齐后即可接入面板与伤害计算。

// 技能加成可能出现的字段（用于统一展示与汇总）。scope 说明该字段的生效位置：
//   standing = 并入站街总百分比（面板无独立选项）
//   panel    = 面板已直接展示，仅作参考，不重复计入
export const SKILL_STAT_FIELDS = [
  { key: 'intPercent', label: '力智%', unit: '%', scope: 'standing' },
  { key: 'atkPercent', label: '物魔攻%', unit: '%', scope: 'standing' },
  { key: 'critRate', label: '暴击率', unit: '%', scope: 'panel' },
  { key: 'critDamageBonus', label: '暴伤', unit: '%', scope: 'panel' },
  { key: 'skillAttack', label: '技攻', unit: '%', scope: 'panel' }
]

const branch = (key, label) => ({
  key,
  label,
  passiveSkills: [],
  activeSkills: []
})

export const CLASS_GROUPS = [
  {
    key: 'swordman',
    label: '鬼剑士（男）',
    branches: [
      {
        key: 'berserker',
        label: '狂战士',
        passiveSkills: [
          { key: 'berserker-relieyi', label: '热烈之忆', stats: { atkPercent: 19.9 } },
          { key: 'berserker-baoqizhiqi', label: '爆发之气', stats: { skillAttack: 13 } }
        ],
        activeSkills: [
          { key: 'berserker-baozou', label: '暴走', stats: { critDamageBonus: 27.5, critRate: 7.5 }, defaultActive: true }
        ]
      },
      {
        key: 'blade',
        label: '剑魂',
        passiveSkills: [
          { key: 'blade-liuxin', label: '流心', stats: { atkPercent: 11 } },
          { key: 'blade-zhantie', label: '斩铁', stats: { skillAttack: 13 } },
          { key: 'blade-xinjingjie', label: '新境界', stats: { skillAttack: 14 } }
        ],
        activeSkills: [
          { key: 'blade-pojibingren', label: '破极兵刃', stats: { skillAttack: 12.5, critRate: 7.4 }, defaultActive: true }
        ]
      },
      branch('ghost', '鬼泣'),
      branch('asura', '阿修罗')
    ]
  },
  {
    key: 'female-swordman',
    label: '鬼剑士（女）',
    branches: [
      branch('swordmaster', '剑宗（驭剑士）'),
      branch('dark-templar', '暗殿骑士（暗帝）'),
      {
        key: 'demon-slayer',
        label: '契魔者（剑魔）',
        // 剑魔的物魔攻被动（魔剑控制）按独立乘区，不与常规物魔攻% 加算
        atkPercentPassiveMultiplicative: true,
        passiveSkills: [
          { key: 'demon-slayer-mojiankongzhi', label: '魔剑控制', stats: { atkPercent: 18.2 } },
          { key: 'demon-slayer-weishebenxin', label: '威慑本能', stats: { skillAttack: 14 } },
          { key: 'demon-slayer-huanyingsuixing', label: '幻影随行', stats: { skillAttack: 14 } }
        ],
        activeSkills: [
          { key: 'demon-slayer-huanmokuangbao', label: '唤魔狂暴', stats: { skillAttack: 13 }, defaultActive: true }
        ]
      },
      branch('vagabond', '流浪武士（剑帝）'),
      {
        key: 'blade-dancer',
        label: '刃影',
        passiveSkills: [
          { key: 'blade-dancer-guyong', label: '孤勇之志', stats: { atkPercent: 10.6 } },
          { key: 'blade-dancer-shoudao', label: '收刀秘术', stats: { critDamageBonus: 28, critRate: 8.5 } },
          { key: 'blade-dancer-wuqing', label: '无情夜行', stats: { skillAttack: 14 } }
        ],
        activeSkills: [
          { key: 'blade-dancer-zhuizong', label: '追踪术', stats: { skillAttack: 13 }, defaultActive: true }
        ]
      }
    ]
  },
  {
    key: 'fighter',
    label: '格斗家（女）',
    branches: [
      branch('striker', '武神'),
      branch('nengland', '百花')
    ]
  },
  {
    key: 'gunner',
    label: '神枪手（男）',
    branches: [
      branch('ranger', '漫游枪手'),
      branch('launcher', '枪炮师'),
      branch('spitfire', '弹药专家'),
      branch('mechanic', '机械师')
    ]
  },
  {
    key: 'female-gunner',
    label: '神枪手（女）',
    branches: [
      {
        key: 'female-launcher',
        label: '枪炮师（女大枪）',
        passiveSkills: [
          { key: 'female-launcher-gaoneng', label: '高能驱动轴', stats: { atkPercent: 12, critRate: 8.9 } },
          { key: 'female-launcher-qudongqi', label: '驱动器助推装置', stats: { skillAttack: 13 } },
          { key: 'female-launcher-chaoneng', label: '超能助推器', stats: { skillAttack: 14 } }
        ],
        activeSkills: [
          { key: 'female-launcher-chaopin', label: '超频驱动', stats: { critDamageBonus: 32.5 }, defaultActive: true }
        ]
      },
      branch('female-ranger', '漫游枪手（女漫游）')
    ]
  },
  {
    key: 'mage',
    label: '魔法师（女）',
    branches: [
      {
        key: 'elementalist',
        label: '元素师',
        passiveSkills: [
          { key: 'elementalist-shuxing', label: '属性精通', stats: { skillAttack: 11 } },
          { key: 'elementalist-yuansu', label: '元素集中', stats: { atkPercent: 8, critRate: 8 } },
          { key: 'elementalist-moli', label: '魔力强化', stats: { skillAttack: 14 } }
        ],
        activeSkills: [
          { key: 'elementalist-dianran', label: '元素点燃', stats: { intPercent: 13 }, defaultActive: true }
        ]
      },
      branch('witch', '魔道学者（井盖）'),
      branch('battle-mage', '战斗法师'),
      branch('enchantress', '小魔女')
    ]
  },
  {
    key: 'priest',
    label: '圣职者（男）',
    branches: [
      branch('paladin', '圣骑士（奶爸）'),
      branch('monk', '蓝拳圣使')
    ]
  },
  {
    key: 'female-priest',
    label: '圣职者（女）',
    branches: [
      branch('female-paladin', '圣骑士（奶妈）'),
      branch('female-justice', '正义审判者（团长）'),
      branch('exorcist', '驱魔师（龙女）'),
      branch('female-purifier', '除恶者（四姨）'),
      branch('female-monk', '女蓝拳')
    ]
  },
  {
    key: 'demonic-lancer',
    label: '魔枪士',
    branches: [
      branch('vanguard', '征战者'),
      branch('dark-lancer', '暗枪士')
    ]
  },
  {
    key: 'dark-fighter',
    label: '暗夜使者',
    branches: [
      branch('rogue', '刺客（暗星）'),
      branch('ninja', '忍者')
    ]
  }
]

export const createEmptyClassSelection = () => ({ groupKey: null, branchKey: null })

export const findClassGroup = (groupKey) =>
  CLASS_GROUPS.find(group => group.key === groupKey) || null

export const findClassBranch = (groupKey, branchKey) => {
  const group = findClassGroup(groupKey)
  return group ? (group.branches.find(item => item.key === branchKey) || null) : null
}

// 汇总一组技能中各字段的合计值（空数组返回全 0）
export const sumSkillStats = (skills = []) => {
  const totals = {}
  SKILL_STAT_FIELDS.forEach(field => { totals[field.key] = 0 })
  skills.forEach(skill => {
    if (!skill || !skill.stats) return
    SKILL_STAT_FIELDS.forEach(field => {
      const value = skill.stats[field.key]
      if (Number.isFinite(value)) totals[field.key] += value
    })
  })
  return totals
}
