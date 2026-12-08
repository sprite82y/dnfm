<template>
  <PageLayout
    title="伤害倍率计算器"
    icon="💥"
    subtitle="汇总黄字、白字、暴击、属强与技攻，计算技能最终倍率与预期伤害"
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
            <div class="mb-4">
              <label class="form-label" for="attack">攻击力（站街物魔攻）</label>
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
                <button type="button" class="btn btn-outline-primary" @click="openAttackImport">
                  从面板导入
                </button>
              </div>
              <div class="form-text">技能按 {{ DAMAGE_SKILL_ATTACK_RATE }}% × 物魔攻倍率计算；可从「面板与技攻计算器」的保存记录导入站街物魔攻。</div>
              <div v-if="attackImportFeedback" class="small text-success mt-1">{{ attackImportFeedback }}</div>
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
                <label class="form-label" for="elementalWhite">属性白字</label>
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
              有效属强 = 属强 - 属抗；属强乘区 = 1 + {{ ELEMENT_ATTACK_BASE_DAMAGE_RATE }}% + 有效属强 / {{ ELEMENT_STRENGTH_PER_100_PERCENT }}（默认按有属性攻击计算）。属性白字按团武属强算法：实际值 = 属性白字 × 属强乘区，计入白字总和。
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
            <p class="form-text mb-2">多条额外技攻按 (1 + 技攻a) × (1 + 技攻b) × … 乘算，参考「面板与技攻计算器」的技攻算法。</p>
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
                        ? '填写攻击力后自动计算'
                        : `攻击力 ${formatNumber(input.attack)} × ${DAMAGE_SKILL_ATTACK_RATE}% × ${formatMultiplier(result.finalMultiplier)}` }}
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
                      <td class="small text-muted">伤害 +{{ formatPercent(valueOrZero(input.yellowDamage)) }}</td>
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
                      <td class="small text-muted">异常伤害 +{{ formatPercent(valueOrZero(input.abnormalDamage)) }}</td>
                      <td class="text-end fw-semibold">×{{ formatFactor(result.abnormalMultiplier) }}</td>
                      <td class="text-end text-success">+{{ formatPercent((result.abnormalMultiplier - 1) * 100) }}</td>
                    </tr>
                    <tr>
                      <td><span class="badge bg-primary-subtle text-primary-emphasis">暴击</span></td>
                      <td class="small text-muted">
                        暴击率 {{ formatPercent(valueOrZero(input.critRate)) }} ｜ 暴伤 +{{ formatPercent(result.totalCritDamage) }}
                      </td>
                      <td class="text-end fw-semibold">×{{ formatFactor(result.critMultiplier) }}</td>
                      <td class="text-end text-success">+{{ formatPercent((result.critMultiplier - 1) * 100) }}</td>
                    </tr>
                    <tr>
                      <td><span class="badge bg-info-subtle text-info-emphasis">属强</span></td>
                      <td class="small text-muted">
                        属强 {{ formatNumber(valueOrZero(input.elementalStrength)) }} − 属抗 {{ formatNumber(valueOrZero(input.elementalResistance)) }} = 有效 {{ formatNumber(result.effectiveElementalStrength) }}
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
                  <span>计算方式：攻击力 × {{ DAMAGE_SKILL_ATTACK_RATE }}% × 最终倍率</span>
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
              </p>
              <div class="table-responsive">
                <table class="table table-hover align-middle mb-0">
                  <thead class="table-light">
                    <tr>
                      <th scope="col" class="text-nowrap">保存时间</th>
                      <th scope="col" class="text-end text-nowrap">攻击力</th>
                      <th scope="col" class="text-end text-nowrap">最终倍率</th>
                      <th scope="col" class="text-end text-nowrap">对比当前预期伤害</th>
                      <th scope="col">词条概要</th>
                      <th scope="col" class="text-center text-nowrap">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="record in savedRecordRows" :key="record.id">
                      <td class="text-nowrap small">{{ formatDateTime(record.savedAt) }}</td>
                      <td class="text-end">{{ record.attack === null ? '—' : formatNumber(record.attack) }}</td>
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
                          黄字 {{ formatPercent(record.yellowDamage) }} ｜ 白字 {{ formatPercent(record.whiteDamage) }} ｜ 异常 {{ formatPercent(record.abnormalDamage) }} ｜ 暴击 {{ formatPercent(record.critRate) }} / +{{ formatPercent(record.critDamageBonus) }}
                        </div>
                        <div>
                          属强 {{ formatNumber(record.elementalStrength) }} / 属抗 {{ formatNumber(record.elementalResistance) }} ｜ 属性白字 {{ formatPercent(record.elementalWhite) }}
                        </div>
                        <div>
                          技攻 站街 {{ formatPercent(record.standingSkillAttack) }} / 被动 {{ formatPercent(record.passiveSkillAttack) }} / buff {{ formatPercent(record.buffSkillAttack) }}{{ record.buffSkillAttackActive ? '（计入）' : '（未计入）' }} / 额外 {{ record.extraSkillAttackCount }} 条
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
                  <li><strong>技能预期伤害</strong> = 攻击力 × {{ DAMAGE_SKILL_ATTACK_RATE }}% × 最终倍率</li>
                  <li class="text-muted">以上百分比均按「%」填写，例如 20 表示 20%。</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #overlay>
      <div v-if="showAttackImport">
        <div
          class="modal fade show d-block"
          tabindex="-1"
          role="dialog"
          aria-modal="true"
          aria-labelledby="attackImportTitle"
          @click.self="closeAttackImport"
        >
          <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <div class="modal-content">
              <div class="modal-header bg-primary-subtle">
                <h5 id="attackImportTitle" class="modal-title fw-bold">从面板与技攻计算器导入攻击力</h5>
                <button type="button" class="btn-close" aria-label="关闭" @click="closeAttackImport"></button>
              </div>
              <div class="modal-body">
                <div v-if="statRecords.length === 0" class="text-center py-4">
                  <div class="fs-3 mb-2">🧮</div>
                  <p class="text-muted mb-2">暂无可导入的保存记录</p>
                  <router-link to="/stat-converter" class="btn btn-sm btn-outline-primary">
                    前往面板与技攻计算器
                  </router-link>
                </div>
                <div v-else class="table-responsive">
                  <p class="small text-muted mb-3">导入记录中的「站街物魔攻」作为攻击力。</p>
                  <table class="table table-hover align-middle mb-0">
                    <thead class="table-light">
                      <tr>
                        <th scope="col" class="text-nowrap">保存时间</th>
                        <th scope="col" class="text-end text-nowrap">站街力智</th>
                        <th scope="col" class="text-end text-nowrap">站街物魔攻</th>
                        <th scope="col" class="text-end text-nowrap">力智加成</th>
                        <th scope="col" class="text-end text-nowrap">物魔攻加成</th>
                        <th scope="col" class="text-center text-nowrap">操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="record in statRecords" :key="record.id">
                        <td class="text-nowrap small">{{ formatDateTime(record.savedAt) }}</td>
                        <td class="text-end">{{ formatNumber(record.panelInt) }}</td>
                        <td class="text-end fw-semibold text-primary">{{ formatNumber(record.panelAtk) }}</td>
                        <td class="text-end">{{ formatPercent(record.intPercent) }}</td>
                        <td class="text-end">{{ formatPercent(record.atkPercent) }}</td>
                        <td class="text-center">
                          <button type="button" class="btn btn-sm btn-primary" @click="importAttack(record)">
                            导入
                          </button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary" @click="closeAttackImport">关闭</button>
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
                  <div>攻击力 {{ oldestSavedRecord.attack === null ? '未填写' : formatNumber(oldestSavedRecord.attack) }}</div>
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
    </template>
  </PageLayout>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import PageLayout from '../components/PageLayout.vue'
import {
  BASE_CRIT_DAMAGE_BONUS_RATE,
  DAMAGE_SKILL_ATTACK_RATE,
  ELEMENT_ATTACK_BASE_DAMAGE_RATE,
  ELEMENT_STRENGTH_PER_100_PERCENT,
  MAX_CRIT_RATE
} from '../constants/damageData'
import { calculateDamageDifferenceRate, calculateDamageMultiplier } from '../utils/damageCalculator'
import { BUFF_SKILL_ATTACK_PRESETS, PASSIVE_SKILL_ATTACK_PRESETS } from '../constants/statData'
import {
  MAX_SAVED_DAMAGE_RECORDS,
  addDamageRecord,
  loadDamageRecords,
  persistDamageRecords
} from '../utils/damageRecords'
import { loadStatRecords } from '../utils/statRecords'

let nextSkillAttackEntryId = 1

const createSkillAttackEntry = (value = 0) => ({
  id: nextSkillAttackEntryId++,
  value
})

const createEmptyInput = () => ({
  attack: null,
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
const savedRecords = ref(loadDamageRecords())
const savedRecordsExpanded = ref(false)
const savedRecordsSection = ref(null)
const saveFeedback = ref('')
const attackImportFeedback = ref('')
const showAttackImport = ref(false)
const statRecords = ref([])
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

const multiplierInput = computed(() => ({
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
  skillAttackEntries: input.value.skillAttackEntries.map(entry => valueOrZero(entry.value))
}))

const result = computed(() => {
  if (validationMessage.value) return null
  return calculateDamageMultiplier(multiplierInput.value)
})

const hasValidAttack = computed(() => isValidNumber(input.value.attack) && input.value.attack > 0)

const skillDamage = computed(() => {
  if (!hasValidAttack.value) return null
  return (input.value.attack * DAMAGE_SKILL_ATTACK_RATE) / 100
})

const expectedDamage = computed(() => {
  if (!result.value || skillDamage.value === null) return null
  return skillDamage.value * result.value.finalMultiplier
})

const whiteDetail = computed(() => {
  if (!result.value) return ''
  const parts = []
  if (valueOrZero(input.value.whiteDamage) > 0) {
    parts.push(`白字 ${formatPercent(valueOrZero(input.value.whiteDamage))}`)
  }
  if (valueOrZero(input.value.elementalWhite) > 0) {
    parts.push(
      `属性白字 ${formatPercent(valueOrZero(input.value.elementalWhite))} × ${formatFactor(result.value.elementMultiplier)} = ${formatPercent(result.value.elementalWhiteDamage)}`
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
  return parts.length > 0 ? parts.join(' ｜ ') : '未填写'
})

const hasAnyInput = computed(() => {
  if (!isBlank(input.value.attack)) return true
  if (percentFields.some(({ key }) => !isBlank(input.value[key]) && input.value[key] !== 0)) return true
  return input.value.skillAttackEntries.some(entry => !isBlank(entry.value) && entry.value !== 0)
})

const canSave = computed(() => Boolean(result.value) && hasAnyInput.value)

const oldestSavedRecord = computed(() => savedRecords.value[savedRecords.value.length - 1] || null)

const getRecordResult = (record) => calculateDamageMultiplier(record)

const getRecordExpectedDamage = (record, result) => {
  if (!isValidNumber(record.attack) || record.attack <= 0) return null
  return (record.attack * DAMAGE_SKILL_ATTACK_RATE) / 100 * result.finalMultiplier
}

const savedRecordRows = computed(() => savedRecords.value.map(record => {
  const result = getRecordResult(record)
  const recordExpectedDamage = getRecordExpectedDamage(record, result)
  return {
    ...record,
    result,
    expectedDamage: recordExpectedDamage,
    comparisonRate: calculateDamageDifferenceRate(recordExpectedDamage, expectedDamage.value),
    extraSkillAttackCount: record.skillAttackEntries.filter(value => value > 0).length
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

const formatNumber = (value) => numberFormatter.format(value)
const formatPercent = (value) => `${numberFormatter.format(value)}%`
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
  skillAttackEntries: input.value.skillAttackEntries.map(entry => valueOrZero(entry.value))
})

const commitRecord = (record) => {
  const replacingOldest = savedRecords.value.length >= MAX_SAVED_DAMAGE_RECORDS
  savedRecords.value = addDamageRecord(savedRecords.value, record)
  persistDamageRecords(savedRecords.value)
  saveFeedback.value = replacingOldest
    ? `已保存，并删除 1 条最早记录（${savedRecords.value.length}/${MAX_SAVED_DAMAGE_RECORDS}）`
    : `已保存（${savedRecords.value.length}/${MAX_SAVED_DAMAGE_RECORDS}）`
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
  if (showAttackImport.value || showOverwriteConfirm.value || !canSave.value) return
  requestSave()
}

onMounted(() => window.addEventListener('keydown', handleSaveShortcut))
onBeforeUnmount(() => window.removeEventListener('keydown', handleSaveShortcut))

const applyRecord = (record) => {
  input.value = {
    attack: record.attack,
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
  attackImportFeedback.value = ''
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

const openAttackImport = () => {
  statRecords.value = loadStatRecords()
  showAttackImport.value = true
}

const closeAttackImport = () => {
  showAttackImport.value = false
}

const importAttack = (record) => {
  input.value.attack = record.panelAtk
  attackImportFeedback.value = `已从面板记录导入站街物魔攻 ${formatNumber(record.panelAtk)}（${formatDateTime(record.savedAt)}）`
  showAttackImport.value = false
}

const jumpToSavedRecords = async () => {
  savedRecordsExpanded.value = true
  await nextTick()
  savedRecordsSection.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const resetInput = () => {
  input.value = createEmptyInput()
  attackImportFeedback.value = ''
  saveFeedback.value = ''
}
</script>
