<template>
  <PageLayout
    title="伤害倍率计算器"
    icon="💥"
    subtitle="汇总站街面板、75级贴膜与各类伤害词条，计算进图面板、最终倍率与预期伤害"
  >
    <div class="row g-4">
      <div class="col-lg-5">
        <div class="card glass-card border border-secondary-subtle shadow-sm">
          <div class="card-header bg-light text-dark d-flex flex-wrap align-items-center justify-content-between gap-2">
            <h4 class="card-title mb-0">输入词条</h4>
            <div class="d-flex gap-2">
              <button type="button" class="btn btn-sm btn-outline-primary" @click="jumpToSavedRecords">
                已保存 {{ savedRecords.length }}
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
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
              <h6 class="text-uppercase text-muted small fw-bold mb-0">站街面板</h6>
              <div class="d-flex flex-wrap gap-2">
                <button type="button" class="btn btn-sm btn-outline-primary" @click="showFilmQuickSelect = true">
                  ⚡ 快速选择（力智 / 物魔攻 / 贴膜）
                </button>
              </div>
            </div>
            <div class="row g-3 mb-2">
              <div class="col-sm-6">
                <label class="form-label" for="panelInt">站街力智</label>
                <input
                  id="panelInt"
                  v-model.number="input.panelInt"
                  type="number"
                  min="1"
                  step="0.01"
                  class="form-control"
                  placeholder="例如 5000"
                />
              </div>
              <div class="col-sm-6">
                <label class="form-label" for="panelAtk">站街物魔攻</label>
                <input
                  id="panelAtk"
                  v-model.number="input.panelAtk"
                  type="number"
                  min="1"
                  step="0.01"
                  class="form-control"
                  placeholder="例如 3000"
                />
              </div>
              <div class="col-sm-6">
                <label class="form-label" for="intPercent">力智总百分比加成</label>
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
              </div>
              <div class="col-sm-6">
                <label class="form-label" for="atkPercent">物魔攻总百分比加成</label>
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
              </div>
            </div>
            <p v-if="panelValidationMessage" class="text-danger small mb-2">{{ panelValidationMessage }}</p>
            <div class="rounded-3 border border-secondary-subtle bg-light p-2 mb-4 small text-muted">
              <div v-if="panelResult">
                进图物魔攻：<strong class="text-success">{{ formatNumber(panelResult.newPanelAtk) }}</strong>
                <span class="ms-1">（较站街 {{ formatSignedPercent(panelResult.panelAtkChangeRate * 100) }}）</span>
              </div>
              <div v-if="panelResult" class="mt-1">
                进图力智：<strong class="text-success">{{ formatNumber(panelResult.newPanelInt) }}</strong>
                <span class="ms-1">（较站街 {{ formatSignedPercent(panelIntChangeRate * 100) }}）</span>
              </div>
              <div v-else>填写完整站街面板后，自动计算含贴膜的进图物魔攻与进图力智。</div>
              <div class="mt-1">已选贴膜：<strong>{{ filmStats.selectedSlotCount }}/{{ FILM_SLOTS.length }}</strong> 处<span>（{{ filmSummaryText }}）</span></div>
              <div v-if="hasCustomAdjustment" class="mt-1">自定义微调：{{ customSummaryText }}</div>
              <div class="mt-1 text-muted">贴膜固定属性已包含在站街面板中，本页只叠加词条1/词条2；CD类、特定技能强化和刷新暂不支持计算。</div>
            </div>

            <div v-if="!panelResult" class="mb-4">
              <label class="form-label" for="attack">攻击力（未填写站街面板时手动使用）</label>
              <div class="input-group">
                <input
                  id="attack"
                  v-model.number="input.attack"
                  type="number"
                  min="0"
                  step="0.01"
                  class="form-control"
                  placeholder="例如 3000"
                />
              </div>
              <div class="form-text">技能按 {{ DAMAGE_SKILL_ATTACK_RATE }}% × 物魔攻倍率计算。</div>
            </div>

            <h6 class="text-uppercase text-muted small fw-bold mb-3">伤害词条</h6>
            <div class="row g-3 mb-1">
              <div class="col-sm-6 col-xl-4">
                <label class="form-label" for="yellowDamage">伤害（黄字）</label>
                <div class="input-group">
                  <input
                    id="yellowDamage"
                    v-model.number="input.yellowDamage"
                    type="number"
                    min="0"
                    step="0.1"
                    class="form-control"
                    placeholder="例如 12"
                  />
                  <span class="input-group-text">%</span>
                </div>
              </div>
              <div class="col-sm-6 col-xl-4">
                <label class="form-label" for="whiteDamage">附加伤害（白字）</label>
                <div class="input-group">
                  <input
                    id="whiteDamage"
                    v-model.number="input.whiteDamage"
                    type="number"
                    min="0"
                    step="0.1"
                    class="form-control"
                    placeholder="例如 20"
                  />
                  <span class="input-group-text">%</span>
                </div>
              </div>
              <div class="col-sm-6 col-xl-4">
                <label class="form-label" for="abnormalDamage">异常伤害</label>
                <div class="input-group">
                  <input
                    id="abnormalDamage"
                    v-model.number="input.abnormalDamage"
                    type="number"
                    min="0"
                    step="0.1"
                    class="form-control"
                    placeholder="例如 13"
                  />
                  <span class="input-group-text">%</span>
                </div>
              </div>
            </div>
            <p class="form-text mb-4">
              异常伤害与黄字、白字同类：多个异常伤害词条先加算，再作为独立乘区与其他词条相乘。
            </p>

            <h6 class="text-uppercase text-muted small fw-bold mb-3">暴击词条</h6>
            <div class="row g-3 mb-1">
              <div class="col-sm-6">
                <label class="form-label" for="critRate">暴击率</label>
                <div class="input-group">
                  <input
                    id="critRate"
                    v-model.number="input.critRate"
                    type="number"
                    min="0"
                    :max="MAX_CRIT_RATE"
                    step="0.1"
                    class="form-control"
                    placeholder="例如 80"
                  />
                  <span class="input-group-text">%</span>
                </div>
              </div>
              <div class="col-sm-6">
                <label class="form-label" for="critDamageBonus">暴击伤害提升</label>
                <div class="input-group">
                  <input
                    id="critDamageBonus"
                    v-model.number="input.critDamageBonus"
                    type="number"
                    min="0"
                    step="0.1"
                    class="form-control"
                    placeholder="例如 100"
                  />
                  <span class="input-group-text">%</span>
                </div>
              </div>
            </div>
            <p class="form-text mb-4">
              基础暴伤 +{{ BASE_CRIT_DAMAGE_BONUS_RATE }}%，面板未计算；例如面板 +100% 时，实际暴击伤害为 1 × (1 + {{ BASE_CRIT_DAMAGE_BONUS_RATE }}% + 100%)。
            </p>

            <h6 class="text-uppercase text-muted small fw-bold mb-3">属性词条</h6>
            <div class="row g-3 mb-1">
              <div class="col-sm-6">
                <label class="form-label" for="elementalStrength">属性强化（属强）</label>
                <input
                  id="elementalStrength"
                  v-model.number="input.elementalStrength"
                  type="number"
                  min="0"
                  step="1"
                  class="form-control"
                  :placeholder="`例如 ${ELEMENT_STRENGTH_PER_100_PERCENT}`"
                />
              </div>
              <div class="col-sm-6">
                <label class="form-label" for="elementalResistance">属性抗性（属抗）</label>
                <input
                  id="elementalResistance"
                  v-model.number="input.elementalResistance"
                  type="number"
                  step="1"
                  class="form-control"
                  placeholder="例如 20"
                />
              </div>
              <div class="col-sm-6">
                <label class="form-label" for="elementalWhite">属性白字（属性伤害）</label>
                <div class="input-group">
                  <input
                    id="elementalWhite"
                    v-model.number="input.elementalWhite"
                    type="number"
                    min="0"
                    step="0.1"
                    class="form-control"
                    placeholder="例如 20"
                  />
                  <span class="input-group-text">%</span>
                </div>
              </div>
            </div>
            <p class="form-text mb-4">
              有效属强 = 属强 - 属抗；属强乘区 = 1 + {{ ELEMENT_ATTACK_BASE_DAMAGE_RATE }}% + 有效属强 / {{ ELEMENT_STRENGTH_PER_100_PERCENT }}（默认按有属性攻击计算）。属性白字即属性伤害，按团武属强算法：实际值 = 属性白字 × 属强乘区，计入白字乘区。
            </p>

            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
              <h6 class="text-uppercase text-muted small fw-bold mb-0">技攻</h6>
              <button type="button" class="btn btn-sm btn-outline-primary" @click="addSkillAttackEntry">
                + 添加额外技攻
              </button>
            </div>

            <div class="row g-3 mb-2">
              <div class="col-sm-6 col-xl-4">
                <label class="form-label" for="standingSkillAttack">站街技攻</label>
                <div class="input-group">
                  <input
                    id="standingSkillAttack"
                    v-model.number="input.standingSkillAttack"
                    type="number"
                    min="0"
                    step="0.1"
                    class="form-control"
                    placeholder="例如 8000"
                  />
                  <span class="input-group-text">%</span>
                </div>
              </div>
              <div class="col-sm-6 col-xl-4">
                <label class="form-label" for="passiveSkillAttack">技能被动技攻</label>
                <div class="input-group">
                  <input
                    id="passiveSkillAttack"
                    v-model.number="input.passiveSkillAttack"
                    type="number"
                    min="0"
                    step="0.1"
                    class="form-control"
                    placeholder="例如 14"
                  />
                  <span class="input-group-text">%</span>
                </div>
                <div class="d-flex align-items-center gap-2 mt-1">
                  <span class="small text-muted">快捷</span>
                  <div class="btn-group btn-group-sm" role="group" aria-label="技能被动技攻快速选择">
                    <button
                      v-for="value in PASSIVE_SKILL_ATTACK_PRESETS"
                      :key="value"
                      type="button"
                      class="btn"
                      :class="input.passiveSkillAttack === value ? 'btn-primary' : 'btn-outline-primary'"
                      @click="input.passiveSkillAttack = value"
                    >
                      {{ value }}%
                    </button>
                  </div>
                </div>
              </div>
              <div class="col-sm-6 col-xl-4">
                <label class="form-label" for="buffSkillAttack">技能buff技攻</label>
                <div class="input-group">
                  <input
                    id="buffSkillAttack"
                    v-model.number="input.buffSkillAttack"
                    type="number"
                    min="0"
                    step="0.1"
                    class="form-control"
                    placeholder="例如 12.5"
                  />
                  <span class="input-group-text">%</span>
                </div>
                <div class="d-flex align-items-center gap-2 mt-1">
                  <span class="small text-muted">快捷</span>
                  <div class="btn-group btn-group-sm" role="group" aria-label="技能buff技攻快速选择">
                    <button
                      v-for="value in BUFF_SKILL_ATTACK_PRESETS"
                      :key="value"
                      type="button"
                      class="btn"
                      :class="input.buffSkillAttack === value ? 'btn-primary' : 'btn-outline-primary'"
                      @click="selectBuffSkillAttackPreset(value)"
                    >
                      {{ value }}%
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div class="form-check form-switch mb-2">
              <input
                id="buffSkillAttackActive"
                v-model="input.buffSkillAttackActive"
                class="form-check-input"
                type="checkbox"
              />
              <label class="form-check-label small" for="buffSkillAttackActive">
                计入技能buff技攻（进图主动释放后生效，站街不计算）
              </label>
            </div>
            <p class="form-text mb-2">
              站街技攻为面板总技攻，技能被动技攻会从站街技攻中折算基础装备技攻；额外技攻用于补充未包含在站街面板中的装备/触发类技攻，已包含在站街技攻中时不要重复填写。
            </p>

            <div
              v-for="(entry, index) in input.skillAttackEntries"
              :key="entry.id"
              class="input-group input-group-sm mb-2"
            >
              <span class="input-group-text" style="min-width: 5.5rem;">额外技攻 {{ index + 1 }}</span>
              <input
                v-model.number="entry.value"
                type="number"
                min="0"
                step="0.1"
                class="form-control"
                :aria-label="`额外技攻 ${index + 1}`"
                placeholder="例如 10"
              />
              <span class="input-group-text">%</span>
              <button
                type="button"
                class="btn btn-outline-danger"
                :disabled="input.skillAttackEntries.length === 1"
                @click="removeSkillAttackEntry(index)"
              >
                删除
              </button>
            </div>
            <p class="form-text mb-2">多条额外技攻按 (1 + 技攻a) × (1 + 技攻b) × … 乘算，与装备技攻乘算口径一致。</p>
            <div v-if="result" class="rounded-3 border border-secondary-subtle bg-light p-2 mb-3 small text-muted">
              技攻乘区 ×{{ formatFactor(result.skillAttackMultiplier) }} ｜
              装备技攻 +{{ formatPercent(result.skillAttackBreakdown.equipmentSkillAttack) }} ｜
              技能技攻 +{{ formatPercent(result.skillAttackBreakdown.effectiveSkillAttack) }}
            </div>

            <p v-if="validationMessage" class="text-danger small mb-3">{{ validationMessage }}</p>
            <div class="d-grid">
              <button
                type="button"
                class="btn btn-primary btn-lg fw-bold"
                :disabled="!canSave"
                aria-keyshortcuts="Control+S"
                title="快捷键：Ctrl+S"
                @click="requestSave"
              >
                💾 保存当前词条
              </button>
            </div>
            <div class="d-flex justify-content-between align-items-center gap-2 mt-2 small">
              <span class="text-muted">已保存 {{ savedRecords.length }}/{{ MAX_SAVED_DAMAGE_RECORDS }} 条</span>
              <span v-if="saveFeedback" class="text-success text-end">{{ saveFeedback }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="col-lg-7">
        <div class="card glass-card border border-secondary-subtle shadow-sm">
          <div class="card-header bg-light text-dark">
            <h4 class="card-title mb-0">计算结果</h4>
          </div>
          <div class="card-body">
            <div v-if="!result" class="text-center py-5">
              <div class="fs-3 mb-2">💥</div>
              <p class="text-muted mb-0">请检查输入词条后查看结果</p>
            </div>
            <template v-else>
              <div class="rounded-4 border border-success-subtle bg-success-subtle p-4 mb-4">
                <div class="row g-4 align-items-center">
                  <div class="col-md-6">
                    <div class="small text-success-emphasis fw-semibold mb-1">最终伤害倍率</div>
                    <div class="display-5 fw-bold text-success">
                      <span class="fs-3 me-1">×</span>{{ formatMultiplier(result.finalMultiplier) }}
                    </div>
                    <div class="mt-2">
                      <span class="badge bg-success fs-6">伤害提升 +{{ formatPercent(result.finalIncrease * 100) }}</span>
                    </div>
                    <div class="small text-success-emphasis mt-2">各乘区相乘；属强乘区默认包含属性攻击的 {{ ELEMENT_ATTACK_BASE_DAMAGE_RATE }}% 基础伤害</div>
                  </div>
                  <div class="col-md-6">
                    <div class="small text-success-emphasis fw-semibold mb-1">{{ DAMAGE_SKILL_ATTACK_RATE }}% 物魔攻技能预期伤害</div>
                    <div class="fs-2 fw-bold text-success">{{ expectedDamage === null ? '—' : formatNumber(expectedDamage) }}</div>
                    <div class="small text-muted mt-1">
                      {{ expectedDamage === null
                        ? '填写站街面板或攻击力后自动计算'
                        : `${panelResult ? '进图物魔攻' : '攻击力'} ${formatNumber(effectiveAttack)} × ${DAMAGE_SKILL_ATTACK_RATE}% × ${formatMultiplier(result.finalMultiplier)}` }}
                    </div>
                  </div>
                </div>
              </div>

              <div class="table-responsive">
                <table class="table table-sm align-middle mb-0">
                  <thead class="table-light">
                    <tr>
                      <th scope="col">乘区</th>
                      <th scope="col">输入条件</th>
                      <th scope="col" class="text-end">乘区系数</th>
                      <th scope="col" class="text-end">提升</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><span class="badge bg-danger-subtle text-danger-emphasis">黄字</span></td>
                      <td class="small text-muted">伤害 +{{ formatPercent(totalYellowDamage) }}</td>
                      <td class="text-end fw-semibold">×{{ formatFactor(result.yellowMultiplier) }}</td>
                      <td class="text-end text-success">+{{ formatPercent((result.yellowMultiplier - 1) * 100) }}</td>
                    </tr>
                    <tr>
                      <td><span class="badge bg-warning-subtle text-warning-emphasis">白字</span></td>
                      <td class="small text-muted">{{ whiteDetail }}</td>
                      <td class="text-end fw-semibold">×{{ formatFactor(result.whiteMultiplier) }}</td>
                      <td class="text-end text-success">+{{ formatPercent((result.whiteMultiplier - 1) * 100) }}</td>
                    </tr>
                    <tr>
                      <td><span class="badge bg-dark-subtle text-dark-emphasis">异常</span></td>
                      <td class="small text-muted">异常伤害 +{{ formatPercent(totalAbnormalDamage) }}</td>
                      <td class="text-end fw-semibold">×{{ formatFactor(result.abnormalMultiplier) }}</td>
                      <td class="text-end text-success">+{{ formatPercent((result.abnormalMultiplier - 1) * 100) }}</td>
                    </tr>
                    <tr>
                      <td><span class="badge bg-primary-subtle text-primary-emphasis">暴击</span></td>
                      <td class="small text-muted">
                        暴击率 {{ formatPercent(totalCritRate) }} ｜ 暴伤 +{{ formatPercent(result.totalCritDamage) }}
                      </td>
                      <td class="text-end fw-semibold">×{{ formatFactor(result.critMultiplier) }}</td>
                      <td class="text-end text-success">+{{ formatPercent((result.critMultiplier - 1) * 100) }}</td>
                    </tr>
                    <tr>
                      <td><span class="badge bg-info-subtle text-info-emphasis">属强</span></td>
                      <td class="small text-muted">
                        属强 {{ formatNumber(totalElementalStrength) }} − 属抗 {{ formatNumber(valueOrZero(input.elementalResistance)) }} = 有效 {{ formatNumber(result.effectiveElementalStrength) }}
                      </td>
                      <td class="text-end fw-semibold">×{{ formatFactor(result.elementMultiplier) }}</td>
                      <td class="text-end text-success">+{{ formatPercent((result.elementMultiplier - 1) * 100) }}</td>
                    </tr>
                    <tr>
                      <td><span class="badge bg-secondary-subtle text-secondary-emphasis">技攻</span></td>
                      <td class="small text-muted">{{ skillAttackDetail }}</td>
                      <td class="text-end fw-semibold">×{{ formatFactor(result.skillAttackMultiplier) }}</td>
                      <td class="text-end text-success">+{{ formatPercent((result.skillAttackMultiplier - 1) * 100) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div class="rounded-3 border border-secondary-subtle bg-light p-3 mt-4 small text-muted">
                <div class="d-flex flex-wrap gap-3">
                  <span>基础技能伤害：<strong class="text-dark">{{ skillDamage === null ? '—' : formatNumber(skillDamage) }}</strong></span>
                  <span>计算方式：{{ panelResult ? '进图物魔攻' : '攻击力' }} × {{ DAMAGE_SKILL_ATTACK_RATE }}% × 最终倍率</span>
                </div>
              </div>
            </template>
          </div>
        </div>

        <div class="card glass-card border border-secondary-subtle shadow-sm mt-4">
          <div class="card-header bg-light text-dark d-flex flex-wrap align-items-center justify-content-between gap-2">
            <h4 class="card-title mb-0">📊 分析报告</h4>
            <span class="small text-muted">基于进图力智 / 进图物魔攻与上方技攻数据</span>
          </div>
          <div class="card-body text-secondary">
            <div v-if="!reportConversion" class="text-center py-4">
              <div class="fs-4 mb-2">📊</div>
              <p class="text-muted mb-0">填写完整站街面板（力智、物魔攻、力智%、物魔攻%）后显示分析报告</p>
            </div>
            <template v-else>
              <div class="row g-3 mb-3">
                <div class="col-sm-6">
                  <div class="h-100 rounded-3 border border-primary-subtle bg-primary-subtle p-3">
                    <div class="small text-primary-emphasis mb-1">进图基础力智</div>
                    <div class="fs-3 fw-bold text-primary">{{ formatNumber(reportConversion.baseInt) }}</div>
                    <div class="small text-muted mt-2">进图力智 ÷ (1 + 进图力智 {{ formatPercent(reportIntPercent) }})</div>
                  </div>
                </div>
                <div class="col-sm-6">
                  <div class="h-100 rounded-3 border border-warning-subtle bg-warning-subtle p-3">
                    <div class="small text-warning-emphasis mb-1">进图基础物魔攻</div>
                    <div class="fs-3 fw-bold text-warning-emphasis">{{ formatNumber(reportConversion.baseAtk) }}</div>
                    <div class="small text-muted mt-2">由进图物魔攻与进图力智倒推</div>
                  </div>
                </div>
              </div>

              <div class="rounded-3 border border-success-subtle bg-success-subtle p-4 mb-3">
                <div class="d-flex flex-wrap align-items-baseline justify-content-between gap-2">
                  <div class="d-flex flex-wrap align-items-baseline gap-2">
                    <span class="fs-5 fw-semibold text-success-emphasis">1 点基础物魔攻</span>
                    <span class="fs-4 text-success-emphasis">≈</span>
                    <span class="fs-1 fw-bold text-success">{{ formatNumber(reportConversion.equivalentBaseInt) }}</span>
                    <span class="fs-5 fw-semibold text-success-emphasis">点基础力智</span>
                  </div>
                  <span
                    v-if="magicSealRecommendation"
                    class="badge fs-6"
                    :class="magicSealRecommendation.recommended === 'atk' ? 'bg-success' : 'bg-primary'"
                  >
                    🔮 魔法封印推荐：{{ magicSealRecommendation.recommended === 'atk' ? '物魔攻' : '力智' }} +{{ magicSealRecommendation.recommended === 'atk' ? MAGIC_SEAL_STATS.atk : MAGIC_SEAL_STATS.int }}
                  </span>
                </div>
                <p class="mb-0 mt-2 small text-success-emphasis">
                  按进图基础力智计算；受进图力智 {{ formatPercent(reportIntPercent) }} 加成放大后，折合进图力智
                  <strong>{{ formatNumber(reportConversion.equivalentPanelInt) }}</strong> 点。
                  <template v-if="magicSealRecommendation">
                    判定线 {{ MAGIC_SEAL_STATS.int }} ÷ {{ MAGIC_SEAL_STATS.atk }}，物魔攻
                    +{{ MAGIC_SEAL_STATS.atk }} 约等于 {{ formatNumber(magicSealRecommendation.attackEquivalentInt) }} 点力智，对比力智
                    +{{ MAGIC_SEAL_STATS.int }}；{{ magicSealRecommendation.recommended === 'atk' ? '物魔攻收益更高，推荐选择物魔攻。' : '力智收益更高，推荐选择力智。' }}
                  </template>
                </p>
                <p class="mb-0 mt-1 small text-success-emphasis">
                  备注：如果穿的龙鳞套，可以适当调整到千点力智档位，增加每层技攻数值或物魔攻。
                </p>
              </div>

              <div class="table-responsive">
                <table class="table table-sm align-middle mb-0">
                  <thead class="table-light">
                    <tr>
                      <th scope="col">换算明细（进图面板）</th>
                      <th scope="col" class="text-end">物魔攻提升</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>每 1 点基础物魔攻</td>
                      <td class="text-end fw-semibold text-success">+{{ formatNumber(reportConversion.panelAtkPerBaseAtk) }}</td>
                    </tr>
                    <tr>
                      <td>每 1 点基础力智</td>
                      <td class="text-end fw-semibold">+{{ formatNumber(reportConversion.panelAtkPerBaseInt) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div class="mt-3 pt-3 border-top small text-muted">
                <div class="d-flex flex-wrap gap-3">
                  <span>
                    进图力智校验：{{ formatNumber(reportConversion.baseInt) }} × (1 + {{ formatPercent(reportIntPercent) }}) =
                    <span class="text-dark fw-semibold">{{ formatNumber(panelResult.newPanelInt) }}</span>
                  </span>
                  <span>
                    进图物魔攻校验：{{ formatNumber(panelResult.newPanelInt) }} ÷ {{ STAT_PANEL_DIVISOR }} × {{ formatNumber(reportConversion.baseAtk) }} × (1 + {{ formatPercent(reportAtkPercent) }}) =
                    <span class="text-dark fw-semibold">{{ formatNumber(panelResult.newPanelAtk) }}</span>
                  </span>
                </div>
              </div>

              <hr class="my-4">

              <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                <h5 class="fw-bold mb-0">🐉 龙鳞套装适配性</h5>
                <span class="small text-muted">力智取进图力智，技攻取自上方技攻区与贴膜选择</span>
              </div>
              <div class="row g-4">
                <div class="col-12">
                  <div class="mb-3">
                    <label class="form-label" for="dragonLayers">套装等级 / 层数</label>
                    <select id="dragonLayers" v-model.number="dragonLayers" class="form-select">
                      <option v-for="tier in DRAGON_SCALE.tiers" :key="tier.grade" :value="tier.layers">
                        {{ tier.grade }}（{{ tier.layers }} 层）
                      </option>
                    </select>
                    <div class="form-text">
                      默认与快速选择的套装潜能同等级，可手动调整；每 {{ DRAGON_SCALE.strengthStep }} 点进图力智计一档，零头不计；{{ dragonTier.grade }}龙鳞套 buff 上限 {{ formatIntegerPercent(dragonCap) }}
                    </div>
                  </div>
                  <table class="table table-sm align-middle mb-2">
                    <tbody>
                      <tr>
                        <td>进图力智</td>
                        <td class="text-end fw-semibold">{{ formatNumber(dragonStrength) }}</td>
                      </tr>
                      <tr>
                        <td>站街技攻</td>
                        <td class="text-end">{{ formatPercent(valueOrZero(input.standingSkillAttack)) }}</td>
                      </tr>
                      <tr>
                        <td>技能被动技攻</td>
                        <td class="text-end">{{ formatPercent(valueOrZero(input.passiveSkillAttack)) }}</td>
                      </tr>
                      <tr>
                        <td>贴膜技攻</td>
                        <td class="text-end">{{ formatPercent(dragonFilmSkillAttack) }}</td>
                      </tr>
                    </tbody>
                  </table>
                  <p class="text-muted small mb-0">
                    站街技攻与技能被动技攻取自上方「技攻」区，贴膜技攻取自贴膜选择；想把龙鳞套技攻计入最终倍率，可把
                    {{ dragonResult ? formatIntegerPercent(dragonResult.setSkillAttack) : '—' }}
                    作为一条额外技攻填入上方技攻区。
                  </p>
                </div>
                <div class="col-12">
                  <template v-if="dragonResult && dragonTotals">
                    <div class="row g-3 mb-3">
                      <div class="col-sm-4">
                        <div class="h-100 rounded-3 border border-secondary-subtle bg-light p-3">
                          <div class="small text-muted">千点力智档位</div>
                          <div class="fs-4 fw-bold text-dark">{{ dragonResult.strengthTier }} 档</div>
                          <div v-if="dragonProgress" class="text-muted mt-1" style="font-size: 0.75rem;">
                            距离下一档（{{ dragonResult.strengthTier + 1 }} 档）还需 {{ formatNumber(dragonProgress.nextTierBaseInt) }} 点基础力智
                          </div>
                        </div>
                      </div>
                      <div class="col-sm-4">
                        <div class="h-100 rounded-3 border border-primary-subtle bg-primary-subtle p-3">
                          <div class="small text-primary-emphasis">每层技攻</div>
                          <div class="fs-4 fw-bold text-primary">{{ formatPercent(dragonResult.perLayer) }}</div>
                          <div class="small text-primary-emphasis mt-1">
                            {{ DRAGON_SCALE.basePerLayer }}% + floor({{ formatNumber(dragonStrength) }} / {{ DRAGON_SCALE.strengthStep }}) × {{ DRAGON_SCALE.perThousand }}% = {{ formatPercent(dragonResult.perLayer) }}
                          </div>
                        </div>
                      </div>
                      <div class="col-sm-4">
                        <div class="h-100 rounded-3 border border-success-subtle bg-success-subtle p-3">
                          <div class="small text-success-emphasis">龙鳞套技攻加成</div>
                          <div class="fs-4 fw-bold text-success">{{ formatIntegerPercent(dragonResult.setSkillAttack) }}</div>
                          <div class="small text-success-emphasis mt-1">
                            floor({{ dragonTier.layers }} × {{ formatPercent(dragonResult.perLayer) }}) = {{ formatIntegerPercent(dragonResult.setSkillAttack) }}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div class="row g-3">
                      <div class="col-md-6">
                        <div class="h-100 rounded-3 border border-primary-subtle bg-primary-subtle p-3">
                          <div class="small text-primary-emphasis">基础装备技攻</div>
                          <div class="fs-4 fw-bold text-primary">{{ formatPercent(dragonTotals.baseEquipmentSkillAttack) }}</div>
                          <div class="small text-primary-emphasis mt-1">
                            （1 + {{ formatPercent(valueOrZero(input.standingSkillAttack)) }}）÷（1 + {{ formatPercent(valueOrZero(input.passiveSkillAttack)) }}）− 1
                          </div>
                        </div>
                      </div>
                      <div class="col-md-6">
                        <div class="h-100 rounded-3 border border-primary-subtle bg-primary-subtle p-3">
                          <div class="small text-primary-emphasis">装备总技攻加成（含龙鳞套）</div>
                          <div class="fs-3 fw-bold text-primary">{{ formatPercent(dragonTotals.equipmentSkillAttack) }}</div>
                          <div class="small text-primary-emphasis mt-1">
                            （1 + {{ formatPercent(dragonTotals.baseEquipmentSkillAttack) }}）×（1 + {{ formatIntegerPercent(dragonResult.setSkillAttack) }}）×（1 + {{ formatPercent(dragonFilmSkillAttack) }}）− 1
                          </div>
                          <div
                            v-if="dragonCapExceeded && dragonActualSkillAttackGain !== null"
                            class="small text-danger-emphasis mt-2 pt-2 border-top border-danger-subtle"
                          >
                            <div class="fw-semibold">
                              ⚠️ 已超过{{ dragonTier.grade }}龙鳞套 buff 上限 {{ formatIntegerPercent(dragonCap) }}，超出部分不生效
                            </div>
                            <div class="mt-1">
                              装备总技攻实际按 <strong>{{ formatIntegerPercent(dragonCap) }}</strong> 计（不含龙鳞套时为 {{ formatPercent(dragonEquipmentWithoutSet) }}）
                            </div>
                            <div class="mt-1">
                              龙鳞套实际技攻提升：
                              <strong>{{ formatPercent(dragonActualSkillAttackGain) }}</strong>
                              （理论上限 {{ formatIntegerPercent(dragonResult.setSkillAttack) }}）
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <p v-if="dragonProgress" class="text-muted small mt-3 mb-0">
                      达到满技攻还需 <strong>{{ formatNumber(dragonProgress.capBaseInt) }}</strong> 点基础力智，或提升
                      <strong>{{ formatPercent(dragonProgress.capEquipmentSkillAttack) }}</strong> 装备技攻。
                    </p>
                  </template>
                  <div v-else class="text-center py-4 text-muted">
                    进图力智或技攻输入无效，请检查上方站街面板与技攻区
                  </div>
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
              已保存词条
              <span class="badge bg-secondary ms-1">{{ savedRecords.length }}/{{ MAX_SAVED_DAMAGE_RECORDS }}</span>
            </h4>
            <div class="d-flex align-items-center gap-2">
              <span class="small text-muted d-none d-sm-inline">最新记录在最前，最多保存 {{ MAX_SAVED_DAMAGE_RECORDS }} 条</span>
              <button
                type="button"
                class="btn btn-sm btn-outline-secondary"
                :aria-expanded="savedRecordsExpanded"
                aria-controls="savedDamageRecordsBody"
                @click="savedRecordsExpanded = !savedRecordsExpanded"
              >
                {{ savedRecordsExpanded ? '收起' : '展开' }}
              </button>
            </div>
          </div>
          <div v-show="savedRecordsExpanded" id="savedDamageRecordsBody" class="card-body">
            <div v-if="savedRecords.length === 0" class="text-center py-4">
              <div class="fs-4 mb-2">💾</div>
              <p class="text-muted mb-0">暂无保存记录，点击左侧「保存当前词条」即可添加</p>
            </div>
            <div v-else>
              <p class="small text-muted mb-3">
                「对比当前预期伤害」以当前页面输入的预期伤害为基准：正数表示该记录更高，负数表示更低。
                词条概要中与当前页输入不一致的数值会以黄色高亮标出。
              </p>
              <div class="table-responsive">
                <table class="table table-hover align-middle mb-0">
                  <thead class="table-light">
                    <tr>
                      <th scope="col" class="text-nowrap">保存时间</th>
                      <th scope="col" class="text-end text-nowrap">进图物魔攻</th>
                      <th scope="col" class="text-end text-nowrap">最终倍率</th>
                      <th scope="col" class="text-end text-nowrap">对比当前预期伤害</th>
                      <th scope="col">词条概要</th>
                      <th scope="col" class="text-center text-nowrap">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="record in savedRecordRows" :key="record.id">
                      <td class="text-nowrap small">{{ formatDateTime(record.savedAt) }}</td>
                      <td class="text-end">{{ record.attackValue === null ? '—' : formatNumber(record.attackValue) }}</td>
                      <td class="text-end fw-semibold text-success">×{{ formatMultiplier(record.result.finalMultiplier) }}</td>
                      <td class="text-end text-nowrap">
                        <span
                          v-if="record.comparisonRate === null"
                          class="text-muted"
                          :title="comparisonTitle(record)"
                        >—</span>
                        <span
                          v-else
                          class="fw-semibold"
                          :class="comparisonTone(record.comparisonRate)"
                          :title="comparisonTitle(record)"
                        >
                          {{ formatSignedPercent(record.comparisonRate * 100) }}
                        </span>
                      </td>
                      <td class="small text-muted">
                        <div>
                          黄字 <span :class="{ 'summary-diff': record.diff.yellowDamage }">{{ formatPercent(record.totals.yellowDamage) }}</span> ｜
                          白字 <span :class="{ 'summary-diff': record.diff.whiteDamage }">{{ formatPercent(record.totals.whiteDamage) }}</span> ｜
                          异常 <span :class="{ 'summary-diff': record.diff.abnormalDamage }">{{ formatPercent(record.totals.abnormalDamage) }}</span> ｜
                          暴击 <span :class="{ 'summary-diff': record.diff.critRate }">{{ formatPercent(record.totals.critRate) }}</span> / +<span :class="{ 'summary-diff': record.diff.critDamageBonus }">{{ formatPercent(record.totals.critDamageBonus) }}</span>
                        </div>
                        <div>
                          属强 <span :class="{ 'summary-diff': record.diff.elementalStrength }">{{ formatNumber(record.totals.elementalStrength) }}</span> / 属抗 <span :class="{ 'summary-diff': record.diff.elementalResistance }">{{ formatNumber(record.elementalResistance) }}</span> ｜
                          属性白字 <span :class="{ 'summary-diff': record.diff.elementalWhite }">{{ formatPercent(record.totals.elementalWhite) }}</span>
                        </div>
                        <div>
                          技攻 站街 <span :class="{ 'summary-diff': record.diff.standingSkillAttack }">{{ formatPercent(record.standingSkillAttack) }}</span> / 被动 <span :class="{ 'summary-diff': record.diff.passiveSkillAttack }">{{ formatPercent(record.passiveSkillAttack) }}</span> / buff <span :class="{ 'summary-diff': record.diff.buffSkillAttack }">{{ formatPercent(record.buffSkillAttack) }}</span><span :class="{ 'summary-diff': record.diff.buffSkillAttackActive }">{{ record.buffSkillAttackActive ? '（计入）' : '（未计入）' }}</span> / 额外 <span :class="{ 'summary-diff': record.diff.extraSkillAttackCount }">{{ record.extraSkillAttackCount }}</span> 条 ｜ 贴膜 <span :class="{ 'summary-diff': record.diff.filmCount }">{{ record.filmCount }}</span> 处（黄字/白字/异常/暴击/属强已含贴膜加成）<span v-if="record.customAdjustmentCount > 0" :class="{ 'summary-diff': record.diff.customAdjustmentCount }"> ｜ 微调 {{ record.customAdjustmentCount }} 项</span>
                        </div>
                      </td>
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
                  <li><strong>黄字乘区</strong> = 1 + 伤害 / 100</li>
                  <li><strong>白字乘区</strong> = 1 + (附加伤害 + 属性白字 × 属强乘区) / 100</li>
                  <li><strong>异常伤害乘区</strong> = 1 + 异常伤害 / 100</li>
                  <li><strong>暴击乘区</strong> = 1 + 暴击率 / 100 × ({{ BASE_CRIT_DAMAGE_BONUS_RATE }}% + 暴击伤害提升) / 100</li>
                  <li><strong>属强乘区</strong> = 1 + {{ ELEMENT_ATTACK_BASE_DAMAGE_RATE }}% + (属强 − 属抗) / {{ ELEMENT_STRENGTH_PER_100_PERCENT }}（默认按有属性攻击计算）</li>
                </ul>
              </div>
              <div class="col-md-6">
                <ul class="list-unstyled small d-flex flex-column gap-2">
                  <li><strong>额外技攻</strong> = Π(1 + 额外技攻_i / 100) − 1</li>
                  <li><strong>装备技攻</strong> = (1 + 站街技攻 / 100) ÷ (1 + 技能被动技攻 / 100) × (1 + 额外技攻) − 1</li>
                  <li><strong>技能技攻</strong> = 1 + 技能被动技攻 / 100 + 技能buff技攻 / 100（勾选计入时）</li>
                  <li><strong>技攻乘区</strong> = (1 + 装备技攻) × 技能技攻</li>
                  <li><strong>最终倍率</strong> = 黄字乘区 × 白字乘区 × 异常伤害乘区 × 暴击乘区 × 属强乘区 × 技攻乘区</li>
                  <li><strong>技能预期伤害</strong> = {{ panelResult ? '进图物魔攻' : '攻击力' }} × {{ DAMAGE_SKILL_ATTACK_RATE }}% × 最终倍率</li>
                  <li class="text-muted">以上百分比均按「%」填写，例如 20 表示 20%。贴膜固定属性已包含在站街面板中，只计入词条1/词条2的进图属性。</li>
                </ul>
              </div>
            </div>
            <div class="border-top mt-3 pt-3 small text-muted">
              <div><strong>进图力智</strong> = (基础力智 + 贴膜固定力智) × (1 + 力智% / 100 + 贴膜力智% / 100)</div>
              <div><strong>进图物魔攻</strong> = (进图力智 ÷ 250) × (基础物魔攻 + 贴膜固定物魔攻) × (1 + 物魔攻% / 100 + 贴膜物魔攻% / 100)</div>
              <div class="mt-1">贴膜暴击值按 {{ CRIT_VALUE_PER_CRIT_RATE }} 换算暴击率；CD类、特定技能强化和刷新暂不支持计算。</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #overlay>
      <div v-if="showOverwriteConfirm">
        <div
          class="modal fade show d-block"
          tabindex="-1"
          role="dialog"
          aria-modal="true"
          aria-labelledby="damageOverwriteTitle"
          @click.self="cancelOverwrite"
        >
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content">
              <div class="modal-header bg-warning-subtle">
                <h5 id="damageOverwriteTitle" class="modal-title fw-bold">保存数量已达上限</h5>
                <button type="button" class="btn-close" aria-label="关闭" @click="cancelOverwrite"></button>
              </div>
              <div class="modal-body">
                <p class="mb-2">
                  最多保存 <strong>{{ MAX_SAVED_DAMAGE_RECORDS }}</strong> 条词条记录，继续保存将自动删除最先保存的记录：
                </p>
                <div v-if="oldestSavedRecord" class="rounded-3 border bg-light p-3 small">
                  <div class="fw-semibold mb-1">{{ formatDateTime(oldestSavedRecord.savedAt) }}</div>
                  <div>进图物魔攻 {{ getRecordAttack(oldestSavedRecord) === null ? '未填写' : formatNumber(getRecordAttack(oldestSavedRecord)) }}</div>
                  <div>最终倍率 ×{{ formatMultiplier(getRecordResult(oldestSavedRecord).finalMultiplier) }}</div>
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

      <FilmQuickSelectModal
        v-model:open="showFilmQuickSelect"
        :int-percent="valueOrZero(input.intPercent)"
        :atk-percent="valueOrZero(input.atkPercent)"
        :film-selections="filmSelections"
        :quick-state="quickSelectState"
        :custom-adjustments="customAdjustments"
        @apply="applyFilmQuickSelect"
      />
    </template>
  </PageLayout>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import PageLayout from '../components/PageLayout.vue'
import FilmQuickSelectModal from '../components/FilmQuickSelectModal.vue'
import {
  BASE_CRIT_DAMAGE_BONUS_RATE,
  CUSTOM_ADJUSTMENT_FIELDS,
  DAMAGE_SKILL_ATTACK_RATE,
  ELEMENT_ATTACK_BASE_DAMAGE_RATE,
  ELEMENT_STRENGTH_PER_100_PERCENT,
  MAX_CRIT_RATE
} from '../constants/damageData'
import { CRIT_VALUE_PER_CRIT_RATE, FILM_SLOTS } from '../constants/filmData'
import { calculateDamageDifferenceRate, calculateDamageMultiplier } from '../utils/damageCalculator'
import { aggregateFilmStats, calculateFilmPanel, createCustomStats, createEmptyCustomAdjustments, createFilmSelections, mergeFilmStats, normalizeCustomAdjustments, normalizeFilmSelections } from '../utils/filmCalculator'
import { BUFF_SKILL_ATTACK_PRESETS, DRAGON_SCALE, MAGIC_SEAL_STATS, PASSIVE_SKILL_ATTACK_PRESETS, STAT_PANEL_DIVISOR } from '../constants/statData'
import {
  calculateDragonProgress,
  calculateDragonScaleSkillAttack,
  calculateSkillAttackTotals,
  calculateStatConversion,
  evaluateMagicSealChoice
} from '../utils/statCalculator'
import {
  MAX_SAVED_DAMAGE_RECORDS,
  addDamageRecord,
  loadDamageRecords,
  persistDamageRecords
} from '../utils/damageRecords'

let nextSkillAttackEntryId = 1

const createSkillAttackEntry = (value = 0) => ({
  id: nextSkillAttackEntryId++,
  value
})

const createEmptyInput = () => ({
  attack: null,
  panelInt: null,
  panelAtk: null,
  intPercent: 0,
  atkPercent: 0,
  yellowDamage: 0,
  whiteDamage: 0,
  abnormalDamage: 0,
  critRate: 0,
  critDamageBonus: 0,
  elementalStrength: 0,
  elementalResistance: 0,
  elementalWhite: 0,
  standingSkillAttack: 0,
  passiveSkillAttack: 0,
  buffSkillAttack: 0,
  buffSkillAttackActive: false,
  skillAttackEntries: [createSkillAttackEntry(0)]
})

const input = ref(createEmptyInput())
const filmSelections = ref(createFilmSelections(false))
const filmStats = computed(() => aggregateFilmStats(filmSelections.value))
// 快速选择里的自定义属性微调：补充/扣减暴击值、力智、物魔攻、属强与部分词条
const customAdjustments = ref(createEmptyCustomAdjustments())
const customStats = computed(() => createCustomStats(customAdjustments.value))
// 贴膜词条 + 自定义微调，统一参与面板与伤害计算
const combinedStats = computed(() => mergeFilmStats(filmStats.value, customStats.value))
const showFilmQuickSelect = ref(false)
// 快速选择里力智/物魔攻百分比的勾选状态：随保存记录一起保存，导入时恢复
const quickSelectState = ref(null)
const savedRecords = ref(loadDamageRecords())
const savedRecordsExpanded = ref(false)
const savedRecordsSection = ref(null)
const saveFeedback = ref('')
const showOverwriteConfirm = ref(false)
const pendingRecord = ref(null)

// v-model.number 在输入框清空时返回空字符串、输入非法内容时返回原字符串，
// 因此不能用 !== null 判断，必须显式校验是一个有限数字。
const isValidNumber = (value) => typeof value === 'number' && Number.isFinite(value)
const isBlank = (value) => value === null || value === undefined || value === ''

const valueOrZero = (value) => (isBlank(value) ? 0 : value)

const percentFields = [
  { key: 'yellowDamage', label: '伤害（黄字）' },
  { key: 'whiteDamage', label: '附加伤害（白字）' },
  { key: 'abnormalDamage', label: '异常伤害' },
  { key: 'critRate', label: '暴击率' },
  { key: 'critDamageBonus', label: '暴击伤害提升' },
  { key: 'elementalStrength', label: '属性强化' },
  { key: 'elementalResistance', label: '属性抗性' },
  { key: 'elementalWhite', label: '属性白字' },
  { key: 'standingSkillAttack', label: '站街技攻' },
  { key: 'passiveSkillAttack', label: '技能被动技攻' },
  { key: 'buffSkillAttack', label: '技能buff技攻' }
]

// 仅在用户确实填了非法内容时给出红字提示；留空按 0 处理
const validationMessage = computed(() => {
  const attack = input.value.attack
  if (!isBlank(attack) && (!isValidNumber(attack) || attack <= 0)) {
    return '攻击力需为大于 0 的数字'
  }
  for (const { key, label } of percentFields) {
    const value = input.value[key]
    if (isBlank(value)) continue
    if (!isValidNumber(value)) {
      return `${label}需为数字`
    }
    // 属抗允许为负数（减抗效果）；其余词条不能为负
    if (key !== 'elementalResistance' && value < 0) {
      return `${label}需为不小于 0 的数字`
    }
  }
  if (!isBlank(input.value.critRate) && isValidNumber(input.value.critRate) && input.value.critRate > MAX_CRIT_RATE) {
    return `暴击率不能超过 ${MAX_CRIT_RATE}%`
  }
  const standingSkillAttack = valueOrZero(input.value.standingSkillAttack)
  const passiveSkillAttack = valueOrZero(input.value.passiveSkillAttack)
  if (passiveSkillAttack > 0 && standingSkillAttack <= passiveSkillAttack) {
    return '站街技攻需大于技能被动技攻'
  }
  for (let index = 0; index < input.value.skillAttackEntries.length; index++) {
    const value = input.value.skillAttackEntries[index].value
    if (!isBlank(value) && (!isValidNumber(value) || value < 0)) {
      return `第 ${index + 1} 条技攻需为不小于 0 的数字`
    }
  }
  return ''
})

const buildMultiplierInputFromValues = (values, stats) => ({
  yellowDamage: valueOrZero(values.yellowDamage) + stats.damageBonus,
  whiteDamage: valueOrZero(values.whiteDamage) + stats.additionalDamage,
  abnormalDamage: valueOrZero(values.abnormalDamage) + stats.abnormalDamage,
  critRate: Math.min(MAX_CRIT_RATE, valueOrZero(values.critRate) + stats.critRateIncrease),
  critDamageBonus: valueOrZero(values.critDamageBonus) + stats.critDamageBonus,
  elementalStrength: valueOrZero(values.elementalStrength) + stats.elementalStrength,
  elementalResistance: valueOrZero(values.elementalResistance),
  elementalWhite: valueOrZero(values.elementalWhite) + stats.elementalWhite,
  standingSkillAttack: valueOrZero(values.standingSkillAttack),
  passiveSkillAttack: valueOrZero(values.passiveSkillAttack),
  buffSkillAttack: valueOrZero(values.buffSkillAttack),
  buffSkillAttackActive: values.buffSkillAttackActive === true,
  skillAttackEntries: [
    ...(values.skillAttackEntries || []).map(entry => valueOrZero(entry.value ?? entry)),
    ...(stats.skillAttack > 0 ? [stats.skillAttack] : [])
  ]
})

const multiplierInput = computed(() => buildMultiplierInputFromValues(input.value, combinedStats.value))

// 站街面板：4 项都有效时按贴膜词条计算进图面板
const panelInputComplete = computed(() => {
  return isValidNumber(input.value.panelInt) && input.value.panelInt > 0 &&
    isValidNumber(input.value.panelAtk) && input.value.panelAtk > 0 &&
    isValidNumber(input.value.intPercent) && input.value.intPercent >= 0 &&
    isValidNumber(input.value.atkPercent) && input.value.atkPercent >= 0
})

const panelValidationMessage = computed(() => {
  const fields = [
    { key: 'panelInt', label: '站街力智', positive: true },
    { key: 'panelAtk', label: '站街物魔攻', positive: true },
    { key: 'intPercent', label: '力智百分比', positive: false },
    { key: 'atkPercent', label: '物魔攻百分比', positive: false }
  ]
  for (const { key, label, positive } of fields) {
    const value = input.value[key]
    if (isBlank(value)) continue
    if (!isValidNumber(value)) return `${label}需为数字`
    if (positive && value <= 0) return `${label}需为大于 0 的数字`
    if (!positive && value < 0) return `${label}需为不小于 0 的数字`
  }
  return ''
})

const panelResult = computed(() => {
  if (!panelInputComplete.value || panelValidationMessage.value) return null
  return calculateFilmPanel({
    panelInt: input.value.panelInt,
    panelAtk: input.value.panelAtk,
    intPercent: input.value.intPercent,
    atkPercent: input.value.atkPercent,
    filmStats: combinedStats.value
  })
})

const result = computed(() => {
  if (validationMessage.value) return null
  return calculateDamageMultiplier(multiplierInput.value)
})

// 进图力智相对站街力智的变化率
const panelIntChangeRate = computed(() => {
  const panel = panelResult.value
  const standingInt = valueOrZero(input.value.panelInt)
  if (!panel || standingInt <= 0) return 0
  return (panel.newPanelInt - standingInt) / standingInt
})

// ---------- 分析报告：基于进图面板的等效力智 / 魔法封印 / 换算明细 ----------
const reportIntPercent = computed(() => valueOrZero(input.value.intPercent) + combinedStats.value.intPercent)
const reportAtkPercent = computed(() => valueOrZero(input.value.atkPercent) + combinedStats.value.atkPercent)

// 用进图力智、进图物魔攻与进图百分比倒推进图等效基础值
const reportConversion = computed(() => {
  const panel = panelResult.value
  if (!panel) return null
  return calculateStatConversion({
    panelInt: panel.newPanelInt,
    panelAtk: panel.newPanelAtk,
    intPercent: reportIntPercent.value,
    atkPercent: reportAtkPercent.value
  })
})

const magicSealRecommendation = computed(() => reportConversion.value
  ? evaluateMagicSealChoice(reportConversion.value.equivalentBaseInt)
  : null)

// ---------- 分析报告：龙鳞套装适配性（贴膜技攻取自贴膜选择，不含手填的额外技攻） ----------
const dragonLayers = ref(DRAGON_SCALE.tiers[0].layers)

// 龙鳞套等级默认跟随快速选择里的套装潜能等级（稀有/神器没有对应档位时退回史诗），
// 用户在龙鳞下拉框里手动改过的选择会保留，直到套装潜能等级再次变化
const setPotentialGrade = computed(() => quickSelectState.value?.setPotentialGrade ?? null)
watch(setPotentialGrade, (grade) => {
  const matchedTier = DRAGON_SCALE.tiers.find(tier => tier.grade === grade)
  dragonLayers.value = matchedTier ? matchedTier.layers : DRAGON_SCALE.tiers[0].layers
}, { flush: 'sync' })

const dragonTier = computed(() => DRAGON_SCALE.tiers.find(tier => tier.layers === dragonLayers.value) || DRAGON_SCALE.tiers[0])
const dragonCap = computed(() => dragonTier.value.buffCap)
// 龙鳞套按角色力智成长，这里取进图力智
const dragonStrength = computed(() => panelResult.value ? panelResult.value.newPanelInt : null)
// 只取贴膜选择里的技攻，不叠加手填的额外技攻
const dragonFilmSkillAttack = computed(() => filmStats.value.skillAttack)

const dragonResult = computed(() => {
  if (!isValidNumber(dragonStrength.value) || dragonStrength.value <= 0) return null
  return calculateDragonScaleSkillAttack({
    strength: dragonStrength.value,
    layers: dragonTier.value.layers
  })
})

const dragonTotals = computed(() => {
  if (!dragonResult.value || !result.value) return null
  return calculateSkillAttackTotals({
    standingSkillAttack: valueOrZero(input.value.standingSkillAttack),
    passiveSkillAttack: valueOrZero(input.value.passiveSkillAttack),
    dragonScaleSkillAttack: dragonResult.value.setSkillAttack,
    filmSkillAttack: dragonFilmSkillAttack.value
  })
})

const dragonCapExceeded = computed(() => Boolean(dragonTotals.value) &&
  dragonTotals.value.equipmentSkillAttack > dragonCap.value)

// 不含龙鳞套时的装备技攻 = (1 + 基础装备技攻) × (1 + 贴膜技攻) - 1
const dragonEquipmentWithoutSet = computed(() => {
  if (!dragonTotals.value) return null
  return ((1 + dragonTotals.value.baseEquipmentSkillAttack / 100) *
    (1 + dragonFilmSkillAttack.value / 100) - 1) * 100
})

// 超过 buff 上限后按上限截断，龙鳞套实际还能提供多少技攻
const dragonActualSkillAttackGain = computed(() => {
  if (!dragonTotals.value || !dragonCapExceeded.value) return null
  const withoutSetFactor = 1 + dragonEquipmentWithoutSet.value / 100
  const cappedFactor = 1 + dragonCap.value / 100
  if (withoutSetFactor <= 0) return null
  return Math.max(0, (cappedFactor / withoutSetFactor - 1) * 100)
})

const dragonProgress = computed(() => {
  if (!dragonTotals.value || dragonCapExceeded.value) return null
  if (dragonTotals.value.equipmentSkillAttack >= dragonCap.value) return null
  return calculateDragonProgress({
    strength: dragonStrength.value,
    layers: dragonTier.value.layers,
    intPercent: reportIntPercent.value,
    setSkillAttack: dragonResult.value.setSkillAttack,
    baseEquipmentSkillAttack: dragonTotals.value.baseEquipmentSkillAttack,
    filmSkillAttack: dragonFilmSkillAttack.value,
    buffCap: dragonCap.value
  })
})

const hasValidAttack = computed(() => isValidNumber(input.value.attack) && input.value.attack > 0)

const effectiveAttack = computed(() => {
  if (panelResult.value) return panelResult.value.newPanelAtk
  return hasValidAttack.value ? input.value.attack : null
})

const skillDamage = computed(() => {
  if (effectiveAttack.value === null) return null
  return (effectiveAttack.value * DAMAGE_SKILL_ATTACK_RATE) / 100
})

const expectedDamage = computed(() => {
  if (!result.value || skillDamage.value === null) return null
  return skillDamage.value * result.value.finalMultiplier
})

const totalYellowDamage = computed(() => valueOrZero(input.value.yellowDamage) + combinedStats.value.damageBonus)
const totalWhiteDamage = computed(() => valueOrZero(input.value.whiteDamage) + combinedStats.value.additionalDamage)
const totalAbnormalDamage = computed(() => valueOrZero(input.value.abnormalDamage) + combinedStats.value.abnormalDamage)
const totalCritRate = computed(() => Math.min(MAX_CRIT_RATE, valueOrZero(input.value.critRate) + combinedStats.value.critRateIncrease))
const totalCritDamageBonus = computed(() => valueOrZero(input.value.critDamageBonus) + combinedStats.value.critDamageBonus)
const totalElementalStrength = computed(() => valueOrZero(input.value.elementalStrength) + combinedStats.value.elementalStrength)
const totalElementalWhite = computed(() => valueOrZero(input.value.elementalWhite) + combinedStats.value.elementalWhite)

// 当前页输入对应的词条概要口径（与保存记录 summary 一致，便于逐项对比）
const currentSummary = computed(() => ({
  yellowDamage: totalYellowDamage.value,
  whiteDamage: totalWhiteDamage.value,
  abnormalDamage: totalAbnormalDamage.value,
  critRate: totalCritRate.value,
  critDamageBonus: totalCritDamageBonus.value,
  elementalStrength: totalElementalStrength.value,
  elementalResistance: valueOrZero(input.value.elementalResistance),
  elementalWhite: totalElementalWhite.value,
  standingSkillAttack: valueOrZero(input.value.standingSkillAttack),
  passiveSkillAttack: valueOrZero(input.value.passiveSkillAttack),
  buffSkillAttack: valueOrZero(input.value.buffSkillAttack),
  buffSkillAttackActive: input.value.buffSkillAttackActive === true,
  extraSkillAttackCount: input.value.skillAttackEntries.filter(entry => valueOrZero(entry.value) > 0).length,
  filmCount: filmStats.value.selectedSlotCount,
  customAdjustmentCount: CUSTOM_ADJUSTMENT_FIELDS.filter(field => {
    const value = customAdjustments.value[field.key]
    return Number.isFinite(value) && value !== 0
  }).length
}))

// 按展示文本比较，避免浮点误差导致误判高亮
const samePercentText = (a, b) => formatPercent(valueOrZero(a)) === formatPercent(valueOrZero(b))
const sameNumberText = (a, b) => formatNumber(valueOrZero(a)) === formatNumber(valueOrZero(b))

const filmSummaryText = computed(() => {
  const stats = filmStats.value
  if (stats.selectedSlotCount === 0) return '未选择贴膜'
  const parts = []
  if (stats.flatInt > 0 || stats.intPercent > 0) {
    parts.push(`力智${stats.flatInt > 0 ? ` +${formatNumber(stats.flatInt)}` : ''}${stats.intPercent > 0 ? `${stats.flatInt > 0 ? ' / ' : ''}+${formatPercent(stats.intPercent)}` : ''}`)
  }
  if (stats.flatAtk > 0 || stats.atkPercent > 0) {
    parts.push(`物魔攻${stats.flatAtk > 0 ? ` +${formatNumber(stats.flatAtk)}` : ''}${stats.atkPercent > 0 ? `${stats.flatAtk > 0 ? ' / ' : ''}+${formatPercent(stats.atkPercent)}` : ''}`)
  }
  if (stats.elementalStrength > 0) parts.push(`属强 +${formatNumber(stats.elementalStrength)}`)
  if (stats.damageBonus > 0) parts.push(`黄字 +${formatPercent(stats.damageBonus)}`)
  if (stats.additionalDamage > 0) parts.push(`白字 +${formatPercent(stats.additionalDamage)}`)
  if (stats.abnormalDamage > 0) parts.push(`异常 +${formatPercent(stats.abnormalDamage)}`)
  if (stats.critValue > 0) parts.push(`暴击值 +${formatNumber(stats.critValue)}（≈+${formatPercent(stats.critRateIncrease)}）`)
  if (stats.critDamageBonus > 0) parts.push(`暴伤 +${formatPercent(stats.critDamageBonus)}`)
  if (stats.skillAttack > 0) parts.push(`技攻 +${formatPercent(stats.skillAttack)}`)
  if (stats.elementalWhite > 0) parts.push(`属性白字 +${formatPercent(stats.elementalWhite)}`)
  return parts.join(' ｜ ')
})

// 自定义微调摘要（只列非 0 项）
const hasCustomAdjustment = computed(() => CUSTOM_ADJUSTMENT_FIELDS.some(field => {
  const value = customAdjustments.value[field.key]
  return Number.isFinite(value) && value !== 0
}))

const customSummaryText = computed(() => {
  const parts = CUSTOM_ADJUSTMENT_FIELDS
    .filter(field => {
      const value = customAdjustments.value[field.key]
      return Number.isFinite(value) && value !== 0
    })
    .map(field => {
      const value = customAdjustments.value[field.key]
      const formatted = field.unit
        ? `${value > 0 ? '+' : ''}${formatPercent(value)}`
        : `${value > 0 ? '+' : ''}${formatNumber(value)}`
      return `${field.label} ${formatted}`
    })
  return parts.join(' ｜ ')
})

const whiteDetail = computed(() => {
  if (!result.value) return ''
  const parts = []
  if (totalWhiteDamage.value !== 0) {
    parts.push(`白字 ${formatPercent(totalWhiteDamage.value)}`)
  }
  if (totalElementalWhite.value > 0) {
    parts.push(
      `属性白字 ${formatPercent(totalElementalWhite.value)} × ${formatFactor(result.value.elementMultiplier)} = ${formatPercent(result.value.elementalWhiteDamage)}`
    )
  }
  return parts.length > 0 ? parts.join(' + ') : '未填写'
})

const skillAttackDetail = computed(() => {
  if (!result.value) return ''
  const parts = []
  const standing = valueOrZero(input.value.standingSkillAttack)
  const passive = valueOrZero(input.value.passiveSkillAttack)
  if (standing > 0 || passive > 0) {
    parts.push(`站街 ${formatPercent(standing)} / 被动 ${formatPercent(passive)}`)
  }
  const buff = valueOrZero(input.value.buffSkillAttack)
  if (buff > 0) {
    parts.push(`buff ${formatPercent(buff)}${input.value.buffSkillAttackActive ? '（计入）' : '（未计入）'}`)
  }
  const extraCount = input.value.skillAttackEntries.filter(entry => valueOrZero(entry.value) > 0).length
  if (extraCount > 0) {
    parts.push(`额外 ${extraCount} 条`)
  }
  if (filmStats.value.skillAttack > 0) {
    parts.push(`贴膜技攻 ${formatPercent(filmStats.value.skillAttack)}`)
  }
  return parts.length > 0 ? parts.join(' ｜ ') : '未填写'
})

const hasAnyInput = computed(() => {
  if (!isBlank(input.value.attack)) return true
  if ([input.value.panelInt, input.value.panelAtk].some(value => !isBlank(value))) return true
  if (percentFields.some(({ key }) => !isBlank(input.value[key]) && input.value[key] !== 0)) return true
  if (filmStats.value.selectedSlotCount > 0) return true
  if (hasCustomAdjustment.value) return true
  return input.value.skillAttackEntries.some(entry => !isBlank(entry.value) && entry.value !== 0)
})

const canSave = computed(() => Boolean(result.value) && hasAnyInput.value)

const oldestSavedRecord = computed(() => savedRecords.value[savedRecords.value.length - 1] || null)

const getRecordFilmStats = (record) => aggregateFilmStats(record.filmSelections || {})
const getRecordStats = (record) => mergeFilmStats(
  getRecordFilmStats(record),
  createCustomStats(record.customAdjustments)
)

const getRecordPanel = (record) => {
  if (!isValidNumber(record.panelInt) || record.panelInt <= 0 ||
    !isValidNumber(record.panelAtk) || record.panelAtk <= 0 ||
    !isValidNumber(record.intPercent) || record.intPercent < 0 ||
    !isValidNumber(record.atkPercent) || record.atkPercent < 0) {
    return null
  }
  return calculateFilmPanel({
    panelInt: record.panelInt,
    panelAtk: record.panelAtk,
    intPercent: record.intPercent,
    atkPercent: record.atkPercent,
    filmStats: getRecordStats(record)
  })
}

const getRecordResult = (record) => {
  return calculateDamageMultiplier(buildMultiplierInputFromValues(record, getRecordStats(record)))
}

const getRecordAttack = (record) => {
  const panel = getRecordPanel(record)
  if (panel) return panel.newPanelAtk
  return isValidNumber(record.attack) && record.attack > 0 ? record.attack : null
}

const getRecordExpectedDamage = (record, result) => {
  const attack = getRecordAttack(record)
  if (attack === null) return null
  return (attack * DAMAGE_SKILL_ATTACK_RATE) / 100 * result.finalMultiplier
}

const savedRecordRows = computed(() => savedRecords.value.map(record => {
  const filmStats = getRecordFilmStats(record)
  const stats = getRecordStats(record)
  const result = getRecordResult(record)
  const recordExpectedDamage = getRecordExpectedDamage(record, result)
  // 词条概要展示实际参与计算的数值（已叠加贴膜词条与自定义微调）
  const totals = buildMultiplierInputFromValues(record, stats)
  const current = currentSummary.value
  const extraSkillAttackCount = record.skillAttackEntries.filter(value => value > 0).length
  const filmCount = filmStats.selectedSlotCount
  const customAdjustmentCount = CUSTOM_ADJUSTMENT_FIELDS.filter(field => {
    const value = record.customAdjustments?.[field.key]
    return Number.isFinite(value) && value !== 0
  }).length
  return {
    ...record,
    result,
    totals,
    attackValue: getRecordAttack(record),
    expectedDamage: recordExpectedDamage,
    comparisonRate: calculateDamageDifferenceRate(recordExpectedDamage, expectedDamage.value),
    extraSkillAttackCount,
    filmCount,
    customAdjustmentCount,
    // 与当前页输入逐项对比，供模板高亮不一致的数值
    diff: {
      yellowDamage: !samePercentText(totals.yellowDamage, current.yellowDamage),
      whiteDamage: !samePercentText(totals.whiteDamage, current.whiteDamage),
      abnormalDamage: !samePercentText(totals.abnormalDamage, current.abnormalDamage),
      critRate: !samePercentText(totals.critRate, current.critRate),
      critDamageBonus: !samePercentText(totals.critDamageBonus, current.critDamageBonus),
      elementalStrength: !sameNumberText(totals.elementalStrength, current.elementalStrength),
      elementalResistance: !sameNumberText(totals.elementalResistance, current.elementalResistance),
      elementalWhite: !samePercentText(totals.elementalWhite, current.elementalWhite),
      standingSkillAttack: !samePercentText(record.standingSkillAttack, current.standingSkillAttack),
      passiveSkillAttack: !samePercentText(record.passiveSkillAttack, current.passiveSkillAttack),
      buffSkillAttack: !samePercentText(record.buffSkillAttack, current.buffSkillAttack),
      buffSkillAttackActive: (record.buffSkillAttackActive === true) !== current.buffSkillAttackActive,
      extraSkillAttackCount: extraSkillAttackCount !== current.extraSkillAttackCount,
      filmCount: filmCount !== current.filmCount,
      customAdjustmentCount: customAdjustmentCount !== current.customAdjustmentCount
    }
  }
}))

const numberFormatter = new Intl.NumberFormat('zh-CN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})
const factorFormatter = new Intl.NumberFormat('zh-CN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 3
})
const integerPercentFormatter = new Intl.NumberFormat('zh-CN', {
  maximumFractionDigits: 0
})

const formatNumber = (value) => numberFormatter.format(value)
const formatPercent = (value) => `${numberFormatter.format(value)}%`
const formatIntegerPercent = (value) => `${integerPercentFormatter.format(value)}%`
const formatSignedPercent = (value) => `${value > 0 ? '+' : ''}${formatPercent(value)}`
const formatFactor = (value) => factorFormatter.format(value)
const formatMultiplier = (value) => factorFormatter.format(value)

const comparisonTone = (rate) => rate > 0 ? 'text-success' : rate < 0 ? 'text-danger' : 'text-muted'

const comparisonTitle = (record) => {
  if (record.expectedDamage === null) return '该记录未填写攻击力，无法计算预期伤害'
  if (expectedDamage.value === null) return '当前未填写攻击力，无法比较'
  return `该记录预期伤害 ${formatNumber(record.expectedDamage)}，当前预期伤害 ${formatNumber(expectedDamage.value)}`
}

const dateTimeFormatter = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false
})

const formatDateTime = (timestamp) => {
  const date = new Date(timestamp)
  return Number.isNaN(date.getTime()) ? '时间无效' : dateTimeFormatter.format(date)
}

const addSkillAttackEntry = () => {
  input.value.skillAttackEntries.push(createSkillAttackEntry(0))
}

const selectBuffSkillAttackPreset = (value) => {
  input.value.buffSkillAttack = value
  // 选择 buff 档位即视为进图主动释放，避免填了数值却忘记勾选
  input.value.buffSkillAttackActive = true
}

const removeSkillAttackEntry = (index) => {
  if (input.value.skillAttackEntries.length === 1) return
  input.value.skillAttackEntries.splice(index, 1)
}

const createRecord = () => ({
  id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
  savedAt: Date.now(),
  attack: isBlank(input.value.attack) ? null : input.value.attack,
  panelInt: isBlank(input.value.panelInt) ? null : input.value.panelInt,
  panelAtk: isBlank(input.value.panelAtk) ? null : input.value.panelAtk,
  intPercent: valueOrZero(input.value.intPercent),
  atkPercent: valueOrZero(input.value.atkPercent),
  yellowDamage: valueOrZero(input.value.yellowDamage),
  whiteDamage: valueOrZero(input.value.whiteDamage),
  abnormalDamage: valueOrZero(input.value.abnormalDamage),
  critRate: valueOrZero(input.value.critRate),
  critDamageBonus: valueOrZero(input.value.critDamageBonus),
  elementalStrength: valueOrZero(input.value.elementalStrength),
  elementalResistance: valueOrZero(input.value.elementalResistance),
  elementalWhite: valueOrZero(input.value.elementalWhite),
  standingSkillAttack: valueOrZero(input.value.standingSkillAttack),
  passiveSkillAttack: valueOrZero(input.value.passiveSkillAttack),
  buffSkillAttack: valueOrZero(input.value.buffSkillAttack),
  buffSkillAttackActive: input.value.buffSkillAttackActive,
  skillAttackEntries: input.value.skillAttackEntries.map(entry => valueOrZero(entry.value)),
  filmSelections: JSON.parse(JSON.stringify(filmSelections.value)),
  quickSelectState: quickSelectState.value ? JSON.parse(JSON.stringify(quickSelectState.value)) : null,
  customAdjustments: { ...customAdjustments.value }
})

const commitRecord = (record) => {
  const replacingOldest = savedRecords.value.length >= MAX_SAVED_DAMAGE_RECORDS
  savedRecords.value = addDamageRecord(savedRecords.value, record)
  persistDamageRecords(savedRecords.value)
  saveFeedback.value = replacingOldest
    ? `已保存，并删除 1 条最早记录（${savedRecords.value.length}/${MAX_SAVED_DAMAGE_RECORDS}）`
    : `已保存（${savedRecords.value.length}/${MAX_SAVED_DAMAGE_RECORDS}）`
}

const applyFilmQuickSelect = (payload) => {
  if (!payload) return
  input.value.intPercent = payload.intPercent
  input.value.atkPercent = payload.atkPercent
  filmSelections.value = normalizeFilmSelections(payload.filmSelections)
  quickSelectState.value = payload.quickState || null
  customAdjustments.value = normalizeCustomAdjustments(payload.customAdjustments)
}

const requestSave = () => {
  if (!canSave.value) return
  const record = createRecord()
  if (savedRecords.value.length >= MAX_SAVED_DAMAGE_RECORDS) {
    pendingRecord.value = record
    showOverwriteConfirm.value = true
    return
  }
  commitRecord(record)
}

const handleSaveShortcut = (event) => {
  if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 's') return
  event.preventDefault()
  if (event.repeat) return
  if (showOverwriteConfirm.value || !canSave.value) return
  requestSave()
}

onMounted(() => window.addEventListener('keydown', handleSaveShortcut))
onBeforeUnmount(() => window.removeEventListener('keydown', handleSaveShortcut))

const applyRecord = (record) => {
  input.value = {
    attack: record.attack,
    panelInt: Number.isFinite(record.panelInt) ? record.panelInt : null,
    panelAtk: Number.isFinite(record.panelAtk) ? record.panelAtk : null,
    intPercent: Number.isFinite(record.intPercent) ? record.intPercent : 0,
    atkPercent: Number.isFinite(record.atkPercent) ? record.atkPercent : 0,
    yellowDamage: record.yellowDamage,
    whiteDamage: record.whiteDamage,
    abnormalDamage: Number.isFinite(record.abnormalDamage) ? record.abnormalDamage : 0,
    critRate: record.critRate,
    critDamageBonus: record.critDamageBonus,
    elementalStrength: record.elementalStrength,
    elementalResistance: record.elementalResistance,
    elementalWhite: record.elementalWhite,
    standingSkillAttack: Number.isFinite(record.standingSkillAttack) ? record.standingSkillAttack : 0,
    passiveSkillAttack: Number.isFinite(record.passiveSkillAttack) ? record.passiveSkillAttack : 0,
    buffSkillAttack: Number.isFinite(record.buffSkillAttack) ? record.buffSkillAttack : 0,
    buffSkillAttackActive: record.buffSkillAttackActive === true,
    skillAttackEntries: record.skillAttackEntries.length > 0
      ? record.skillAttackEntries.map(value => createSkillAttackEntry(value))
      : [createSkillAttackEntry(0)]
  }
  filmSelections.value = normalizeFilmSelections(record.filmSelections)
  quickSelectState.value = record.quickSelectState && typeof record.quickSelectState === 'object'
    ? record.quickSelectState
    : null
  customAdjustments.value = normalizeCustomAdjustments(record.customAdjustments)
}

const importRecord = (record) => {
  applyRecord(record)
  saveFeedback.value = `已导入 ${formatDateTime(record.savedAt)} 的词条记录`
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const removeRecord = (id) => {
  const nextRecords = savedRecords.value.filter(record => record.id !== id)
  if (nextRecords.length === savedRecords.value.length) return
  savedRecords.value = nextRecords
  persistDamageRecords(savedRecords.value)
  saveFeedback.value = '已删除 1 条保存记录'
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

const jumpToSavedRecords = async () => {
  savedRecordsExpanded.value = true
  await nextTick()
  savedRecordsSection.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const resetInput = () => {
  input.value = createEmptyInput()
  filmSelections.value = createFilmSelections(false)
  quickSelectState.value = null
  customAdjustments.value = createEmptyCustomAdjustments()
  saveFeedback.value = ''
}
</script>

<style scoped>
/* 保存记录词条概要中与当前页输入不一致的数值 */
.summary-diff {
  background-color: var(--bs-warning-bg-subtle);
  color: var(--bs-warning-text-emphasis);
  font-weight: 600;
  border-radius: 0.25rem;
  padding: 0 0.2rem;
}
</style>
