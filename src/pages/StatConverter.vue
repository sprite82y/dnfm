<template>
  <PageLayout title="面板与技攻计算器" icon="🧮" subtitle="力智物魔攻换算、属性变化模拟、魔法封印与龙鳞套技攻计算">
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
                  step="0.01"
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
                  step="0.01"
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
                  aria-keyshortcuts="Control+S"
                  title="快捷键：Ctrl+S"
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

                <div
                  v-if="magicSealRecommendation"
                  class="alert mb-4"
                  :class="magicSealRecommendation.recommended === 'atk' ? 'alert-success' : 'alert-primary'"
                >
                  <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <div class="fw-bold">
                      🔮 魔法封印推荐：<span class="ms-1">{{ magicSealRecommendation.recommended === 'atk' ? '物魔攻' : '力智' }} +{{ magicSealRecommendation.recommended === 'atk' ? MAGIC_SEAL_STATS.atk : MAGIC_SEAL_STATS.int }}</span>
                    </div>
                    <span
                      class="badge"
                      :class="magicSealRecommendation.recommended === 'atk' ? 'bg-success' : 'bg-primary'"
                    >
                      等效力智 {{ formatNumber(result.equivalentBaseInt) }} 点
                    </span>
                  </div>
                  <div class="small mt-2">
                    当前 1 点基础物魔攻 ≈ {{ formatNumber(result.equivalentBaseInt) }} 点基础力智（判定线 {{ MAGIC_SEAL_STATS.int }} ÷ {{ MAGIC_SEAL_STATS.atk }}），物魔攻
                    +{{ MAGIC_SEAL_STATS.atk }} 约等于 {{ formatNumber(magicSealRecommendation.attackEquivalentInt) }} 点力智，对比力智
                    +{{ MAGIC_SEAL_STATS.int }}；{{ magicSealRecommendation.recommended === 'atk' ? '物魔攻收益更高，推荐选择物魔攻。' : '力智收益更高，推荐选择力智。' }}
                  </div>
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
                      站街物魔攻校验：{{ formatNumber(input.panelInt) }} ÷ {{ STAT_PANEL_DIVISOR }} × {{ formatNumber(result.baseAtk) }} × (1 + {{ formatPercent(input.atkPercent) }}) =
                      <span class="text-dark fw-semibold">{{ formatNumber((input.panelInt / STAT_PANEL_DIVISOR) * result.baseAtk * result.atkRate) }}</span>
                    </span>
                  </div>
                </div>
              </template>
            </div>
          </div>
        </div>
      </div>

      <div class="row mt-4">
        <div class="col-12">
          <div class="card glass-card border border-secondary-subtle shadow-sm">
            <div class="card-header bg-light text-dark d-flex flex-wrap align-items-center justify-content-between gap-2">
              <h4 class="card-title mb-0">📈 数据变化模拟</h4>
              <span class="small text-muted">辅助加成、战斗 Buff、装备更换等变化前后对比</span>
            </div>
            <div class="card-body">
              <div v-if="!result" class="text-center py-4">
                <div class="fs-4 mb-2">📈</div>
                <p class="text-muted mb-0">请先填写上方站街力智与站街物魔攻并完成计算</p>
              </div>
              <div v-else class="row g-4">
                <div class="col-lg-5">
                  <div class="row g-3">
                    <div class="col-sm-6">
                      <label class="form-label" for="deltaBaseInt">基础力智变化</label>
                      <input
                        id="deltaBaseInt"
                        v-model.number="changeInput.deltaBaseInt"
                        type="number"
                        step="1"
                        class="form-control"
                        placeholder="+100 / -50"
                      />
                    </div>
                    <div class="col-sm-6">
                      <label class="form-label" for="deltaBaseAtk">基础物魔攻变化</label>
                      <input
                        id="deltaBaseAtk"
                        v-model.number="changeInput.deltaBaseAtk"
                        type="number"
                        step="1"
                        class="form-control"
                        placeholder="+10 / -5"
                      />
                    </div>
                    <div class="col-sm-6">
                      <label class="form-label" for="deltaIntPercent">力智百分比变化</label>
                      <div class="input-group">
                        <input
                          id="deltaIntPercent"
                          v-model.number="changeInput.deltaIntPercent"
                          type="number"
                          step="0.1"
                          class="form-control"
                          placeholder="+5 / -5"
                        />
                        <span class="input-group-text">%</span>
                      </div>
                    </div>
                    <div class="col-sm-6">
                      <label class="form-label" for="deltaAtkPercent">物魔攻百分比变化</label>
                      <div class="input-group">
                        <input
                          id="deltaAtkPercent"
                          v-model.number="changeInput.deltaAtkPercent"
                          type="number"
                          step="0.1"
                          class="form-control"
                          placeholder="+5 / -5"
                        />
                        <span class="input-group-text">%</span>
                      </div>
                    </div>
                  </div>
                  <p v-if="changeValidationMessage" class="text-danger small mt-3 mb-0">
                    {{ changeValidationMessage }}
                  </p>
                  <p v-else class="text-muted small mt-3 mb-0">
                    支持负数；百分比按百分点计算（填 5 表示 +5%），留空按 0 处理。
                  </p>
                </div>
                <div class="col-lg-7">
                  <div v-if="!statChange" class="text-center py-4 text-muted">
                    变更参数无效，请检查左侧输入
                  </div>
                  <template v-else>
                    <div class="row g-3 mb-3">
                      <div class="col-sm-6">
                        <div class="h-100 rounded-3 border border-secondary-subtle bg-light p-3">
                          <div class="small text-muted">变更前站街物魔攻</div>
                          <div class="fs-4 fw-bold text-dark">{{ formatNumber(input.panelAtk) }}</div>
                        </div>
                      </div>
                      <div class="col-sm-6">
                        <div
                          class="h-100 rounded-3 border p-3"
                          :class="'border-' + changeTone + '-subtle bg-' + changeTone + '-subtle'"
                        >
                          <div class="small" :class="'text-' + changeTone + '-emphasis'">变更后站街物魔攻</div>
                          <div class="fs-4 fw-bold" :class="'text-' + changeTone + '-emphasis'">{{ formatNumber(statChange.newPanelAtk) }}</div>
                        </div>
                      </div>
                    </div>
                    <div class="alert mb-3" :class="'alert-' + changeTone">
                      <div class="fw-bold">
                        {{ statChange.panelAtkDelta > 0 ? '提升' : statChange.panelAtkDelta < 0 ? '负提升' : '无变化' }}
                        <span v-if="statChange.panelAtkDelta !== 0" class="ms-1">{{ formatSignedNumber(statChange.panelAtkDelta) }}（{{ formatSignedPercent(statChange.panelAtkChangeRate) }}）</span>
                      </div>
                      <div class="small mt-1">
                        变更后站街力智 {{ formatNumber(statChange.newPanelInt) }}；基础力智 {{ formatNumber(statChange.newBaseInt) }}，基础物魔攻 {{ formatNumber(statChange.newBaseAtk) }}，力智百分比 {{ formatPercent(statChange.newIntPercent) }}，物魔攻百分比 {{ formatPercent(statChange.newAtkPercent) }}。
                      </div>
                    </div>
                    <div class="d-flex flex-wrap justify-content-end align-items-center gap-2 mt-3">
                      <span v-if="changeSaveFeedback" class="small text-success">{{ changeSaveFeedback }}</span>
                      <button
                        type="button"
                        class="btn btn-primary fw-bold"
                        :disabled="!statChange"
                        @click="convertChangeToStandingAndSave"
                      >
                        📌 转换为站街数据并保存
                      </button>
                    </div>
                  </template>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="row mt-4">
        <div class="col-12">
          <div class="card glass-card border border-secondary-subtle shadow-sm">
            <div class="card-header bg-light text-dark d-flex flex-wrap align-items-center justify-content-between gap-2">
              <h4 class="card-title mb-0">🐉 龙鳞套装技攻计算</h4>
              <span v-if="hasValidDragonStrength" class="small text-muted">{{ statChange ? '数据变化后站街力智' : '当前站街力智' }}：{{ formatNumber(dragonStrength) }}</span>
            </div>
            <div class="card-body">
              <div v-if="!hasValidDragonStrength" class="text-center py-4">
                <div class="fs-4 mb-2">🐉</div>
                <p class="text-muted mb-0">请先填写上方站街力智</p>
              </div>
              <div v-else class="row g-4">
                <div class="col-lg-4">
                  <div class="mb-3">
                    <label class="form-label" for="dragonLayers">套装等级 / 层数</label>
                    <select id="dragonLayers" v-model.number="dragonInput.layers" class="form-select">
                      <option v-for="tier in DRAGON_SCALE.tiers" :key="tier.grade" :value="tier.layers">
                        {{ tier.grade }}（{{ tier.layers }} 层）
                      </option>
                    </select>
                    <div class="form-text">默认史诗；选择套装潜能等级后自动同步，也可手动调整</div>
                  </div>
                  <div class="mb-3">
                    <label class="form-label" for="dragonStandingSkill">角色站街技攻</label>
                    <div class="input-group">
                      <input
                        id="dragonStandingSkill"
                        v-model.number="dragonInput.standingSkillAttack"
                        type="number"
                        min="0"
                        step="0.1"
                        class="form-control"
                        placeholder="例如 8000"
                      />
                      <span class="input-group-text">%</span>
                    </div>
                    <div class="form-text">当前{{ dragonTier ? dragonTier.grade : '' }}龙鳞套 buff 上限：{{ formatIntegerPercent(dragonCap) }}</div>
                  </div>
                  <div class="mb-3">
                    <label class="form-label" for="dragonPassiveSkill">技能被动技攻</label>
                    <div class="input-group">
                      <input
                        id="dragonPassiveSkill"
                        v-model.number="dragonInput.passiveSkillAttack"
                        type="number"
                        min="0"
                        step="0.1"
                        class="form-control"
                        placeholder="例如 30"
                      />
                      <span class="input-group-text">%</span>
                    </div>
                    <div class="form-text">角色站街技攻必须大于技能被动技攻</div>
                    <div class="d-flex flex-wrap align-items-center gap-2 mt-2">
                      <span class="small text-muted">快速选择：</span>
                      <button
                        v-for="value in PASSIVE_SKILL_ATTACK_PRESETS"
                        :key="value"
                        type="button"
                        class="btn btn-sm"
                        :class="dragonInput.passiveSkillAttack === value ? 'btn-primary' : 'btn-outline-primary'"
                        @click="dragonInput.passiveSkillAttack = value"
                      >
                        {{ value }}%
                      </button>
                    </div>
                  </div>
                  <div class="mb-3">
                    <label class="form-label" for="dragonFilmSkill">贴膜技攻加成</label>
                    <div class="input-group">
                      <input
                        id="dragonFilmSkill"
                        v-model.number="dragonInput.filmSkillAttack"
                        type="number"
                        min="0"
                        step="0.1"
                        class="form-control"
                        placeholder="例如 2.5"
                      />
                      <span class="input-group-text">%</span>
                    </div>
                    <div class="form-text">可多选快捷贴膜，按装备技攻乘算后自动填入，也可手动调整</div>
                    <div class="d-flex flex-wrap align-items-center gap-2 mt-2">
                      <span class="small text-muted">快速选择：</span>
                      <button
                        v-for="(value, index) in FILM_SKILL_ATTACK_PRESETS"
                        :key="index"
                        type="button"
                        class="btn btn-sm"
                        :class="filmPresetSelections[index] ? 'btn-primary' : 'btn-outline-primary'"
                        @click="toggleFilmPreset(index)"
                      >
                        {{ value }}%
                      </button>
                    </div>
                  </div>
                  <p v-if="dragonValidationMessage" class="text-danger small mb-0">
                    {{ dragonValidationMessage }}
                  </p>
                  <p v-else class="text-muted small mb-0">
                    每 {{ DRAGON_SCALE.strengthStep }} 点站街力智计一档，零头不计；套装技攻向下取整后再参与乘算。
                  </p>
                  <p v-if="dragonCapExceeded" class="text-danger small fw-semibold mt-2 mb-0">
                    ⚠️ 装备总技攻加成 {{ formatPercent(dragonTotals.equipmentSkillAttack) }} 已超过{{ dragonTier.grade }}龙鳞套 buff 上限 {{ formatIntegerPercent(dragonCap) }}。
                  </p>
                </div>
                <div class="col-lg-8">
                  <div v-if="!dragonTotals" class="text-center py-4 text-muted">
                    层数或技攻参数无效
                  </div>
                  <template v-else>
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
                            floor({{ dragonTier.layers }} × {{ formatPercent(dragonResult.perLayer) }}) = floor({{ formatPercent(dragonResult.rawSetSkillAttack) }}) = {{ formatIntegerPercent(dragonResult.setSkillAttack) }}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div class="row g-3 mb-3">
                      <div class="col-sm-6">
                        <div class="h-100 rounded-3 border border-primary-subtle bg-primary-subtle p-3">
                          <div class="small text-primary-emphasis">基础装备技攻加成</div>
                          <div class="fs-4 fw-bold text-primary">{{ formatPercent(dragonTotals.baseEquipmentSkillAttack) }}</div>
                          <div class="small text-primary-emphasis mt-1">
                            （1 + {{ formatPercent(getDragonSkillValue('standingSkillAttack')) }}）÷（1 + {{ formatPercent(getDragonSkillValue('passiveSkillAttack')) }}） - 1
                          </div>
                        </div>
                      </div>
                      <div class="col-sm-6">
                        <div
                          class="h-100 rounded-3 border p-3"
                          :class="dragonCapExceeded ? 'border-danger-subtle bg-danger-subtle' : 'border-secondary-subtle bg-light'"
                        >
                          <div class="small" :class="dragonCapExceeded ? 'text-danger-emphasis' : 'text-muted'">龙鳞套 buff 上限</div>
                          <div class="fs-4 fw-bold" :class="dragonCapExceeded ? 'text-danger-emphasis' : 'text-dark'">{{ formatIntegerPercent(dragonCap) }}</div>
                          <div class="small text-muted">{{ dragonTier.grade }}</div>
                        </div>
                      </div>
                    </div>
                    <div class="row g-3">
                      <div :class="dragonProgress ? 'col-md-6' : 'col-12'">
                        <div class="h-100 rounded-3 border border-primary-subtle bg-primary-subtle p-3">
                          <div class="small text-primary-emphasis">装备总技攻加成</div>
                          <div class="fs-3 fw-bold text-primary">{{ formatPercentOne(dragonTotals.equipmentSkillAttack) }}</div>
                          <div class="small text-primary-emphasis mt-1">
                            （1 + {{ formatPercent(dragonTotals.baseEquipmentSkillAttack) }}）×（1 + {{ formatIntegerPercent(dragonResult.setSkillAttack) }}）×（1 + {{ formatPercent(getDragonSkillValue('filmSkillAttack')) }}） - 1
                          </div>
                        </div>
                      </div>
                      <div v-if="dragonProgress" class="col-md-6">
                        <div class="h-100 rounded-3 border border-info-subtle bg-info-subtle p-3">
                          <div class="small text-info-emphasis">满技攻提示</div>
                          <div class="small text-info-emphasis mt-1">
                            达到满技攻还需 <strong>{{ formatNumber(dragonProgress.capBaseInt) }}</strong> 点基础力智，
                            或提升 <strong>{{ formatPercent(dragonProgress.capEquipmentSkillAttack) }}</strong> 装备技攻。
                          </div>
                        </div>
                      </div>
                    </div>
                  </template>
                </div>
              </div>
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
                    <li><strong>站街物魔攻</strong> = 站街力智 ÷ {{ STAT_PANEL_DIVISOR }} × 基础物魔攻 × (1 + 物魔攻总百分比加成)</li>
                    <li><strong>基础力智</strong> = 站街力智 ÷ (1 + 力智总百分比加成)</li>
                    <li><strong>1 点基础物魔攻提升</strong> = 站街力智 ÷ {{ STAT_PANEL_DIVISOR }} × (1 + 物魔攻总百分比加成)</li>
                  </ul>
                </div>
                <div class="col-md-6">
                  <ul class="list-unstyled small d-flex flex-column gap-2">
                    <li><strong>基础物魔攻</strong> = 站街物魔攻 × {{ STAT_PANEL_DIVISOR }} ÷ [站街力智 × (1 + 物魔攻总百分比加成)]</li>
                    <li><strong>1 点基础力智提升</strong> = 基础物魔攻 ÷ {{ STAT_PANEL_DIVISOR }} × (1 + 物魔攻%) × (1 + 力智%)</li>
                    <li><strong>等效力智</strong> = 1 点基础物魔攻提升 ÷ 1 点基础力智提升 = 基础力智 ÷ 基础物魔攻</li>
                    <li><strong>折合站街力智</strong> = 等效力智 × (1 + 力智总百分比加成)</li>
                  </ul>
                </div>
              </div>
              <p class="small text-muted mb-0 mt-3">
                百分比按「%」填写，例如 30 表示 30%；公式中的 {{ STAT_PANEL_DIVISOR }} 为面板换算固定除数。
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
                            v-model="quickDraftSelections[group.key]"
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
                    <button type="button" class="btn btn-primary" :disabled="quickSetPotentialIncomplete" @click="applyQuickSelect">应用</button>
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
import { ref, computed, nextTick, watch, onMounted, onBeforeUnmount } from 'vue'
import PageLayout from '../components/PageLayout.vue'
import { DRAGON_SCALE, FILM_SKILL_ATTACK_PRESETS, MAGIC_SEAL_STATS, PASSIVE_SKILL_ATTACK_PRESETS, PERCENT_QUICK_GROUPS, STAT_PANEL_DIVISOR } from '../constants/statData'
import {
  calculateDragonProgress,
  calculateDragonScaleSkillAttack,
  calculateEquipmentSkillAttackProduct,
  calculateSkillAttackTotals,
  calculateStatChange,
  calculateStatConversion,
  evaluateMagicSealChoice
} from '../utils/statCalculator'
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

const createDragonInput = () => ({
  layers: DRAGON_SCALE.tiers[0].layers,
  standingSkillAttack: 0,
  passiveSkillAttack: 0,
  filmSkillAttack: 0
})

// 贴膜快捷档位：可多选，按装备技攻乘算后填入
const filmPresetSelections = ref(FILM_SKILL_ATTACK_PRESETS.map(() => false))
const filmPresetTotal = computed(() => {
  const selectedValues = FILM_SKILL_ATTACK_PRESETS.filter((_, index) => filmPresetSelections.value[index])
  return Math.round(calculateEquipmentSkillAttackProduct(selectedValues) * 100 + 1e-8) / 100
})

const toggleFilmPreset = (index) => {
  const nextSelections = [...filmPresetSelections.value]
  nextSelections[index] = !nextSelections[index]
  filmPresetSelections.value = nextSelections
  dragonInput.value.filmSkillAttack = filmPresetTotal.value
}

// 数据变化模拟中的增量，允许负数
const changeInput = ref({
  deltaBaseInt: 0,
  deltaBaseAtk: 0,
  deltaIntPercent: 0,
  deltaAtkPercent: 0
})
const changeSaveFeedback = ref('')

const dragonInput = ref(createDragonInput())

// 保存记录按最新在前排列；刷新页面后仍从 localStorage 恢复
const savedRecords = ref(loadStatRecords())
// 默认折叠，避免 20 条记录把页面撑长
const savedRecordsExpanded = ref(false)
const savedRecordsSection = ref(null)
const showOverwriteConfirm = ref(false)
const pendingRecord = ref(null)
const pendingConversionValues = ref(null)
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
// 弹窗里的选择先写入 draft，点「应用」才提交；取消/关闭时丢弃，避免未应用的选择污染已保存快照
const quickDraftSelections = ref({})
// 套装潜能用「大等级 + 小等级」共享（同一档位在力智/物魔攻下数值不同，不能直接共享百分比）
const quickSetPotentialGrade = ref(null)
const quickSetPotentialLevel = ref(null)
const quickDraftSetPotentialGrade = ref(null)
const quickDraftSetPotentialLevel = ref(null)

watch(quickSetPotentialGrade, (grade) => {
  const matchedTier = DRAGON_SCALE.tiers.find(tier => tier.grade === grade)
  dragonInput.value.layers = matchedTier ? matchedTier.layers : DRAGON_SCALE.tiers[0].layers
}, { flush: 'sync' })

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

// 龙鳞套优先使用数据变化模拟后的站街力智；没有模拟结果时回退到主面板输入
const dragonStrength = computed(() => {
  if (statChange.value && Number.isFinite(statChange.value.newPanelInt)) {
    return statChange.value.newPanelInt
  }
  return isValidNumber(input.value.panelInt) && input.value.panelInt > 0
    ? input.value.panelInt
    : null
})

const hasValidDragonStrength = computed(() => isValidNumber(dragonStrength.value) && dragonStrength.value > 0)

const dragonIntPercent = computed(() => {
  return statChange.value ? statChange.value.newIntPercent : input.value.intPercent
})

const getDragonSkillValue = (key) => {
  return isBlank(dragonInput.value[key]) ? 0 : dragonInput.value[key]
}

// 套装等级默认史诗；选择套装潜能等级时自动同步到对应龙鳞档位，同时保留下拉框供手动调整
const dragonTier = computed(() => {
  return DRAGON_SCALE.tiers.find(tier => tier.layers === dragonInput.value.layers) || DRAGON_SCALE.tiers[0]
})

const dragonCap = computed(() => dragonTier.value.buffCap)

const dragonValidationMessage = computed(() => {
  if (!hasValidDragonStrength.value) return ''
  const skillFields = [
    { key: 'standingSkillAttack', label: '角色站街技攻' },
    { key: 'passiveSkillAttack', label: '技能被动技攻' },
    { key: 'filmSkillAttack', label: '贴膜技攻加成' }
  ]
  for (const { key, label } of skillFields) {
    const value = dragonInput.value[key]
    if (!isBlank(value) && (!isValidNumber(value) || value < 0)) {
      return `${label}需为不小于 0 的数字`
    }
  }
  const standingSkillAttack = getDragonSkillValue('standingSkillAttack')
  const passiveSkillAttack = getDragonSkillValue('passiveSkillAttack')
  // 默认两项都为 0 时代表尚未填写技攻，不触发关系校验；一旦填写任一非零值，站街技攻必须严格大于被动技攻
  if ((standingSkillAttack > 0 || passiveSkillAttack > 0) && standingSkillAttack <= passiveSkillAttack) {
    return '角色站街技攻必须大于技能被动技攻'
  }
  return ''
})

const dragonResult = computed(() => {
  if (!hasValidDragonStrength.value || dragonValidationMessage.value) return null
  return calculateDragonScaleSkillAttack({
    strength: dragonStrength.value,
    layers: dragonTier.value.layers
  })
})

const dragonTotals = computed(() => {
  if (!dragonResult.value || dragonValidationMessage.value) return null
  return calculateSkillAttackTotals({
    standingSkillAttack: getDragonSkillValue('standingSkillAttack'),
    passiveSkillAttack: getDragonSkillValue('passiveSkillAttack'),
    dragonScaleSkillAttack: dragonResult.value.setSkillAttack,
    filmSkillAttack: getDragonSkillValue('filmSkillAttack')
  })
})

const dragonProgress = computed(() => {
  if (!dragonTotals.value || dragonCapExceeded.value) return null
  if (dragonTotals.value.equipmentSkillAttack >= dragonCap.value) return null
  return calculateDragonProgress({
    strength: dragonStrength.value,
    layers: dragonTier.value.layers,
    intPercent: dragonIntPercent.value,
    setSkillAttack: dragonResult.value.setSkillAttack,
    baseEquipmentSkillAttack: dragonTotals.value.baseEquipmentSkillAttack,
    filmSkillAttack: getDragonSkillValue('filmSkillAttack'),
    buffCap: dragonCap.value
  })
})
const magicSealRecommendation = computed(() => {
  if (!result.value) return null
  return evaluateMagicSealChoice(result.value.equivalentBaseInt)
})

const changeFields = [
  { key: 'deltaBaseInt', label: '基础力智变化' },
  { key: 'deltaBaseAtk', label: '基础物魔攻变化' },
  { key: 'deltaIntPercent', label: '力智百分比变化' },
  { key: 'deltaAtkPercent', label: '物魔攻百分比变化' }
]

const getChangeValue = (key) => (isBlank(changeInput.value[key]) ? 0 : changeInput.value[key])

const changeValidationMessage = computed(() => {
  if (!result.value) return ''
  for (const { key, label } of changeFields) {
    const value = changeInput.value[key]
    if (!isBlank(value) && !isValidNumber(value)) {
      return `${label}需为数字`
    }
  }

  const newBaseInt = result.value.baseInt + getChangeValue('deltaBaseInt')
  const newBaseAtk = result.value.baseAtk + getChangeValue('deltaBaseAtk')
  const newIntPercent = input.value.intPercent + getChangeValue('deltaIntPercent')
  const newAtkPercent = input.value.atkPercent + getChangeValue('deltaAtkPercent')

  if (![newBaseInt, newBaseAtk, newIntPercent, newAtkPercent].every(Number.isFinite)) {
    return '变更参数过大，结果超出可计算范围'
  }
  const newPanelInt = newBaseInt * (1 + newIntPercent / 100)
  const newPanelAtk = (newPanelInt / STAT_PANEL_DIVISOR) * newBaseAtk * (1 + newAtkPercent / 100)
  if (![newPanelInt, newPanelAtk].every(Number.isFinite)) {
    return '变更参数过大，结果超出可计算范围'
  }
  if (newBaseInt <= 0) return '变更后基础力智需大于 0'
  if (newBaseAtk <= 0) return '变更后基础物魔攻需大于 0'
  if (newIntPercent < 0) return '变更后力智百分比不能小于 0%'
  if (newAtkPercent < 0) return '变更后物魔攻百分比不能小于 0%'
  return ''
})

const statChange = computed(() => {
  if (!result.value || changeValidationMessage.value) return null
  return calculateStatChange({
    baseInt: result.value.baseInt,
    baseAtk: result.value.baseAtk,
    intPercent: input.value.intPercent,
    atkPercent: input.value.atkPercent,
    deltaBaseInt: getChangeValue('deltaBaseInt'),
    deltaBaseAtk: getChangeValue('deltaBaseAtk'),
    deltaIntPercent: getChangeValue('deltaIntPercent'),
    deltaAtkPercent: getChangeValue('deltaAtkPercent')
  })
})

const changeTone = computed(() => {
  if (!statChange.value || statChange.value.panelAtkDelta === 0) return 'secondary'
  return statChange.value.panelAtkDelta > 0 ? 'success' : 'danger'
})

const dragonCapExceeded = computed(() => {
  return Boolean(dragonTotals.value) &&
    dragonTotals.value.equipmentSkillAttack > dragonCap.value
})

const quickGroups = computed(() => PERCENT_QUICK_GROUPS[quickSelectType.value])
const activeQuickSelections = computed(() => quickDraftSelections.value)

const calculateQuickTotalFor = (type, selections, setPotentialGrade, setPotentialLevel) => {
  return PERCENT_QUICK_GROUPS[type].reduce((total, group) => {
    if (group.key === 'setPotential') {
      const option = group.options.find(item =>
        item.grade === setPotentialGrade &&
        (item.grade === '超凡' || item.level === setPotentialLevel)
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

const quickTotal = computed(() => {
  return calculateQuickTotalFor(
    quickSelectType.value,
    quickDraftSelections.value,
    quickDraftSetPotentialGrade.value,
    quickDraftSetPotentialLevel.value
  )
})

const quickSetPotentialIncomplete = computed(() => {
  return Boolean(quickDraftSetPotentialGrade.value) &&
    quickDraftSetPotentialGrade.value !== '超凡' &&
    !quickDraftSetPotentialLevel.value
})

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
  return !isBlank(input.value.panelInt) ||
    !isBlank(input.value.panelAtk) ||
    (!isBlank(input.value.intPercent) && input.value.intPercent !== 0) ||
    (!isBlank(input.value.atkPercent) && input.value.atkPercent !== 0)
})

const numberFormatter = new Intl.NumberFormat('zh-CN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})
const integerFormatter = new Intl.NumberFormat('zh-CN', {
  maximumFractionDigits: 0
})
const oneDecimalPercentFormatter = new Intl.NumberFormat('zh-CN', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1
})

const formatNumber = (value) => numberFormatter.format(value)
const formatPercent = (value) => `${numberFormatter.format(value)}%`
const formatPercentOne = (value) => `${oneDecimalPercentFormatter.format(value)}%`
const formatIntegerPercent = (value) => `${integerFormatter.format(value)}%`
const formatSignedNumber = (value) => `${value > 0 ? '+' : ''}${formatNumber(value)}`
// 提升率是比值（0.1986），展示时换算成百分数
const formatSignedPercent = (value) => `${value > 0 ? '+' : ''}${numberFormatter.format(value * 100)}%`

const currentQuickPercentText = computed(() => {
  const value = quickSelectType.value === 'int' ? input.value.intPercent : input.value.atkPercent
  return isValidNumber(value) ? formatPercent(value) : '未填写'
})

const isQuickOptionSelected = (key, value) => activeQuickSelections.value[key] === value

const handleSetPotentialGradeChange = () => {
  if (!quickDraftSetPotentialGrade.value || quickDraftSetPotentialGrade.value === '超凡') {
    quickDraftSetPotentialLevel.value = null
  }
}

const toggleQuickOption = (key, value) => {
  const selections = activeQuickSelections.value
  selections[key] = selections[key] === value ? null : value
}

const openQuickSelect = (type) => {
  quickSelectType.value = type
  quickDraftSelections.value = { ...quickSelections.value[type] }
  quickDraftSetPotentialGrade.value = quickSetPotentialGrade.value
  quickDraftSetPotentialLevel.value = quickSetPotentialLevel.value
  showQuickSelect.value = true
}

const closeQuickSelect = () => {
  showQuickSelect.value = false
}

const resetQuickSelections = () => {
  quickDraftSelections.value = createQuickSelections(quickSelectType.value, false)
  quickDraftSetPotentialGrade.value = null
  quickDraftSetPotentialLevel.value = null
}

const applyQuickSelect = () => {
  quickSelections.value[quickSelectType.value] = { ...quickDraftSelections.value }
  quickSetPotentialGrade.value = quickDraftSetPotentialGrade.value
  quickSetPotentialLevel.value = quickDraftSetPotentialLevel.value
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

const formatDateTime = (timestamp) => {
  const date = new Date(timestamp)
  return Number.isNaN(date.getTime()) ? '时间无效' : dateTimeFormatter.format(date)
}

const createQuickSelectionSnapshot = (values = input.value) => {
  const intTotal = calculateQuickTotalFor(
    'int',
    quickSelections.value.int,
    quickSetPotentialGrade.value,
    quickSetPotentialLevel.value
  )
  const atkTotal = calculateQuickTotalFor(
    'atk',
    quickSelections.value.atk,
    quickSetPotentialGrade.value,
    quickSetPotentialLevel.value
  )
  const intMatches = Number.isFinite(values.intPercent) && Math.abs(values.intPercent - intTotal) < 1e-9
  const atkMatches = Number.isFinite(values.atkPercent) && Math.abs(values.atkPercent - atkTotal) < 1e-9

  return {
    int: intMatches ? { ...quickSelections.value.int } : createQuickSelections('int', false),
    atk: atkMatches ? { ...quickSelections.value.atk } : createQuickSelections('atk', false),
    // 两个百分比都不是快速选择算出来的话，套装潜能也不应被当作已使用
    setPotentialGrade: intMatches || atkMatches ? quickSetPotentialGrade.value : null,
    setPotentialLevel: intMatches || atkMatches ? quickSetPotentialLevel.value : null
  }
}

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

const createDragonInputSnapshot = () => ({
  layers: dragonInput.value.layers,
  standingSkillAttack: dragonInput.value.standingSkillAttack,
  passiveSkillAttack: dragonInput.value.passiveSkillAttack,
  filmSkillAttack: dragonInput.value.filmSkillAttack,
  filmPresetSelections: [...filmPresetSelections.value]
})

const applyDragonInputSnapshot = (snapshot) => {
  const defaults = createDragonInput()
  if (!snapshot || typeof snapshot !== 'object') {
    dragonInput.value = defaults
    filmPresetSelections.value = FILM_SKILL_ATTACK_PRESETS.map(() => false)
    return
  }

  const validNumber = (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0
  dragonInput.value = {
    layers: DRAGON_SCALE.tiers.some(tier => tier.layers === snapshot.layers)
      ? snapshot.layers
      : defaults.layers,
    standingSkillAttack: validNumber(snapshot.standingSkillAttack) ? snapshot.standingSkillAttack : 0,
    passiveSkillAttack: validNumber(snapshot.passiveSkillAttack) ? snapshot.passiveSkillAttack : 0,
    filmSkillAttack: validNumber(snapshot.filmSkillAttack) ? snapshot.filmSkillAttack : 0
  }
  filmPresetSelections.value = FILM_SKILL_ATTACK_PRESETS.map((_, index) => {
    return Array.isArray(snapshot.filmPresetSelections) && snapshot.filmPresetSelections[index] === true
  })
}

const createRecord = (values = input.value) => ({
  id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
  savedAt: Date.now(),
  panelInt: values.panelInt,
  panelAtk: values.panelAtk,
  intPercent: values.intPercent,
  atkPercent: values.atkPercent,
  quickSelections: createQuickSelectionSnapshot(values),
  dragonInput: createDragonInputSnapshot()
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
  changeSaveFeedback.value = ''
  const record = createRecord()
  if (savedRecords.value.length >= MAX_SAVED_STAT_RECORDS) {
    pendingRecord.value = record
    pendingConversionValues.value = null
    showOverwriteConfirm.value = true
    return
  }
  commitRecord(record)
}

const handleSaveShortcut = (event) => {
  if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 's') return
  event.preventDefault()
  if (event.repeat) return
  // 弹窗打开时不触发后台保存，避免和弹窗操作混在一起
  if (showQuickSelect.value || showOverwriteConfirm.value || !canCalculate.value) return
  requestSave()
}

onMounted(() => window.addEventListener('keydown', handleSaveShortcut))
onBeforeUnmount(() => window.removeEventListener('keydown', handleSaveShortcut))

const applyConvertedInput = (values) => {
  input.value = {
    panelInt: values.panelInt,
    panelAtk: values.panelAtk,
    intPercent: values.intPercent,
    atkPercent: values.atkPercent
  }
  changeInput.value = {
    deltaBaseInt: 0,
    deltaBaseAtk: 0,
    deltaIntPercent: 0,
    deltaAtkPercent: 0
  }
}

const markConversionSaved = () => {
  changeSaveFeedback.value = `已转换为站街数据并保存（${savedRecords.value.length}/${MAX_SAVED_STAT_RECORDS}）`
  saveFeedback.value = changeSaveFeedback.value
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const convertChangeToStandingAndSave = () => {
  if (!statChange.value) return
  const convertedValues = {
    // 站街面板按两位小数保存，避免输入框出现超长浮点数
    panelInt: Math.round(statChange.value.newPanelInt * 100) / 100,
    panelAtk: Math.round(statChange.value.newPanelAtk * 100) / 100,
    intPercent: statChange.value.newIntPercent,
    atkPercent: statChange.value.newAtkPercent
  }
  const record = createRecord(convertedValues)

  if (savedRecords.value.length >= MAX_SAVED_STAT_RECORDS) {
    pendingRecord.value = record
    pendingConversionValues.value = convertedValues
    showOverwriteConfirm.value = true
    return
  }

  applyConvertedInput(convertedValues)
  commitRecord(record)
  markConversionSaved()
}

const cancelOverwrite = () => {
  showOverwriteConfirm.value = false
  pendingRecord.value = null
  pendingConversionValues.value = null
}

const confirmOverwrite = () => {
  const record = pendingRecord.value
  const conversionValues = pendingConversionValues.value
  showOverwriteConfirm.value = false
  pendingRecord.value = null
  pendingConversionValues.value = null
  if (record) {
    if (conversionValues) applyConvertedInput(conversionValues)
    commitRecord(record)
  }
  if (conversionValues) markConversionSaved()
}

const importRecord = (record) => {
  input.value = {
    panelInt: record.panelInt,
    panelAtk: record.panelAtk,
    intPercent: record.intPercent,
    atkPercent: record.atkPercent
  }
  changeInput.value = {
    deltaBaseInt: 0,
    deltaBaseAtk: 0,
    deltaIntPercent: 0,
    deltaAtkPercent: 0
  }
  changeSaveFeedback.value = ''
  applyQuickSelectionSnapshot(record.quickSelections)
  applyDragonInputSnapshot(record.dragonInput)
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
  changeInput.value = {
    deltaBaseInt: 0,
    deltaBaseAtk: 0,
    deltaIntPercent: 0,
    deltaAtkPercent: 0
  }
  dragonInput.value = createDragonInput()
  filmPresetSelections.value = FILM_SKILL_ATTACK_PRESETS.map(() => false)
  changeSaveFeedback.value = ''
  resetQuickSelectionState()
  saveFeedback.value = ''
}
</script>
