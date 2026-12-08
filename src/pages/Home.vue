<template>
  <PageLayout title="⚔️ DNF手游工具集 ⚔️" subtitle="为勇士们打造的实用工具" :show-back="false">
      <div class="row g-4">
        <div class="col-lg-6">
          <router-link to="/stone-synthesis" class="text-decoration-none">
            <div class="card glass-card border border-secondary-subtle shadow-sm hover-shadow-lg transition-all cursor-pointer">
              <div class="card-body text-center py-5">
                <div class="fs-1 mb-4">💎</div>
                <h3 class="fs-4 fw-bold text-dark">源石合成模拟器</h3>
                <p class="text-muted mt-2">模拟源石合成过程，预测合成结果和皇冠词条概率</p>
                <div class="mt-4">
                  <span class="badge bg-warning text-dark">合成</span>
                  <span class="badge app-bg-purple text-white">概率</span>
                  <span class="badge app-bg-pink text-white">词条</span>
                </div>
              </div>
            </div>
          </router-link>
        </div>

        <div class="col-lg-6">
          <router-link to="/damage-calculator" class="text-decoration-none">
            <div class="card glass-card border border-secondary-subtle shadow-sm hover-shadow-lg transition-all cursor-pointer">
              <div class="card-body text-center py-5">
                <div class="fs-1 mb-4">⚔️</div>
                <h3 class="fs-4 fw-bold text-dark">团武属强伤害提升计算</h3>
                <p class="text-muted mt-2">根据属强提升计算伤害提升率，优化装备搭配</p>
                <div class="mt-4">
                  <span class="badge bg-danger text-white">伤害</span>
                  <span class="badge bg-primary text-white">属强</span>
                  <span class="badge bg-success text-white">计算</span>
                </div>
              </div>
            </div>
          </router-link>
        </div>

        <div class="col-lg-6">
          <router-link to="/damage-multiplier" class="text-decoration-none">
            <div class="card glass-card border border-secondary-subtle shadow-sm hover-shadow-lg transition-all cursor-pointer">
              <div class="card-body text-center py-5">
                <div class="fs-1 mb-4">💥</div>
                <h3 class="fs-4 fw-bold text-dark">伤害倍率计算器</h3>
                <p class="text-muted mt-2">结合站街面板与 75 级贴膜，计算进图面板、伤害倍率与预期伤害，含等效力智与龙鳞套适配分析</p>
                <div class="mt-4">
                  <span class="badge bg-danger text-white">面板</span>
                  <span class="badge bg-primary text-white">贴膜</span>
                  <span class="badge bg-success text-white">伤害</span>
                  <span class="badge bg-warning text-dark">分析</span>
                </div>
              </div>
            </div>
          </router-link>
        </div>

        <div class="col-lg-6">
          <router-link to="/stat-converter" class="text-decoration-none">
            <div class="card glass-card border border-secondary-subtle shadow-sm hover-shadow-lg transition-all cursor-pointer">
              <div class="card-body text-center py-5">
                <div class="fs-1 mb-4">🧮</div>
                <h3 class="fs-4 fw-bold text-dark">面板与技攻计算器</h3>
                <p class="text-muted mt-2">倒推基础面板、模拟属性变化，计算魔法封印与龙鳞套技攻</p>
                <div class="mt-4">
                  <span class="badge bg-danger text-white">面板</span>
                  <span class="badge bg-primary text-white">技攻</span>
                  <span class="badge bg-success text-white">模拟</span>
                </div>
              </div>
            </div>
          </router-link>
        </div>

        <div class="col-lg-6">
          <router-link to="/box-simulator" class="text-decoration-none">
            <div class="card glass-card border border-secondary-subtle shadow-sm hover-shadow-lg transition-all cursor-pointer">
              <div class="card-body text-center py-5">
                <div class="fs-1 mb-4">📦</div>
                <h3 class="fs-4 fw-bold text-dark">超武盒子模拟器</h3>
                <p class="text-muted mt-2">模拟开启超武盒子，预测获得太古龙晶等物品</p>
                <div class="mt-4">
                  <span class="badge bg-warning text-dark">盒子</span>
                  <span class="badge app-bg-orange text-white">龙晶</span>
                  <span class="badge bg-success text-white">雷焰</span>
                </div>
              </div>
            </div>
          </router-link>
        </div>

        <div class="col-lg-6">
          <router-link to="/amplify-simulator" class="text-decoration-none">
            <div class="card glass-card border border-secondary-subtle shadow-sm hover-shadow-lg transition-all cursor-pointer">
              <div class="card-body text-center py-5">
                <div class="fs-1 mb-4">🔧</div>
                <h3 class="fs-4 fw-bold text-dark">增幅模拟器</h3>
                <p class="text-muted mt-2">模拟装备增幅，预测矛盾消耗和失败风险</p>
                <div class="mt-4">
                  <span class="badge bg-danger text-white">增幅</span>
                  <span class="badge bg-warning text-dark">矛盾</span>
                  <span class="badge bg-primary text-white">胚子</span>
                </div>
              </div>
            </div>
          </router-link>
        </div>
      </div>

      <div class="row mt-5">
        <div class="col-lg-12">
          <div class="card glass-card border border-secondary-subtle shadow-sm">
            <div class="card-header bg-light text-dark">
              <h4 class="card-title mb-0">使用说明</h4>
            </div>
            <div class="card-body">
              <div class="row">
                <div class="col-md-6">
                  <h5 class="text-primary mb-2">源石合成模拟器</h5>
                  <ul class="list-unstyled small text-muted d-flex flex-column gap-1">
                    <li>• 选择两个源石的品级和皇冠词条数</li>
                    <li>• 点击合成按钮模拟合成过程</li>
                    <li>• 支持批量合成统计结果分布</li>
                    <li>• 查看不同词条组合的概率分布</li>
                  </ul>
                </div>
                <div class="col-md-6">
                  <h5 class="text-primary mb-2">团武属强伤害提升计算</h5>
                  <ul class="list-unstyled small text-muted d-flex flex-column gap-1">
                    <li>• 输入当前属强和提升的属强数值</li>
                    <li>• 设置基础白字数值</li>
                    <li>• 自动计算团武白字和最终伤害提升</li>
                    <li>• 支持多条计算记录对比</li>
                  </ul>
                </div>
              </div>
              <div class="row mt-4">
                <div class="col-md-6">
                  <h5 class="text-primary mb-2">超武盒子模拟器</h5>
                  <ul class="list-unstyled small text-muted d-flex flex-column gap-1">
                    <li>• 选择开启盒子数量（{{ boxCountText }}）</li>
                    <li>• 模拟开启过程，汇总获得物品</li>
                    <li>• 统计累计获得的太古龙晶、龙之雷焰等</li>
                    <li>• 查看物品概率说明</li>
                  </ul>
                </div>
                <div class="col-md-6">
                  <h5 class="text-primary mb-2">增幅模拟器</h5>
                  <ul class="list-unstyled small text-muted d-flex flex-column gap-1">
                    <li>• 获取武器/非武器胚子</li>
                    <li>• 单独增幅或一键增幅到+10</li>
                    <li>• 失败规则：{{ failureRuleText }}</li>
                    <li>• 统计总消耗、损坏数量和实测成功率</li>
                  </ul>
                </div>
                <div class="col-md-6">
                  <h5 class="text-primary mb-2">伤害倍率计算器</h5>
                  <ul class="list-unstyled small text-muted d-flex flex-column gap-1">
                    <li>• 输入站街面板与 75 级贴膜，自动计算进图物魔攻</li>
                    <li>• 贴膜词条参与黄字、白字、异常、暴击、属强、技攻等伤害计算</li>
                    <li>• 力智/物魔攻快速选择与贴膜选择合并为一个弹窗</li>
                    <li>• 按 100% 物魔攻技能计算预期伤害，支持保存词条</li>
                  </ul>
                </div>
                <div class="col-md-6">
                  <h5 class="text-primary mb-2">面板与技攻计算器</h5>
                  <ul class="list-unstyled small text-muted d-flex flex-column gap-1">
                    <li>• 倒推基础力智、基础物魔攻与等效力智</li>
                    <li>• 支持魔法封印与龙鳞套装技攻计算</li>
                    <li>• 支持属性变化模拟与一键转换站街数据</li>
                    <li>• 支持百分比快速选择及保存 20 条记录</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
  </PageLayout>
</template>

<script setup>
import PageLayout from '../components/PageLayout.vue'
import { BOX_COUNT_OPTIONS } from '../constants/boxData'
import { failureRuleSummaries } from '../constants/amplifyData'

// 首页文案同样由常量生成，避免与 constants/ 下的游戏数值漂移
const boxCountText = BOX_COUNT_OPTIONS.join('/')
const failureRuleText = failureRuleSummaries()
  .map(rule => `${rule.range} ${rule.label}`)
  .join('，')
</script>
