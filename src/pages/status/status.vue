<template>
  <view class="page">
    <view class="navbar" :style="navbarSafeStyle">
      <view class="navbar__back" @click="goBack">
        <image src="/static/back-arrow.svg" mode="aspectFit" />
      </view>
      <text class="navbar__title">{{ config.navTitle }}</text>
      <view class="navbar__spacer"></view>
    </view>

    <empty-state
      class="stage"
      :scene="config.scene"
      :title="config.title"
      :description="config.description"
      :primary-label="config.primaryLabel"
      :secondary-label="config.secondaryLabel"
      @primary="onPrimary"
      @secondary="onSecondary"
    />
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import EmptyState from '@/components/empty-state/empty-state.vue'
import { getCapsuleSafeNavbarStyle } from '@/utils/capsuleLayout.js'

// Three empty-state variants: offline, no content, and page not found.
const STATUS_CONFIG = Object.freeze({
  offline: {
    key: 'offline',
    scene: 'offline',
    navTitle: '网络异常',
    title: '网络走丢了',
    description: '请检查 Wi-Fi 或蜂窝网络后重试。',
    primaryLabel: '重新连接',
    secondaryLabel: '返回首页',
  },
  empty: {
    key: 'empty',
    scene: 'empty',
    navTitle: '暂无内容',
    title: '还没有作品',
    description: '拍几张菜品照，就能生成第一份菜单。',
    primaryLabel: '开始制作',
    secondaryLabel: '去模板广场看看',
  },
  missing: {
    key: 'missing',
    scene: 'missing',
    navTitle: '页面不存在',
    title: '页面找不到了',
    description: '链接可能已失效，回首页继续创作即可。',
    primaryLabel: '回到首页',
    secondaryLabel: '返回上一页',
  },
})

const type = ref('empty')
const navbarSafeStyle = computed(() => getCapsuleSafeNavbarStyle())
const config = computed(
  () => STATUS_CONFIG[type.value] || STATUS_CONFIG.empty,
)

onLoad((options) => {
  const nextType = String(options?.type || 'empty')
  type.value = STATUS_CONFIG[nextType] ? nextType : 'missing'
})

const goHome = () => {
  uni.reLaunch({
    url: '/pages/index/index',
  })
}

const goBack = () => {
  const pages = getCurrentPages()
  if (pages.length > 1) {
    uni.navigateBack()
    return
  }
  goHome()
}

const onPrimary = () => {
  if (type.value === 'offline') {
    uni.showToast({
      title: '正在重新连接',
      icon: 'none',
    })
    setTimeout(goBack, 400)
    return
  }
  if (type.value === 'empty') {
    uni.reLaunch({
      url: '/pages/upload/upload?mode=menu',
    })
    return
  }
  goHome()
}

const onSecondary = () => {
  if (type.value === 'empty') {
    uni.navigateTo({
      url: '/pages/templates/templates',
    })
    return
  }
  if (type.value === 'missing') {
    goBack()
    return
  }
  goHome()
}
</script>

<style lang="scss" scoped>
.page {
  display: flex;
  min-height: 100vh;
  padding:
    calc(var(--status-bar-height) + 24rpx)
    32rpx
    calc(env(safe-area-inset-bottom) + 32rpx);
  flex-direction: column;
  background: #fbf7f2;
}

.navbar,
.navbar__back {
  display: flex;
  align-items: center;
}

.navbar {
  justify-content: space-between;
}

.navbar__back,
.navbar__spacer {
  width: 80rpx;
  height: 64rpx;
}

.navbar__back {
  justify-content: flex-start;
}

.navbar__back image {
  width: 40rpx;
  height: 40rpx;
}

.navbar__title {
  color: #2a1b18;
  font-size: 32rpx;
  font-weight: 750;
}

.stage {
  flex: 1;
}
</style>
