<template>
  <view class="page">
    <view class="navbar">
      <view class="navbar__back" @click="cancelGenerate">×</view>
      <text class="navbar__title">AI 正在设计</text>
      <view class="navbar__spacer"></view>
    </view>

    <view class="steps">
      <template v-for="(step, index) in modeConfig.steps" :key="step">
        <view :class="['step', index === 2 ? 'step--active' : 'step--done']">
          <view class="step__dot">{{ index < 2 ? '✓' : '3' }}</view>
          <text>{{ step }}</text>
        </view>
        <view
          v-if="index < modeConfig.steps.length - 1"
          class="steps__line steps__line--done"
        ></view>
      </template>
    </view>

    <view :class="['generate-card', { 'generate-card--failed': failureMessage }]">
      <view class="generate-card__glow generate-card__glow--one"></view>
      <view class="generate-card__glow generate-card__glow--two"></view>
      <view class="orbit">
        <view class="orbit__track"></view>
        <view class="orbit__dot"></view>
        <view class="orbit__center">
          <image
            class="orbit__logo"
            src="/static/brand-logo-v2.png"
            mode="aspectFill"
          />
        </view>
      </view>
      <text class="generate-card__title">{{ statusTitle }}</text>
      <text class="generate-card__desc">{{ statusDescription }}</text>
      <view class="progress-track">
        <view
          class="progress-track__value"
          :style="{ width: `${progress}%` }"
        ></view>
      </view>
      <view class="progress-meta">
        <text>{{ config.progressLabel }}</text>
        <text class="progress-meta__value">{{ progress }}%</text>
      </view>
    </view>

    <view v-if="failureMessage" class="failure-card">
      <text class="failure-card__title">本次生成没有完成</text>
      <text class="failure-card__desc">{{ failureMessage }}</text>
      <view class="failure-card__actions">
        <view class="failure-card__button" @click="returnToEdit">返回修改</view>
        <view
          class="failure-card__button failure-card__button--primary"
          @click="retryGenerate"
        >
          {{ retryButtonLabel }}
        </view>
      </view>
    </view>

    <view v-else class="status-card">
      <text class="status-card__title">正在为你完成</text>
      <view class="status-list">
        <view
          v-for="(item, index) in stages"
          :key="item.title"
          :class="[
            'status-item',
            {
              'status-item--done': index < currentStage,
              'status-item--active': index === currentStage,
            },
          ]"
        >
          <view class="status-item__icon">
            <text v-if="index < currentStage">✓</text>
            <view
              v-else-if="index === currentStage"
              class="status-item__pulse"
            ></view>
            <text v-else>{{ index + 1 }}</text>
          </view>
          <view class="status-item__copy">
            <text class="status-item__title">{{ item.title }}</text>
            <text class="status-item__desc">{{ item.description }}</text>
          </view>
          <text
            :class="[
              'status-item__state',
              { 'status-item__state--done': index < currentStage },
            ]"
          >
            {{
              index < currentStage
                ? '完成'
                : index === currentStage
                  ? '进行中'
                  : '等待'
            }}
          </text>
        </view>
      </view>
    </view>

    <view v-if="!failureMessage" class="waiting-tip">
      <text class="waiting-tip__icon">☕</text>
      <view>
        <text class="waiting-tip__title">
          大约还需 {{ remainingSeconds }} 秒
        </text>
        <text class="waiting-tip__desc">生成期间请不要关闭小程序</text>
      </view>
    </view>

    <text v-if="!failureMessage" class="page-footer">
      AI 正在为每一道菜匹配最佳视觉呈现
    </text>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onLoad, onUnload } from '@dcloudio/uni-app'
import {
  cancelGenerationJob,
  createGenerationJob,
  getGenerationJob,
} from '@/services/api.js'
import {
  DEFAULT_CREATION_MODE,
  STORAGE_KEYS,
  getCreationModeConfig,
  getNextTemplateId,
} from '@/utils/creationModes.js'
import { safeNavigateBack } from '@/utils/navigation.js'
import { loadShopProfile } from '@/utils/shopProfile.js'

const progress = ref(0)
const mode = ref(DEFAULT_CREATION_MODE)
const failureMessage = ref('')
const failureType = ref('')
const retrying = ref(false)
const job = ref(null)
let pollTimer
let redirectTimer
let pollFailures = 0
let previewMode = false
let confirmingCancel = false
let unloaded = false
let pollDelay = 1200

const modeConfig = computed(() => getCreationModeConfig(mode.value))
const config = computed(() => modeConfig.value.generate)
const stages = computed(() => config.value.stages)

const currentStage = computed(() => {
  if (progress.value < 24) return 0
  if (progress.value < 50) return 1
  if (progress.value < 78) return 2
  return 3
})
const statusTitle = computed(() =>
  failureMessage.value
    ? '生成遇到问题'
    : stages.value[currentStage.value].title,
)
const statusDescription = computed(
  () =>
    failureMessage.value ||
    stages.value[currentStage.value].description,
)
const remainingSeconds = computed(() =>
  Math.max(1, Math.ceil((100 - progress.value) / 13)),
)
const retryButtonLabel = computed(() => {
  if (retrying.value) return '重试中...'
  return failureType.value === 'network' ? '重新查询' : '重新生成'
})

const handleTerminalJob = (currentJob) => {
  if (currentJob.status === 'completed' && currentJob.resultUrl) {
    failureType.value = ''
    progress.value = 100
    scheduleResultRedirect()
    return true
  }
  if (currentJob.status === 'failed' || currentJob.status === 'canceled') {
    failureType.value = 'job'
    failureMessage.value =
      currentJob.error || '生成任务未完成，请重新生成。'
    return true
  }
  return false
}

onLoad((options) => {
  const storedMode = uni.getStorageSync(STORAGE_KEYS.mode)
  mode.value = getCreationModeConfig(options?.mode || storedMode).key
  uni.setStorageSync(STORAGE_KEYS.mode, mode.value)

  if (options?.preview === '1') {
    previewMode = true
    progress.value = 68
    return
  }

  const storedJob = uni.getStorageSync(STORAGE_KEYS.job)
  if (!storedJob?.jobId) {
    failureType.value = 'job'
    failureMessage.value = '没有找到生成任务，请返回编辑页重新提交。'
    return
  }

  job.value = storedJob
  progress.value = Number(storedJob.progress || 0)
  if (handleTerminalJob(storedJob)) return
  pollJob()
})

onUnload(() => {
  unloaded = true
  clearTimers()
})

const schedulePoll = (delay = pollDelay) => {
  if (unloaded) return
  clearTimeout(pollTimer)
  pollTimer = setTimeout(pollJob, delay)
}

const pollJob = async () => {
  if (
    previewMode ||
    confirmingCancel ||
    unloaded ||
    failureMessage.value ||
    !job.value?.jobId
  ) {
    return
  }

  try {
    const latestJob = await getGenerationJob(job.value)
    if (unloaded || confirmingCancel) return
    pollFailures = 0
    pollDelay = 1200
    progress.value = Math.max(progress.value, Number(latestJob.progress || 0))
    if (
      latestJob.updatedAt !== job.value.updatedAt ||
      latestJob.status !== job.value.status ||
      latestJob.progress !== job.value.progress ||
      latestJob.resultUrl !== job.value.resultUrl ||
      latestJob.error !== job.value.error
    ) {
      job.value = latestJob
      uni.setStorageSync(STORAGE_KEYS.job, latestJob)
    }
    if (handleTerminalJob(latestJob)) return
    schedulePoll()
  } catch (error) {
    if (unloaded || confirmingCancel) return
    pollFailures += 1
    if (pollFailures >= 5) {
      failureType.value = 'network'
      failureMessage.value =
        error?.message || '暂时无法查询任务，请稍后重新查询。'
      return
    }
    pollDelay = Math.min(10000, pollDelay * 2)
    schedulePoll()
  }
}

const scheduleResultRedirect = () => {
  clearTimeout(redirectTimer)
  redirectTimer = setTimeout(() => {
    if (confirmingCancel || unloaded) {
      return
    }
    uni.redirectTo({
      url: `/pages/result/result?mode=${mode.value}`,
    })
  }, 650)
}

const clearTimers = () => {
  clearTimeout(pollTimer)
  clearTimeout(redirectTimer)
}

const returnToEdit = () => {
  clearTimers()
  safeNavigateBack(`/pages/edit/edit?mode=${mode.value}`)
}

const retryGenerate = async () => {
  if (retrying.value) return

  if (failureType.value === 'network') {
    retrying.value = true
    failureType.value = ''
    failureMessage.value = ''
    pollFailures = 0
    pollDelay = 1200
    await pollJob()
    retrying.value = false
    return
  }

  const dishes = uni.getStorageSync(STORAGE_KEYS.dishes)
  const brief = uni.getStorageSync(STORAGE_KEYS.brief)
  const template = uni.getStorageSync(STORAGE_KEYS.template)
  const outputSize = uni.getStorageSync(STORAGE_KEYS.outputSize)
  if (!Array.isArray(dishes) || !dishes.length) {
    returnToEdit()
    return
  }

  retrying.value = true
  try {
    const nextTemplateId = getNextTemplateId(mode.value, template)
    uni.setStorageSync(STORAGE_KEYS.template, nextTemplateId)
    const shop = loadShopProfile()
    const nextJob = await createGenerationJob({
      mode: mode.value,
      dishes:
        dishes.length > 1 ? dishes.slice(1).concat(dishes[0]) : dishes,
      brief: {
        ...(brief || {}),
        shopName: shop.name,
        shopPhone: shop.phone,
      },
      template: nextTemplateId,
      outputSize,
      variant: Number(job.value?.variant || 0) + 1,
    })
    if (unloaded) return
    job.value = nextJob
    progress.value = Number(nextJob.progress || 0)
    failureMessage.value = ''
    failureType.value = ''
    pollFailures = 0
    pollDelay = 1200
    uni.setStorageSync(STORAGE_KEYS.job, nextJob)
    if (!handleTerminalJob(nextJob)) {
      schedulePoll()
    }
  } catch (error) {
    failureMessage.value = error?.message || '重新创建任务失败。'
  } finally {
    retrying.value = false
  }
}

const cancelGenerate = () => {
  if (previewMode) {
    safeNavigateBack(`/pages/edit/edit?mode=${mode.value}`)
    return
  }

  if (confirmingCancel) {
    return
  }

  confirmingCancel = true
  clearTimeout(redirectTimer)
  uni.showModal({
    title: '停止生成？',
    content: '当前进度不会保留，返回后可重新生成。',
    confirmText: '停止生成',
    confirmColor: '#f35b2a',
    success: ({ confirm }) => {
      if (confirm) {
        clearTimers()
        if (job.value?.jobId) {
          void cancelGenerationJob(job.value).catch(() => {})
        }
        safeNavigateBack(`/pages/edit/edit?mode=${mode.value}`)
        return
      }

      confirmingCancel = false
      if (progress.value === 100) {
        scheduleResultRedirect()
      }
    },
    fail: () => {
      confirmingCancel = false
      if (progress.value === 100) {
        scheduleResultRedirect()
      }
    },
  })
}
</script>

<style lang="scss" scoped>
.page {
  width: 100%;
  min-height: 100vh;
  padding:
    calc(var(--status-bar-height) + 40rpx)
    32rpx
    calc(env(safe-area-inset-bottom) + 52rpx);
  overflow-x: hidden;
  background: #fbf7f2;
}

.navbar,
.progress-meta,
.status-item,
.waiting-tip {
  display: flex;
  align-items: center;
}

.navbar {
  height: 80rpx;
  justify-content: space-between;
}

.navbar__back {
  display: flex;
  width: 80rpx;
  height: 80rpx;
  align-items: center;
  justify-content: center;
  color: #2a1b18;
  font-size: 42rpx;
  font-weight: 300;
  border: 2rpx solid #eaded7;
  border-radius: 50%;
  background: #fff;
}

.navbar__title {
  color: #2a1b18;
  font-size: 32rpx;
  font-weight: 750;
}

.navbar__spacer {
  width: 80rpx;
  text-align: right;
}

.steps {
  display: flex;
  margin: 36rpx 64rpx 40rpx;
  align-items: flex-start;
}

.step {
  display: flex;
  width: 112rpx;
  align-items: center;
  color: #f35b2a;
  font-size: 24rpx;
  text-align: center;
  flex-shrink: 0;
  flex-direction: column;
}

.step__dot {
  display: flex;
  width: 44rpx;
  height: 44rpx;
  margin-bottom: 12rpx;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 24rpx;
  font-weight: 700;
  border-radius: 50%;
  background: #f35b2a;
}

.steps__line {
  height: 2rpx;
  margin-top: 21rpx;
  background: #f35b2a;
  flex: 1;
}

.generate-card {
  position: relative;
  height: 648rpx;
  padding: 60rpx 40rpx 40rpx;
  overflow: hidden;
  text-align: center;
  border-radius: 52rpx;
  background: linear-gradient(110deg, #3c101a 0%, #6d1b21 88%);
}

.generate-card--failed {
  background: linear-gradient(110deg, #4f2222 0%, #7a342c 88%);
}

.generate-card__glow {
  position: absolute;
  border-radius: 50%;
  background: rgba(243, 91, 42, 0.12);
}

.generate-card__glow--one {
  top: -130rpx;
  right: -110rpx;
  width: 340rpx;
  height: 340rpx;
}

.generate-card__glow--two {
  bottom: -100rpx;
  left: -70rpx;
  width: 220rpx;
  height: 220rpx;
  background: rgba(255, 255, 255, 0.06);
}

.orbit {
  position: relative;
  width: 256rpx;
  height: 256rpx;
  margin: 0 auto;
}

.orbit__track {
  position: absolute;
  inset: 0;
  border: 3rpx dashed rgba(243, 91, 42, 0.7);
  border-radius: 50%;
  animation: spin 7s linear infinite;
}

.orbit__dot {
  position: absolute;
  z-index: 2;
  top: -7rpx;
  left: 116rpx;
  width: 24rpx;
  height: 24rpx;
  border: 6rpx solid #fff;
  border-radius: 50%;
  background: #f35b2a;
}

.orbit__center {
  position: absolute;
  inset: 30rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 12rpx solid #fff;
  border-radius: 50%;
  background: #f8f1ec;
  box-shadow: 0 18rpx 42rpx rgba(25, 5, 8, 0.3);
}

.orbit__logo {
  width: 132rpx;
  height: 132rpx;
  border-radius: 40rpx;
}

.generate-card__title,
.generate-card__desc {
  position: relative;
  display: block;
}

.generate-card__title {
  margin-top: 38rpx;
  color: #fff;
  font-size: 42rpx;
  font-weight: 760;
}

.generate-card__desc {
  margin-top: 12rpx;
  color: #ffdbd1;
  font-size: 24rpx;
}

.progress-track {
  position: relative;
  height: 14rpx;
  margin-top: 52rpx;
  overflow: hidden;
  border-radius: 8rpx;
  background: rgba(66, 14, 20, 0.8);
}

.progress-track__value {
  height: 100%;
  border-radius: 8rpx;
  background: #ff5b2a;
  transition: width 0.25s ease;
}

.progress-meta {
  position: relative;
  margin-top: 24rpx;
  justify-content: space-between;
  color: #ffd1c2;
  font-size: 24rpx;
}

.progress-meta__value {
  color: #fff;
  font-size: 26rpx;
  font-weight: 750;
}

.failure-card {
  margin-top: 40rpx;
  padding: 34rpx;
  border: 2rpx solid #f0d8cd;
  border-radius: 40rpx;
  background: #fff7f2;
}

.failure-card__title,
.failure-card__desc {
  display: block;
}

.failure-card__title {
  color: #4a2e24;
  font-size: 30rpx;
  font-weight: 750;
}

.failure-card__desc {
  margin-top: 12rpx;
  color: #8d6d60;
  font-size: 24rpx;
  line-height: 1.55;
}

.failure-card__actions {
  display: flex;
  margin-top: 28rpx;
  gap: 18rpx;
}

.failure-card__button {
  display: flex;
  height: 76rpx;
  align-items: center;
  justify-content: center;
  color: #7b4b3a;
  font-size: 24rpx;
  font-weight: 700;
  border: 2rpx solid #e8d7ce;
  border-radius: 38rpx;
  background: #fff;
  flex: 1;
}

.failure-card__button--primary {
  color: #fff;
  border-color: #f35b2a;
  background: #f35b2a;
}

.status-card {
  margin-top: 40rpx;
  padding: 30rpx;
  border: 2rpx solid #eaded7;
  border-radius: 44rpx;
  background: #fff;
  box-shadow: 0 16rpx 36rpx rgba(42, 27, 24, 0.06);
}

.status-card__title {
  color: #2a1b18;
  font-size: 32rpx;
  font-weight: 750;
}

.status-list {
  margin-top: 20rpx;
}

.status-item {
  min-height: 96rpx;
  border-top: 2rpx solid #f0e8e3;
}

.status-item:first-child {
  border-top: 0;
}

.status-item__icon {
  display: flex;
  width: 60rpx;
  height: 60rpx;
  align-items: center;
  justify-content: center;
  color: #8d7c74;
  font-size: 24rpx;
  border-radius: 50%;
  background: #f3ece8;
  flex-shrink: 0;
}

.status-item--done .status-item__icon {
  color: #fff;
  background: #2f805b;
}

.status-item--active .status-item__icon {
  background: #ffe5d8;
}

.status-item__pulse {
  width: 15rpx;
  height: 15rpx;
  border-radius: 50%;
  background: #f35b2a;
  box-shadow: 0 0 0 8rpx rgba(243, 91, 42, 0.13);
}

.status-item__copy {
  display: flex;
  min-width: 0;
  margin-left: 28rpx;
  flex: 1;
  flex-direction: column;
}

.status-item__title {
  color: #2a1b18;
  font-size: 24rpx;
  font-weight: 650;
}

.status-item__desc {
  margin-top: 7rpx;
  overflow: hidden;
  color: #8d7c74;
  font-size: 24rpx;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.status-item__state {
  color: #8d7c74;
  font-size: 24rpx;
}

.status-item--active .status-item__state {
  color: #f35b2a;
}

.status-item__state--done {
  color: #2f805b;
}

.waiting-tip {
  min-height: 144rpx;
  margin-top: 40rpx;
  padding: 30rpx 32rpx;
  border-radius: 40rpx;
  background: #f9eae4;
}

.waiting-tip__icon {
  display: flex;
  width: 84rpx;
  height: 84rpx;
  margin-right: 28rpx;
  align-items: center;
  justify-content: center;
  font-size: 38rpx;
  border-radius: 28rpx;
  background: #fff;
}

.waiting-tip__title,
.waiting-tip__desc {
  display: block;
}

.waiting-tip__title {
  color: #2a1b18;
  font-size: 26rpx;
  font-weight: 750;
}

.waiting-tip__desc {
  margin-top: 8rpx;
  color: #8d7c74;
  font-size: 24rpx;
}

.page-footer {
  display: block;
  margin-top: 50rpx;
  color: #8d7c74;
  font-size: 24rpx;
  text-align: center;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
