<template>
  <div v-if="open">
    <div
      class="modal fade show d-block"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      aria-labelledby="damageQuickSelectTitle"
      @click.self="close"
    >
      <div class="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
        <div class="modal-content">
          <div class="modal-header bg-primary-subtle">
            <h5 id="damageQuickSelectTitle" class="modal-title fw-bold">快速选择</h5>
            <button type="button" class="btn-close" aria-label="关闭" @click="close"></button>
          </div>
          <div class="modal-body">
            <ul class="nav nav-pills mb-3">
              <li class="nav-item">
                <button type="button" class="nav-link" :class="quickTab === 'int' ? 'active' : ''" @click="quickTab = 'int'">力智百分比</button>
              </li>
              <li class="nav-item">
                <button type="button" class="nav-link" :class="quickTab === 'atk' ? 'active' : ''" @click="quickTab = 'atk'">物魔攻百分比</button>
              </li>
              <li class="nav-item">
                <button type="button" class="nav-link" :class="quickTab === 'film' ? 'active' : ''" @click="quickTab = 'film'">75级贴膜</button>
              </li>
              <li class="nav-item">
                <button type="button" class="nav-link" :class="quickTab === 'custom' ? 'active' : ''" @click="quickTab = 'custom'">自定义属性微调</button>
              </li>
            </ul>

            <div class="d-flex align-items-center gap-2 mb-3">
              <span class="badge" :class="tabScope.badgeClass">{{ tabScope.label }}</span>
              <span class="small text-muted">{{ tabScope.description }}<template v-if="quickTab === 'atk' && classAtkPercentMultiplicative">（该职业的物魔攻被动按独立乘区，不在此百分比内）</template></span>
            </div>

            <template v-if="quickTab === 'int' || quickTab === 'atk'">
              <p class="small text-muted mb-3">
                按部位选择，未选择按 0 计算；上衣贴膜 +8% 力智、下装贴膜 +8% 物魔攻可在对应页签勾选。
              </p>
              <div
                v-if="classPassivePercentOfTab > 0"
                class="alert alert-light border py-2 px-3 small mb-3 d-flex flex-wrap justify-content-between align-items-center gap-2"
              >
                <span>职业被动（{{ quickTab === 'atk' && classAtkPercentMultiplicative ? '独立乘区，自动计入，不可取消' : '自动计入「当前」，不可取消' }}）</span>
                <span class="fw-semibold text-primary">
                  {{ quickTab === 'int' ? '力智' : '物魔攻' }} +{{ formatPercent(classPassivePercentOfTab) }}
                </span>
              </div>
              <div class="row g-3">
                <div v-for="group in quickGroups" :key="group.key" class="col-md-6">
                  <div class="border rounded-3 p-3 h-100">
                    <div class="d-flex align-items-center justify-content-between mb-2">
                      <span class="fw-bold">{{ quickGroupLabel(group) }}</span>
                      <span class="badge bg-light text-secondary fw-normal">
                        {{ group.type === 'toggle' ? '固定加成' : group.type === 'setPotential' ? '共享选择' : '单选' }}
                      </span>
                    </div>
                    <div v-if="group.type === 'toggle'" class="form-check form-switch mb-0">
                      <input
                        :id="`damage-quick-${quickTab}-${group.key}`"
                        v-model="activeQuickSelections[group.key]"
                        class="form-check-input"
                        type="checkbox"
                        @change="markQuickPercentDirty"
                      />
                      <label class="form-check-label" :for="`damage-quick-${quickTab}-${group.key}`">
                        {{ quickGroupLabel(group) }} <span class="text-primary fw-semibold">+{{ group.value }}%</span>
                      </label>
                    </div>
                    <div v-else-if="group.type === 'setPotential'" class="row g-2">
                      <div class="col-6">
                        <select
                          v-model="quickDraftSetPotentialGrade"
                          class="form-select"
                          :class="quickDraftSetPotentialGrade ? '' : 'text-muted'"
                          aria-label="套装潜能大等级"
                          @change="handleSetPotentialGradeChange"
                        >
                          <option :value="null" disabled hidden>稀有...</option>
                          <option v-for="grade in group.grades" :key="grade" :value="grade">{{ grade }}</option>
                        </select>
                      </div>
                      <div class="col-6">
                        <select
                          v-model="quickDraftSetPotentialLevel"
                          class="form-select"
                          :class="quickDraftSetPotentialLevel ? '' : 'text-muted'"
                          aria-label="套装潜能小等级"
                          :disabled="!quickDraftSetPotentialGrade || quickDraftSetPotentialGrade === '超凡'"
                          @change="markSetPotentialDirty"
                        >
                          <option :value="null" disabled hidden>Ⅰ、Ⅱ...</option>
                          <option v-for="level in group.levels" :key="level" :value="level">{{ level }}</option>
                        </select>
                      </div>
                      <div class="form-text">力智与物魔攻共享此套装潜能选择</div>
                      <div v-if="quickSetPotentialIncomplete" class="form-text text-danger">请选择套装潜能小等级</div>
                    </div>
                    <div v-else class="d-flex flex-wrap gap-2">
                      <button
                        v-for="option in group.options"
                        :key="option.value"
                        type="button"
                        class="btn btn-sm"
                        :class="activeQuickSelections[group.key] === option.value ? 'btn-primary' : 'btn-outline-secondary'"
                        @click="toggleQuickOption(group.key, option.value)"
                      >
                        {{ option.label }}<template v-if="!option.labelIncludesValue"> +{{ option.value }}%</template>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </template>

            <template v-else-if="quickTab === 'film'">
              <p class="small text-muted mb-3">
                直接点击方块选择词条，再次点击已选方块可取消；每个部位可分别选择词条1和词条2。贴膜固定属性不在此处填写。
              </p>
              <div class="d-flex justify-content-end gap-2 mb-2">
                <button type="button" class="btn btn-sm btn-outline-primary" @click="selectAllFilmDraft">全部选择</button>
                <button type="button" class="btn btn-sm btn-outline-secondary" @click="clearAllFilmDraft">全部取消</button>
              </div>
              <div v-for="group in FILM_GROUPS" :key="group.key" class="mb-4">
                <h6 class="fw-bold mb-2">{{ group.label }}</h6>
                <div class="row g-2">
                  <div v-for="slot in group.slots" :key="slot.key" class="col-md-6">
                    <div
                      class="border rounded-3 p-3 h-100"
                      :class="filmSlotSelected(slot.key) ? 'border-primary-subtle bg-primary-subtle' : ''"
                    >
                      <div class="d-flex align-items-center justify-content-between mb-2">
                        <span class="fw-bold">{{ slot.label }}</span>
                        <span v-if="filmSlotSelected(slot.key)" class="badge bg-primary">已选</span>
                      </div>
                      <div class="mb-2">
                        <div class="small text-muted mb-1">词条1</div>
                        <div class="d-flex flex-wrap gap-1">
                          <button
                            v-for="option in slot.word1Options"
                            :key="option.key"
                            type="button"
                            class="btn btn-sm"
                            :class="isFilmOptionSelected(slot.key, 'word1', option.key) ? 'btn-primary' : 'btn-outline-secondary'"
                            @click="toggleFilmOption(slot.key, 'word1', option.key)"
                          >
                            {{ option.label }}
                          </button>
                        </div>
                      </div>
                      <div>
                        <div class="small text-muted mb-1">词条2</div>
                        <div class="d-flex flex-wrap gap-1">
                          <button
                            v-for="option in slot.word2Options"
                            :key="option.key"
                            type="button"
                            class="btn btn-sm"
                            :class="isFilmOptionSelected(slot.key, 'word2', option.key) ? 'btn-primary' : 'btn-outline-secondary'"
                            @click="toggleFilmOption(slot.key, 'word2', option.key)"
                          >
                            {{ option.label }}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </template>

            <template v-else>
              <p class="small text-muted mb-3">
                在快速选择之外补充或扣减属性，默认 0，可填负数；暴击值按 {{ CRIT_VALUE_PER_CRIT_RATE }} 换算暴击率。
              </p>
              <div class="row g-3">
                <div v-for="field in CUSTOM_ADJUSTMENT_FIELDS" :key="field.key" class="col-sm-6 col-lg-3">
                  <label class="form-label" :for="`damage-custom-${field.key}`">{{ field.label }}</label>
                  <div class="input-group">
                    <input
                      :id="`damage-custom-${field.key}`"
                      v-model.number="customDraft[field.key]"
                      type="number"
                      :step="field.step"
                      class="form-control"
                      placeholder="0"
                    />
                    <span v-if="field.unit" class="input-group-text">{{ field.unit }}</span>
                  </div>
                </div>
              </div>
              <div class="d-flex flex-wrap align-items-center gap-2 mt-3">
                <button type="button" class="btn btn-sm btn-outline-secondary" @click="resetCustomDraft">微调归零</button>
                <span class="small text-muted">{{ customSummaryText }}</span>
              </div>
            </template>
          </div>
          <div class="modal-footer d-flex flex-wrap gap-2 justify-content-between align-items-end">
            <div class="small text-muted flex-grow-1" style="min-width: 0;">
              <div>当前：力智 {{ formatPercent(props.intPercent + props.classIntPercent) }} ｜ 物魔攻 {{ formatPercent(quickAtkStanding) }}</div>
              <div>合计（进图）：力智 {{ formatPercent(quickIntGrand) }} ｜ 物魔攻 {{ formatPercent(quickAtkGrand) }} ｜ 贴膜：{{ quickFilmCount }}/{{ FILM_SLOTS.length }} 处</div>
              <div>
                其中 力智 = {{ quickIntSource }} {{ formatPercent(quickIntApplied) }} + 职业被动 {{ formatPercent(props.classIntPercent) }} + 贴膜 {{ formatPercent(filmIntPercent) }}<span v-if="customIntPercent !== 0"> + 微调 {{ formatSignedPercent(customIntPercent) }}</span>
                <template v-if="classAtkPercentMultiplicative">
                  ｜ 物魔攻 = ({{ quickAtkSource }} {{ formatPercent(quickAtkApplied) }} + 贴膜 {{ formatPercent(filmAtkPercent) }}<span v-if="customAtkPercent !== 0"> + 微调 {{ formatSignedPercent(customAtkPercent) }}</span>) × (1 + 职业被动 {{ formatPercent(props.classAtkPercent) }})
                </template>
                <template v-else>
                  ｜ 物魔攻 = {{ quickAtkSource }} {{ formatPercent(quickAtkApplied) }} + 职业被动 {{ formatPercent(props.classAtkPercent) }} + 贴膜 {{ formatPercent(filmAtkPercent) }}<span v-if="customAtkPercent !== 0"> + 微调 {{ formatSignedPercent(customAtkPercent) }}</span>
                </template>
              </div>
              <div v-if="customSummaryText" class="text-break">微调：{{ customSummaryText }}</div>
            </div>
            <div class="d-flex flex-wrap gap-2 ms-auto flex-shrink-0">
              <button type="button" class="btn btn-outline-secondary" @click="resetQuickDraft">清空</button>
              <button type="button" class="btn btn-secondary" @click="close">取消</button>
              <button type="button" class="btn btn-primary" :disabled="quickSetPotentialIncomplete" @click="apply">应用</button>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="modal-backdrop fade show"></div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { FILM_GROUPS, FILM_SLOTS, CRIT_VALUE_PER_CRIT_RATE } from '../constants/filmData'
import { CUSTOM_ADJUSTMENT_FIELDS } from '../constants/damageData'
import { PERCENT_QUICK_GROUPS } from '../constants/statData'
import {
  aggregateFilmStats,
  createEmptyCustomAdjustments,
  createFilmSelections,
  normalizeCustomAdjustments,
  normalizeFilmSelections
} from '../utils/filmCalculator'

const props = defineProps({
  open: { type: Boolean, default: false },
  intPercent: { type: Number, default: 0 },
  atkPercent: { type: Number, default: 0 },
  // 职业被动带来的力智% / 物魔攻%（站街生效）：展示并计入「当前」，不可取消
  classIntPercent: { type: Number, default: 0 },
  classAtkPercent: { type: Number, default: 0 },
  // 剑魔的物魔攻被动按独立乘区：(1 + 物魔攻% / 100) × (1 + 被动% / 100)
  classAtkPercentMultiplicative: { type: Boolean, default: false },
  filmSelections: { type: Object, required: true },
  // 力智/物魔攻百分比的勾选状态，由页面保存与恢复（保存词条、导入记录）
  quickState: { type: Object, default: null },
  // 自定义属性微调，同样随记录保存与恢复
  customAdjustments: { type: Object, default: null }
})
const emit = defineEmits(['update:open', 'apply'])

const numberFormatter = new Intl.NumberFormat('zh-CN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})
const formatPercent = (value) => `${numberFormatter.format(value)}%`
const formatSignedPercent = (value) => `${value > 0 ? '+' : ''}${formatPercent(value)}`
const formatSignedNumber = (value) => `${value > 0 ? '+' : ''}${numberFormatter.format(value)}`

// 面板计算器原有的贴膜固定加成：上衣贴膜 +8% 力智、下装贴膜 +8% 物魔攻
const quickGroupLabel = (group) => {
  if (group.key === 'film') {
    return quickTab.value === 'int' ? '上衣贴膜' : '下装贴膜'
  }
  return group.label
}

const getQuickGroups = (type) => PERCENT_QUICK_GROUPS[type]

const createQuickSelections = (type, useDefaults = true) => {
  const selections = {}
  getQuickGroups(type).forEach(group => {
    if (group.type === 'single') {
      selections[group.key] = useDefaults ? (group.default ?? null) : null
    } else if (group.type === 'toggle') {
      selections[group.key] = useDefaults ? (group.default ?? false) : false
    }
  })
  return selections
}

const calculateQuickTotal = (type, selections, grade, level) => {
  return getQuickGroups(type).reduce((total, group) => {
    if (group.key === 'setPotential') {
      const option = group.options.find(item =>
        item.grade === grade &&
        (item.grade === '超凡' || item.level === level)
      )
      return total + (option ? option.value : 0)
    }
    const selected = selections[group.key]
    if (group.type === 'toggle') {
      return total + (selected ? group.value : 0)
    }
    return total + (selected || 0)
  }, 0)
}

const quickTab = ref('int')

// 各页签数据计入站街还是进图，用于在页签下方给出明确提示
const TAB_SCOPES = {
  int: {
    label: '站街生效',
    badgeClass: 'text-bg-warning',
    description: '此页填写的是站街面板的力智总百分比（含贴膜固定 +8%），用于倒推进图面板，本身不额外进图叠加。'
  },
  atk: {
    label: '站街生效',
    badgeClass: 'text-bg-warning',
    description: '此页填写的是站街面板的物魔攻总百分比（含贴膜固定 +8%），用于倒推进图面板，本身不额外进图叠加。'
  },
  film: {
    label: '进图生效',
    badgeClass: 'text-bg-success',
    description: '贴膜词条1/词条2 在进图后叠加到进图面板与伤害乘区（固定属性已含在站街面板）。'
  },
  custom: {
    label: '进图生效',
    badgeClass: 'text-bg-success',
    description: '自定义属性微调在进图后叠加到进图面板与伤害乘区。'
  }
}
const tabScope = computed(() => TAB_SCOPES[quickTab.value] || TAB_SCOPES.int)
const quickDraftSelections = ref({
  int: createQuickSelections('int'),
  atk: createQuickSelections('atk')
})
const quickDraftSetPotentialGrade = ref(null)
const quickDraftSetPotentialLevel = ref(null)
const filmDraftSelections = ref(createFilmSelections(false))
const customDraft = ref(createEmptyCustomAdjustments())
const quickPercentDirty = ref({ int: false, atk: false, setPotential: false })

const quickGroups = computed(() => quickTab.value === 'film' ? [] : getQuickGroups(quickTab.value))
const activeQuickSelections = computed(() => quickDraftSelections.value[quickTab.value] || {})
const quickIntTotal = computed(() => calculateQuickTotal(
  'int',
  quickDraftSelections.value.int,
  quickDraftSetPotentialGrade.value,
  quickDraftSetPotentialLevel.value
))
const quickAtkTotal = computed(() => calculateQuickTotal(
  'atk',
  quickDraftSelections.value.atk,
  quickDraftSetPotentialGrade.value,
  quickDraftSetPotentialLevel.value
))

// 贴膜词条1/词条2 里的百分比（力智 +5%、物魔攻 +7%/+8% 等）由页面另行叠加到进图面板
const filmDraftStats = computed(() => aggregateFilmStats(filmDraftSelections.value))
const quickFilmCount = computed(() => filmDraftStats.value.selectedSlotCount)
const filmIntPercent = computed(() => filmDraftStats.value.intPercent)
const filmAtkPercent = computed(() => filmDraftStats.value.atkPercent)

// 应用后写入输入框的百分比：本次没改动时保留页面当前输入，改动过才用快速选择合计
const isPercentDirty = (type) => Boolean(quickPercentDirty.value[type] || quickPercentDirty.value.setPotential)
const quickIntApplied = computed(() => isPercentDirty('int') ? quickIntTotal.value : props.intPercent)
const quickAtkApplied = computed(() => isPercentDirty('atk') ? quickAtkTotal.value : props.atkPercent)
const quickIntSource = computed(() => isPercentDirty('int') ? '快速选择' : '当前输入')
const quickAtkSource = computed(() => isPercentDirty('atk') ? '快速选择' : '当前输入')
// 合计 = 输入框百分比 + 职业被动百分比 + 贴膜词条百分比 + 自定义微调百分比，即进图面板实际使用的力智/物魔攻百分比
const customIntPercent = computed(() => customDraft.value.intPercent || 0)
const customAtkPercent = computed(() => customDraft.value.atkPercent || 0)
// 当前页签对应的职业被动百分比（站街生效、自动计入）
const classPassivePercentOfTab = computed(() => (quickTab.value === 'int' ? props.classIntPercent : props.classAtkPercent))
const quickIntGrand = computed(() => quickIntApplied.value + props.classIntPercent + filmIntPercent.value + customIntPercent.value)
// 剑魔的物魔攻被动按独立乘区，不与其他百分比加算
const quickAtkStanding = computed(() => props.classAtkPercentMultiplicative
  ? ((1 + props.atkPercent / 100) * (1 + props.classAtkPercent / 100) - 1) * 100
  : props.atkPercent + props.classAtkPercent)
const quickAtkGrand = computed(() => {
  const additive = quickAtkApplied.value + filmAtkPercent.value + customAtkPercent.value
  if (props.classAtkPercentMultiplicative) {
    return ((1 + additive / 100) * (1 + props.classAtkPercent / 100) - 1) * 100
  }
  return additive + props.classAtkPercent
})

// 微调摘要：只列出非 0 项，方便确认改了什么
const customSummaryText = computed(() => {
  const parts = CUSTOM_ADJUSTMENT_FIELDS
    .filter(field => {
      const value = customDraft.value[field.key]
      return Number.isFinite(value) && value !== 0
    })
    .map(field => {
      const value = customDraft.value[field.key]
      return field.unit
        ? `${field.label} ${formatSignedPercent(value)}`
        : `${field.label} ${formatSignedNumber(value)}`
    })
  return parts.join(' ｜ ')
})

const quickSetPotentialIncomplete = computed(() => {
  return Boolean(quickDraftSetPotentialGrade.value) &&
    quickDraftSetPotentialGrade.value !== '超凡' &&
    !quickDraftSetPotentialLevel.value
})

const buildSavedSelections = (type, saved) => {
  const defaults = createQuickSelections(type)
  const source = saved && typeof saved === 'object' ? saved : {}
  const result = { ...defaults, ...source }
  getQuickGroups(type).forEach(group => {
    if (group.type === 'single') {
      // 旧版 weaponCostume 是开关（boolean），迁移为单选档位
      if (typeof result[group.key] === 'boolean') {
        result[group.key] = result[group.key] ? defaults[group.key] : null
      } else if (!group.options.some(option => option.value === result[group.key])) {
        result[group.key] = defaults[group.key]
      }
    } else if (group.type === 'toggle') {
      result[group.key] = result[group.key] === true
    }
  })
  return result
}

const initialize = () => {
  const saved = props.quickState && typeof props.quickState === 'object' ? props.quickState : {}
  quickDraftSelections.value = {
    int: buildSavedSelections('int', saved.int),
    atk: buildSavedSelections('atk', saved.atk)
  }
  quickDraftSetPotentialGrade.value = saved.setPotentialGrade ?? null
  quickDraftSetPotentialLevel.value = saved.setPotentialLevel ?? null
  filmDraftSelections.value = normalizeFilmSelections(props.filmSelections)
  customDraft.value = normalizeCustomAdjustments(props.customAdjustments)
  // 页面还没有手动填写百分比时，应用默认选项应同步到输入框；
  // 已手动填写（或从别处导入）时，只改贴膜不应覆盖用户输入。
  quickPercentDirty.value = {
    int: !Number.isFinite(props.intPercent) || props.intPercent === 0,
    atk: !Number.isFinite(props.atkPercent) || props.atkPercent === 0,
    setPotential: false
  }
  quickTab.value = 'int'
}

watch(() => props.open, (open) => {
  if (open) initialize()
})

const markQuickPercentDirty = () => {
  if (quickTab.value === 'int' || quickTab.value === 'atk') {
    quickPercentDirty.value[quickTab.value] = true
  }
}

const markSetPotentialDirty = () => {
  quickPercentDirty.value.setPotential = true
}

const toggleQuickOption = (key, value) => {
  const selections = activeQuickSelections.value
  selections[key] = selections[key] === value ? null : value
  markQuickPercentDirty()
}

const handleSetPotentialGradeChange = () => {
  if (!quickDraftSetPotentialGrade.value || quickDraftSetPotentialGrade.value === '超凡') {
    quickDraftSetPotentialLevel.value = null
  }
  markSetPotentialDirty()
}

const filmSlotSelected = (slotKey) => {
  const selection = filmDraftSelections.value[slotKey]
  return Boolean(selection && selection.enabled && (selection.word1 || selection.word2))
}

const isFilmOptionSelected = (slotKey, field, optionKey) => {
  const selection = filmDraftSelections.value[slotKey]
  return Boolean(selection && selection.enabled && selection[field] === optionKey)
}

const toggleFilmOption = (slotKey, field, optionKey) => {
  const selection = filmDraftSelections.value[slotKey]
  if (!selection) return
  if (selection.enabled && selection[field] === optionKey) {
    selection[field] = null
    if (!selection.word1 && !selection.word2) selection.enabled = false
  } else {
    selection[field] = optionKey
    selection.enabled = true
  }
}

const selectAllFilmDraft = () => {
  FILM_SLOTS.forEach(slot => {
    const selection = filmDraftSelections.value[slot.key]
    if (!selection) return
    selection.enabled = true
    selection.word1 = slot.word1Options[0].key
    selection.word2 = slot.word2Options[0].key
  })
}

const clearAllFilmDraft = () => {
  FILM_SLOTS.forEach(slot => {
    const selection = filmDraftSelections.value[slot.key]
    if (!selection) return
    selection.enabled = false
    selection.word1 = null
    selection.word2 = null
  })
}

const resetQuickDraft = () => {
  quickDraftSelections.value = {
    int: createQuickSelections('int', false),
    atk: createQuickSelections('atk', false)
  }
  quickDraftSetPotentialGrade.value = null
  quickDraftSetPotentialLevel.value = null
  filmDraftSelections.value = createFilmSelections(false)
  customDraft.value = createEmptyCustomAdjustments()
  quickPercentDirty.value = { int: true, atk: true, setPotential: true }
}

const resetCustomDraft = () => {
  customDraft.value = createEmptyCustomAdjustments()
}

const close = () => emit('update:open', false)

const apply = () => {
  if (quickSetPotentialIncomplete.value) return
  emit('apply', {
    intPercent: quickIntApplied.value,
    atkPercent: quickAtkApplied.value,
    filmSelections: normalizeFilmSelections(filmDraftSelections.value),
    // 自定义属性微调，交回页面参与面板与伤害计算
    customAdjustments: normalizeCustomAdjustments(customDraft.value),
    // 把勾选状态交回页面保存，重新打开弹窗或导入保存记录时恢复
    quickState: {
      int: { ...quickDraftSelections.value.int },
      atk: { ...quickDraftSelections.value.atk },
      setPotentialGrade: quickDraftSetPotentialGrade.value,
      setPotentialLevel: quickDraftSetPotentialLevel.value
    }
  })
  close()
}
</script>
