<template>
  <PageLayout title="力智物魔攻换算器" icon="🧮" subtitle="由站街面板倒推基础力智与基础物魔攻，换算每点物魔攻的等效力智">
      <div class="row g-4">
        <div class="col-lg-4">
          <div class="card glass-card border border-secondary-subtle shadow-sm">
            <div class="card-header bg-light text-dark d-flex align-items-center justify-content-between">
              <h4 class="card-title mb-0">输入参数</h4>
              <div class="d-flex gap-2">
                <button
                  type="button"
                  class="btn btn-sm btn-outline-primary"
                  @click="jumpToSavedRecords"
                >
                  导入
                </button>
                <button
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :disabled="!hasAnyInput"
                  @click="resetInput"
                >
                  重置
                </button>
              </div>
            </div>
            <div class="card-body">
              <div class="mb-4">
                <label class="form-label" for="panelInt">站街力智</label>
                <input
                  id="panelInt"
                  v-model.number="input.panelInt"
                  type="number"
                  min="1"
                  step="1"
                  class="form-control"
                  placeholder="例如 5000"
                />
              </div>
              <div class="mb-4">
                <label class="form-label" for="panelAtk">站街物魔攻</label>
                <input
                  id="panelAtk"
                  v-model.number="input.panelAtk"
                  type="number"
                  min="1"
                  step="1"
                  class="form-control"
                  placeholder="例如 3000"
                />
              </div>
              <div class="mb-4">
                <div class="d-flex align-items-center justify-content-between gap-2">
                  <label class="form-label mb-1" for="intPercent">力智总百分比加成</label>
                  <button type="button" class="btn btn-sm btn-outline-primary" @click="openQuickSelect('int')">
                    ⚡ 快速选择
                  </button>
                </div>
                <div class="input-group">
                  <input
                    id="intPercent"
                    v-model.number="input.intPercent"
                    type="number"
                    min="0"
                    step="0.1"
                    class="form-control"
                    placeholder="例如 30"
                  />
                  <span class="input-group-text">%</span>
                </div>
                <div class="form-text">填写 30 表示 30%，没有加成填 0</div>
              </div>
              <div class="mb-4">
                <div class="d-flex align-items-center justify-content-between gap-2">
                  <label class="form-label mb-1" for="atkPercent">物魔攻总百分比加成</label>
                  <button type="button" class="btn btn-sm btn-outline-primary" @click="openQuickSelect('atk')">
                    ⚡ 快速选择
                  </button>
                </div>
                <div class="input-group">
                  <input
                    id="atkPercent"
                    v-model.number="input.atkPercent"
                    type="number"
                    min="0"
                    step="0.1"
                    class="form-control"
                    placeholder="例如 20"
                  />
                  <span class="input-group-text">%</span>
                </div>
                <div class="form-text">填写 20 表示 20%，没有加成填 0</div>
              </div>
              <p v-if="validationMessage" class="text-danger small mb-0">
                {{ validationMessage }}
              </p>
              <p v-else class="text-muted small mb-0">
                填写站街力智与站街物魔攻后自动计算；百分比没有加成时保持 0 即可。
              </p>
              <div class="d-grid mt-4">
                <button
                  type="button"
                  class="btn btn-primary btn-lg fw-bold"
                  :disabled="!canCalculate"
                  @click="requestSave"
                >
                  💾 保存当前输入
                </button>
              </div>
              <div class="d-flex justify-content-between align-items-center gap-2 mt-2 small">
                <span class="text-muted">已保存 {{ savedRecords.length }}/{{ MAX_SAVED_STAT_RECORDS }} 条</span>
                <span v-if="saveFeedback" class="text-success text-end">{{ saveFeedback }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="col-lg-8">
          <div class="card glass-card border border-secondary-subtle shadow-sm">
            <div class="card-header bg-light text-dark">
              <h4 class="card-title mb-0">计算结果</h4>
            </div>
            <div class="card-body">
              <div v-if="!result" class="text-center py-5">
                <div class="fs-3 mb-2">🧮</div>
                <p class="text-muted mb-0">填写站街力智与站街物魔攻后显示结果</p>
              </div>
              <template v-else>
                <div class="row g-3 mb-4">
                  <div class="col-sm-6">
                    <div class="h-100 rounded-3 border border-primary-subtle bg-primary-subtle p-3">
                      <div class="small text-primary-emphasis mb-1">基础力智</div>
                      <div class="fs-3 fw-bold text-primary">{{ formatNumber(result.baseInt) }}</div>
                      <div class="small text-muted mt-2">站街力智 ÷ (1 + 力智百分比加成)</div>
                    </div>
                  </div>
                  <div class="col-sm-6">
                    <div class="h-100 rounded-3 border border-warning-subtle bg-warning-subtle p-3">
                      <div class="small text-warning-emphasis mb-1">基础物魔攻</div>
                      <div class="fs-3 fw-bold text-warning-emphasis">{{ formatNumber(result.baseAtk) }}</div>
                      <div class="small text-muted mt-2">由站街物魔攻与站街力智倒推</div>
                    </div>
                  </div>
                </div>

                <div class="rounded-3 border border-success-subtle bg-success-subtle p-4 mb-4">
                  <div class="d-flex flex-wrap align-items-baseline gap-2">
                    <span class="fs-5 fw-semibold text-success-emphasis">1 点基础物魔攻</span>
                    <span class="fs-4 text-success-emphasis">≈</span>
                    <span class="fs-1 fw-bold text-success">{{ formatNumber(result.equivalentBaseInt) }}</span>
                    <span class="fs-5 fw-semibold text-success-emphasis">点基础力智</span>
                  </div>
                  <p class="mb-0 mt-2 small text-success-emphasis">
                    按基础力智计算；受 {{ formatPercent(input.intPercent) }} 力智加成放大后，折合站街力智
                    <strong>{{ formatNumber(result.equivalentPanelInt) }}</strong> 点。
                  </p>
                </div>

                <div class="table-responsive">
                  <table class="table table-sm align-middle mb-0">
                    <thead class="table-light">
                      <tr>
                        <th scope="col">换算明细</th>
                        <th scope="col" class="text-end">面板物魔攻提升</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>每 1 点基础物魔攻</td>
                        <td class="text-end fw-semibold text-success">+{{ formatNumber(result.panelAtkPerBaseAtk) }}</td>
                      </tr>
                      <tr>
                        <td>每 1 点基础力智</td>
                        <td class="text-end fw-semibold">+{{ formatNumber(result.panelAtkPerBaseInt) }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div class="mt-3 pt-3 border-top small text-muted">
                  <div class="d-flex flex-wrap gap-3">
                    <span>
                      站街力智校验：{{ formatNumber(result.baseInt) }} × (1 + {{ formatPercent(input.intPercent) }}) =
                      <span class="text-dark fw-semibold">{{ formatNumber(result.baseInt * result.intRate) }}</span>
                    </span>
                    <span>
                      站街物魔攻校验：{{ formatNumber(input.panelInt) }} ÷ 250 × {{ formatNumber(result.baseAtk) }} × (1 + {{ formatPercent(input.atkPercent) }}) =
                      <span class="text-dark fw-semibold">{{ formatNumber((input.panelInt / 250) * result.baseAtk * result.atkRate) }}</span>
                    </span>
                  </div>
                </div>
              </template>
            </div>
          </div>
        </div>
      </div>

      <div ref="savedRecordsSection" class="row mt-4">
        <div class="col-12">
          <div class="card glass-card border border-secondary-subtle shadow-sm">
            <div class="card-header bg-light text-dark d-flex flex-wrap align-items-center justify-content-between gap-2">
              <h4 class="card-title mb-0">
                已保存数据
                <span class="badge bg-secondary ms-1">{{ savedRecords.length }}/{{ MAX_SAVED_STAT_RECORDS }}</span>
              </h4>
              <div class="d-flex align-items-center gap-2">
                <span class="small text-muted d-none d-sm-inline">最新记录在最前，最多保存 {{ MAX_SAVED_STAT_RECORDS }} 条</span>
                <button
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :aria-expanded="savedRecordsExpanded"
                  aria-controls="savedRecordsBody"
                  @click="savedRecordsExpanded = !savedRecordsExpanded"
                >
                  {{ savedRecordsExpanded ? '收起' : '展开' }}
                </button>
              </div>
            </div>
            <div v-show="savedRecordsExpanded" id="savedRecordsBody" class="card-body">
              <div v-if="savedRecords.length === 0" class="text-center py-4">
                <div class="fs-4 mb-2">💾</div>
                <p class="text-muted mb-0">暂无保存记录，点击左侧「保存当前输入」即可添加</p>
              </div>
              <div v-else class="table-responsive">
                <table class="table table-hover align-middle mb-0">
                  <thead class="table-light">
                    <tr>
                      <th scope="col" class="text-nowrap">保存时间</th>
                      <th scope="col" class="text-end text-nowrap">站街力智</th>
                      <th scope="col" class="text-end text-nowrap">站街物魔攻</th>
                      <th scope="col" class="text-end text-nowrap">力智加成</th>
                      <th scope="col" class="text-end text-nowrap">物魔攻加成</th>
                      <th scope="col" class="text-end text-nowrap">基础力智</th>
                      <th scope="col" class="text-end text-nowrap">基础物魔攻</th>
                      <th scope="col" class="text-end text-nowrap">等效力智</th>
                      <th scope="col" class="text-center text-nowrap">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="record in savedRecordRows" :key="record.id">
                      <td class="text-nowrap small">{{ formatDateTime(record.savedAt) }}</td>
                      <td class="text-end">{{ formatNumber(record.panelInt) }}</td>
                      <td class="text-end">{{ formatNumber(record.panelAtk) }}</td>
                      <td class="text-end">{{ formatPercent(record.intPercent) }}</td>
                      <td class="text-end">{{ formatPercent(record.atkPercent) }}</td>
                      <td class="text-end fw-semibold text-primary">{{ formatNumber(record.result.baseInt) }}</td>
                      <td class="text-end fw-semibold text-warning-emphasis">{{ formatNumber(record.result.baseAtk) }}</td>
                      <td class="text-end fw-semibold text-success">{{ formatNumber(record.result.equivalentBaseInt) }}</td>
                      <td class="text-center text-nowrap">
                        <div class="btn-group btn-group-sm" role="group" aria-label="保存记录操作">
                          <button type="button" class="btn btn-outline-primary" @click="importRecord(record)">导入</button>
                          <button type="button" class="btn btn-outline-danger" @click="removeRecord(record.id)">删除</button>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="row mt-5">
        <div class="col-lg-12">
          <div class="card glass-card border border-secondary-subtle shadow-sm">
            <div class="card-header bg-light text-dark">
              <h4 class="card-title mb-0">计算公式说明</h4>
            </div>
            <div class="card-body text-secondary">
              <div class="row">
                <div class="col-md-6">
                  <ul class="list-unstyled small d-flex flex-column gap-2">
                    <li><strong>站街力智</strong> = 基础力智 × (1 + 力智总百分比加成)</li>
                    <li><strong>站街物魔攻</strong> = 站街力智 ÷ 250 × 基础物魔攻 × (1 + 物魔攻总百分比加成)</li>
                    <li><strong>基础力智</strong> = 站街力智 ÷ (1 + 力智总百分比加成)</li>
                    <li><strong>1 点基础物魔攻提升</strong> = 站街力智 ÷ 250 × (1 + 物魔攻总百分比加成)</li>
                  </ul>
                </div>
                <div class="col-md-6">
                  <ul class="list-unstyled small d-flex flex-column gap-2">
                    <li><strong>基础物魔攻</strong> = 站街物魔攻 × 250 ÷ [站街力智 × (1 + 物魔攻总百分比加成)]</li>
                    <li><strong>1 点基础力智提升</strong> = 基础物魔攻 ÷ 250 × (1 + 物魔攻%) × (1 + 力智%)</li>
                    <li><strong>等效力智</strong> = 1 点基础物魔攻提升 ÷ 1 点基础力智提升 = 基础力智 ÷ 基础物魔攻</li>
                    <li><strong>折合站街力智</strong> = 等效力智 × (1 + 力智总百分比加成)</li>
                  </ul>
                </div>
              </div>
              <p class="small text-muted mb-0 mt-3">
                百分比按「%」填写，例如 30 表示 30%；公式中的 250 为面板换算固定除数。
              </p>
            </div>
          </div>
        </div>
      </div>

      <template #overlay>
        <div v-if="showQuickSelect">
          <div
            class="modal fade show d-block"
            tabindex="-1"
            role="dialog"
            aria-modal="true"
            aria-labelledby="quickSelectTitle"
            @click.self="closeQuickSelect"
          >
            <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
              <div class="modal-content">
                <div class="modal-header bg-primary-subtle">
                  <h5 id="quickSelectTitle" class="modal-title fw-bold">
                    {{ quickSelectType === 'int' ? '力智百分比快速选择' : '物魔攻百分比快速选择' }}
                  </h5>
                  <button type="button" class="btn-close" aria-label="关闭" @click="closeQuickSelect"></button>
                </div>
                <div class="modal-body">
                  <p class="small text-muted mb-3">按部位选择，未选择按 0 计算；应用后会替换当前百分比输入值。</p>
                  <div class="row g-3">
                    <div v-for="group in quickGroups" :key="group.key" class="col-md-6">
                      <div class="border rounded-3 p-3 h-100">
                        <div class="d-flex align-items-center justify-content-between mb-2">
                          <span class="fw-bold">{{ group.label }}</span>
                          <span class="badge bg-light text-secondary fw-normal">{{ group.type === 'toggle' ? '固定加成' : group.shared ? '共享选择' : '单选' }}</span>
                        </div>
                        <div v-if="group.type === 'toggle'" class="form-check form-switch mb-0">
                          <input
                            :id="`quick-${quickSelectType}-${group.key}`"
                            v-model="quickSelections[quickSelectType][group.key]"
                            class="form-check-input"
                            type="checkbox"
                          />
                          <label class="form-check-label" :for="`quick-${quickSelectType}-${group.key}`">
                            {{ group.label }} <span class="text-primary fw-semibold">+{{ group.value }}%</span>
                          </label>
                        </div>
                        <div v-else-if="group.type === 'setPotential'" class="row g-2">
                          <div class="col-6">
                            <select
                              v-model="quickSetPotentialGrade"
                              class="form-select"
                              :class="quickSetPotentialGrade ? '' : 'text-muted'"
                              aria-label="套装潜能大等级"
                              @change="handleSetPotentialGradeChange"
                            >
                              <option :value="null" disabled hidden>稀有...</option>
                              <option v-for="grade in group.grades" :key="grade" :value="grade">{{ grade }}</option>
                            </select>
                          </div>
                          <div class="col-6">
                            <select
                              v-model="quickSetPotentialLevel"
                              class="form-select"
                              :class="quickSetPotentialLevel ? '' : 'text-muted'"
                              aria-label="套装潜能小等级"
                              :disabled="!quickSetPotentialGrade || quickSetPotentialGrade === '超凡'"
                            >
                              <option :value="null" disabled hidden>Ⅰ、Ⅱ...</option>
                              <option v-for="level in group.levels" :key="level" :value="level">{{ level }}</option>
                            </select>
                          </div>
                          <div class="form-text">力智与物魔攻共享此套装潜能选择</div>
                        </div>
                        <div v-else class="d-flex flex-wrap gap-2">
                          <button
                            v-for="option in group.options"
                            :key="option.value"
                            type="button"
                            class="btn btn-sm"
                            :class="isQuickOptionSelected(group.key, option.value) ? 'btn-primary' : 'btn-outline-secondary'"
                            @click="toggleQuickOption(group.key, option.value)"
                          >
                            {{ option.label }} +{{ option.value }}%
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div class="modal-footer flex-wrap gap-2 justify-content-between">
                  <div class="small text-muted">
                    当前值 <span class="fw-semibold text-dark">{{ currentQuickPercentText }}</span>
                  </div>
                  <div class="d-flex flex-wrap align-items-center gap-2">
                    <div class="fw-bold">合计：<span class="text-primary fs-5">{{ formatPercent(quickTotal) }}</span></div>
                    <button type="button" class="btn btn-outline-secondary" @click="resetQuickSelections">清空</button>
                    <button type="button" class="btn btn-secondary" @click="closeQuickSelect">取消</button>
                    <button type="button" class="btn btn-primary" :disabled="!hasQuickSelection" @click="applyQuickSelect">应用</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="modal-backdrop fade show"></div>
        </div>

        <div v-if="showOverwriteConfirm">
          <div
            class="modal fade show d-block"
            tabindex="-1"
            role="dialog"
            aria-modal="true"
            aria-labelledby="overwriteConfirmTitle"
            @click.self="cancelOverwrite"
          >
            <div class="modal-dialog modal-dialog-centered">
              <div class="modal-content">
                <div class="modal-header bg-warning-subtle">
                  <h5 id="overwriteConfirmTitle" class="modal-title fw-bold">保存数量已达上限</h5>
                  <button type="button" class="btn-close" aria-label="关闭" @click="cancelOverwrite"></button>
                </div>
                <div class="modal-body">
                  <p class="mb-2">
                    最多保存 <strong>{{ MAX_SAVED_STAT_RECORDS }}</strong> 条输入数据，继续保存将自动删除最先保存的记录：
                  </p>
                  <div v-if="oldestSavedRecord" class="rounded-3 border bg-light p-3 small">
                    <div class="fw-semibold mb-1">{{ formatDateTime(oldestSavedRecord.savedAt) }}</div>
                    <div>站街力智 {{ formatNumber(oldestSavedRecord.panelInt) }} ｜ 站街物魔攻 {{ formatNumber(oldestSavedRecord.panelAtk) }}</div>
                    <div>力智加成 {{ formatPercent(oldestSavedRecord.intPercent) }} ｜ 物魔攻加成 {{ formatPercent(oldestSavedRecord.atkPercent) }}</div>
                  </div>
                  <p class="mb-0 mt-3 text-muted small">点击「确认保存」后才会执行删除并保存新记录。</p>
                </div>
                <div class="modal-footer">
                  <button type="button" class="btn btn-secondary" @click="cancelOverwrite">取消</button>
                  <button type="button" class="btn btn-warning text-dark fw-bold" @click="confirmOverwrite">确认保存</button>
                </div>
              </div>
            </div>
          </div>
          <div class="modal-backdrop fade show"></div>
        </div>
      </template>
  </PageLayout>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import PageLayout from '../components/PageLayout.vue'
import { PERCENT_QUICK_GROUPS } from '../constants/statData'
import { calculateStatConversion } from '../utils/statCalculator'
import {
  MAX_SAVED_STAT_RECORDS,
  addStatRecord,
  loadStatRecords,
  persistStatRecords
} from '../utils/statRecords'

const input = ref({
  panelInt: null,
  panelAtk: null,
  intPercent: 0,
  atkPercent: 0
})

// 保存记录按最新在前排列；刷新页面后仍从 localStorage 恢复
const savedRecords = ref(loadStatRecords())
// 默认折叠，避免 20 条记录把页面撑长
const savedRecordsExpanded = ref(false)
const savedRecordsSection = ref(null)
const showOverwriteConfirm = ref(false)
const pendingRecord = ref(null)
const saveFeedback = ref('')

// 百分比快速选择：力智/物魔攻的选择互不影响；套装潜能选择共享
const showQuickSelect = ref(false)
const quickSelectType = ref('int')
const createQuickSelections = (type, useDefaults = true) => {
  const selections = {}
  PERCENT_QUICK_GROUPS[type].forEach(group => {
    if (group.type === 'single') {
      selections[group.key] = useDefaults ? (group.default ?? null) : null
    } else if (group.type === 'toggle') {
      selections[group.key] = useDefaults ? (group.default ?? false) : false
    }
  })
  return selections
}
const quickSelections = ref({
  int: createQuickSelections('int'),
  atk: createQuickSelections('atk')
})
// 套装潜能用「大等级 + 小等级」共享（同一档位在力智/物魔攻下数值不同，不能直接共享百分比）
const quickSetPotentialGrade = ref(null)
const quickSetPotentialLevel = ref(null)

// v-model.number 在输入框清空时返回空字符串、输入非法内容时返回原字符串，
// 因此不能用 !== null 判断，必须显式校验是一个有限数字。
const isValidNumber = (value) => typeof value === 'number' && Number.isFinite(value)
const isBlank = (value) => value === null || value === undefined || value === ''

const positiveFields = [
  { key: 'panelInt', label: '站街力智' },
  { key: 'panelAtk', label: '站街物魔攻' }
]
const percentFields = [
  { key: 'intPercent', label: '力智总百分比加成' },
  { key: 'atkPercent', label: '物魔攻总百分比加成' }
]

// 仅在用户确实填了非法内容时给出红字提示；留空只禁用计算，不提前报错
const validationMessage = computed(() => {
  for (const { key, label } of positiveFields) {
    const value = input.value[key]
    if (!isBlank(value) && (!isValidNumber(value) || value <= 0)) {
      return `${label}需为大于 0 的数字`
    }
  }
  for (const { key, label } of percentFields) {
    const value = input.value[key]
    if (!isBlank(value) && (!isValidNumber(value) || value < 0)) {
      return `${label}需为不小于 0 的数字`
    }
  }
  return ''
})

const canCalculate = computed(() => {
  return positiveFields.every(({ key }) => {
    const value = input.value[key]
    return isValidNumber(value) && value > 0
  }) && percentFields.every(({ key }) => {
    const value = input.value[key]
    return isValidNumber(value) && value >= 0
  })
})

const result = computed(() => {
  if (!canCalculate.value) return null
  return calculateStatConversion({
    panelInt: input.value.panelInt,
    panelAtk: input.value.panelAtk,
    intPercent: input.value.intPercent,
    atkPercent: input.value.atkPercent
  })
})

const quickGroups = computed(() => PERCENT_QUICK_GROUPS[quickSelectType.value])
const activeQuickSelections = computed(() => quickSelections.value[quickSelectType.value])

const quickTotal = computed(() => {
  return quickGroups.value.reduce((total, group) => {
    if (group.key === 'setPotential') {
      const option = group.options.find(item =>
        item.grade === quickSetPotentialGrade.value &&
        (item.grade === '超凡' || item.level === quickSetPotentialLevel.value)
      )
      return total + (option ? option.value : 0)
    }
    const selected = activeQuickSelections.value[group.key]
    if (group.type === 'toggle') {
      return total + (selected ? group.value : 0)
    }
    return total + (selected || 0)
  }, 0)
})

const hasQuickSelection = computed(() => quickTotal.value > 0)

const oldestSavedRecord = computed(() => {
  return savedRecords.value[savedRecords.value.length - 1] || null
})

// 保存记录中只存输入；基础值按当前公式实时计算，避免公式调整后展示旧结果
const savedRecordRows = computed(() => {
  return savedRecords.value.map(record => ({
    ...record,
    result: calculateStatConversion(record)
  }))
})

const hasAnyInput = computed(() => {
  return input.value.panelInt !== null ||
    input.value.panelAtk !== null ||
    input.value.intPercent !== 0 ||
    input.value.atkPercent !== 0
})

const numberFormatter = new Intl.NumberFormat('zh-CN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})

const formatNumber = (value) => numberFormatter.format(value)
const formatPercent = (value) => `${numberFormatter.format(value)}%`

const currentQuickPercentText = computed(() => {
  const value = quickSelectType.value === 'int' ? input.value.intPercent : input.value.atkPercent
  return isValidNumber(value) ? formatPercent(value) : '未填写'
})

const isQuickOptionSelected = (key, value) => activeQuickSelections.value[key] === value

const handleSetPotentialGradeChange = () => {
  if (!quickSetPotentialGrade.value || quickSetPotentialGrade.value === '超凡') {
    quickSetPotentialLevel.value = null
  }
}

const toggleQuickOption = (key, value) => {
  const selections = activeQuickSelections.value
  selections[key] = selections[key] === value ? null : value
}

const openQuickSelect = (type) => {
  quickSelectType.value = type
  showQuickSelect.value = true
}

const closeQuickSelect = () => {
  showQuickSelect.value = false
}

const resetQuickSelections = () => {
  quickSelections.value[quickSelectType.value] = createQuickSelections(quickSelectType.value, false)
  quickSetPotentialGrade.value = null
  quickSetPotentialLevel.value = null
}

const applyQuickSelect = () => {
  if (!hasQuickSelection.value) return
  if (quickSelectType.value === 'int') {
    input.value.intPercent = quickTotal.value
  } else {
    input.value.atkPercent = quickTotal.value
  }
  showQuickSelect.value = false
}

const dateTimeFormatter = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false
})

const formatDateTime = (timestamp) => dateTimeFormatter.format(new Date(timestamp))

const createQuickSelectionSnapshot = () => ({
  int: { ...quickSelections.value.int },
  atk: { ...quickSelections.value.atk },
  setPotentialGrade: quickSetPotentialGrade.value,
  setPotentialLevel: quickSetPotentialLevel.value
})

const resetQuickSelectionState = () => {
  quickSelections.value = {
    int: createQuickSelections('int'),
    atk: createQuickSelections('atk')
  }
  quickSetPotentialGrade.value = null
  quickSetPotentialLevel.value = null
}

const applyQuickSelectionSnapshot = (snapshot) => {
  if (!snapshot || typeof snapshot !== 'object') {
    resetQuickSelectionState()
    return
  }
  quickSelections.value = {
    int: {
      ...createQuickSelections('int'),
      ...(snapshot.int && typeof snapshot.int === 'object' ? snapshot.int : {})
    },
    atk: {
      ...createQuickSelections('atk'),
      ...(snapshot.atk && typeof snapshot.atk === 'object' ? snapshot.atk : {})
    }
  }
  quickSetPotentialGrade.value = typeof snapshot.setPotentialGrade === 'string' ? snapshot.setPotentialGrade : null
  quickSetPotentialLevel.value = typeof snapshot.setPotentialLevel === 'string' ? snapshot.setPotentialLevel : null
}

const createRecord = () => ({
  id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
  savedAt: Date.now(),
  panelInt: input.value.panelInt,
  panelAtk: input.value.panelAtk,
  intPercent: input.value.intPercent,
  atkPercent: input.value.atkPercent,
  quickSelections: createQuickSelectionSnapshot()
})

const commitRecord = (record) => {
  const replacingOldest = savedRecords.value.length >= MAX_SAVED_STAT_RECORDS
  savedRecords.value = addStatRecord(savedRecords.value, record)
  persistStatRecords(savedRecords.value)
  saveFeedback.value = replacingOldest
    ? `已保存，并删除 1 条最早记录（${savedRecords.value.length}/${MAX_SAVED_STAT_RECORDS}）`
    : `已保存（${savedRecords.value.length}/${MAX_SAVED_STAT_RECORDS}）`
}

const requestSave = () => {
  if (!canCalculate.value) return
  const record = createRecord()
  if (savedRecords.value.length >= MAX_SAVED_STAT_RECORDS) {
    pendingRecord.value = record
    showOverwriteConfirm.value = true
    return
  }
  commitRecord(record)
}

const cancelOverwrite = () => {
  showOverwriteConfirm.value = false
  pendingRecord.value = null
}

const confirmOverwrite = () => {
  const record = pendingRecord.value
  showOverwriteConfirm.value = false
  pendingRecord.value = null
  if (record) commitRecord(record)
}

const importRecord = (record) => {
  input.value = {
    panelInt: record.panelInt,
    panelAtk: record.panelAtk,
    intPercent: record.intPercent,
    atkPercent: record.atkPercent
  }
  applyQuickSelectionSnapshot(record.quickSelections)
  saveFeedback.value = `已导入 ${formatDateTime(record.savedAt)} 的记录`
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const jumpToSavedRecords = async () => {
  savedRecordsExpanded.value = true
  await nextTick()
  savedRecordsSection.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const removeRecord = (id) => {
  const nextRecords = savedRecords.value.filter(record => record.id !== id)
  if (nextRecords.length === savedRecords.value.length) return
  savedRecords.value = nextRecords
  persistStatRecords(savedRecords.value)
  saveFeedback.value = '已删除 1 条保存记录'
}

const resetInput = () => {
  input.value = {
    panelInt: null,
    panelAtk: null,
    intPercent: 0,
    atkPercent: 0
  }
  resetQuickSelectionState()
  saveFeedback.value = ''
}
</script>
