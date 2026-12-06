// 面板物魔攻公式中的固定除数（DNF 手游面板换算常数）
// 站街物魔攻 = 站街力智 / STAT_PANEL_DIVISOR × 基础物魔攻 × (1 + 物魔攻百分比加成)
export const STAT_PANEL_DIVISOR = 250

// 百分比快速选择的游戏内数据。
// type：single=按钮单选；select=下拉单选；toggle=固定加成开关。
const SET_POTENTIAL_GRADES = ['稀有', '神器', '史诗', '传世']
const SET_POTENTIAL_LEVELS = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ']

// 大等级每级 +7%，小等级每级 +1%；超凡只有一个大等级，没有小等级
const createSetPotentialOptions = (startValue) => {
  const options = []
  SET_POTENTIAL_GRADES.forEach((grade, gradeIndex) => {
    SET_POTENTIAL_LEVELS.forEach((level, levelIndex) => {
      options.push({
        key: `${grade}-${level}`,
        grade,
        level,
        label: `${grade}${level}`,
        value: startValue + gradeIndex * 7 + levelIndex
      })
    })
  })
  options.push({
    key: '超凡',
    grade: '超凡',
    level: null,
    label: '超凡',
    value: startValue + 28
  })
  return options
}

const createSetPotentialGroup = (startValue) => ({
  key: 'setPotential',
  label: '套装潜能',
  type: 'setPotential',
  shared: true,
  grades: [...SET_POTENTIAL_GRADES, '超凡'],
  levels: SET_POTENTIAL_LEVELS,
  options: createSetPotentialOptions(startValue)
})

export const PERCENT_QUICK_GROUPS = {
  int: [
    {
      key: 'top',
      label: '上衣',
      type: 'single',
      options: [
        { label: '稀有', value: 52 },
        { label: '神器', value: 56 },
        { label: '史诗', value: 60 },
        { label: '传世', value: 64 }
      ]
    },
    {
      key: 'film',
      label: '贴膜',
      type: 'toggle',
      value: 8,
      default: true
    },
    {
      key: 'accessory',
      label: '辅助装备',
      type: 'single',
      options: [
        { label: '稀有', value: 20 },
        { label: '神器', value: 30 },
        { label: '史诗', value: 40 },
        { label: '传世', value: 50 },
        { label: '超凡', value: 60 }
      ]
    },
    createSetPotentialGroup(60)
  ],
  atk: [
    {
      key: 'weapon',
      label: '武器',
      type: 'single',
      default: 80,
      options: [
        { label: '75级7星武器', value: 80 },
        { label: '80级传世武器', value: 160 },
        { label: '80级高级传世武器', value: 180 }
      ]
    },
    {
      key: 'weaponCostume',
      label: '武器装扮',
      type: 'toggle',
      value: 10,
      default: true
    },
    {
      key: 'pants',
      label: '下装',
      type: 'single',
      options: [
        { label: '稀有', value: 50 },
        { label: '神器', value: 56 },
        { label: '史诗', value: 62 },
        { label: '传世', value: 68 }
      ]
    },
    {
      key: 'film',
      label: '贴膜',
      type: 'toggle',
      value: 8,
      default: true
    },
    {
      key: 'earring',
      label: '耳环',
      type: 'single',
      options: [
        { label: '稀有', value: 20 },
        { label: '神器', value: 35 },
        { label: '史诗', value: 50 },
        { label: '传世', value: 65 },
        { label: '超凡', value: 80 }
      ]
    },
    createSetPotentialGroup(90),
    {
      key: 'halo',
      label: '光环',
      type: 'toggle',
      value: 3,
      default: true
    }
  ]
}
