<template>
  <view class="page">
    <view class="brand-bar" :style="navbarSafeStyle">
      <view class="brand">
        <image
          class="brand__logo"
          src="/static/brand-logo-v2.png"
          mode="aspectFill"
        />
        <view class="brand__copy">
          <text class="brand__name">AI菜单大师</text>
          <text class="brand__slogan">让好菜，更有价值</text>
        </view>
      </view>
      <view class="shop-entry" @click="openShop">
        <text>{{ shopReady ? shop.name : '设置店铺' }}</text>
      </view>
    </view>

    <view class="hero">
      <image class="hero__photo" :src="heroPhoto" mode="aspectFill" />
      <view class="hero__veil"></view>
      <view class="hero__glow"></view>
      <view class="hero__content">
        <view class="hero__eyebrow">
          <text>✦ AI 菜单设计师</text>
        </view>
        <text class="hero__kicker">MENU ATELIER</text>
        <text class="hero__title">拍几张菜品照</text>
        <text class="hero__title">生成专业品牌菜单</text>
        <view class="hero__rule"></view>
        <text class="hero__desc">智能识别 · 自动排版 · 高清出图</text>
        <view class="hero__meta">
          <text>3 分钟出图</text>
          <text>商用清晰</text>
        </view>
        <view class="hero__button" @click="openFeature('menu')">
          <text>立即生成菜单</text>
          <text class="hero__button-arrow">→</text>
        </view>
      </view>
      <view class="hero__gallery">
        <image class="hero__chip hero__chip--a" :src="heroChipA" mode="aspectFill" />
        <image class="hero__chip hero__chip--b" :src="heroChipB" mode="aspectFill" />
      </view>
    </view>

    <view class="section-heading">
      <view>
        <text class="section-heading__title">创作中心</text>
        <text class="section-heading__subtitle">为餐厅打造统一品牌视觉</text>
      </view>
      <text class="section-heading__quota" @click="openShop">
        {{ shopReady ? '店铺出图' : '先完善店铺 ›' }}
      </text>
    </view>

    <view class="feature-grid">
      <view
        v-for="item in features"
        :key="item.key"
        class="feature-card"
        @click="openFeature(item.key)"
      >
        <view class="feature-card__top">
          <view class="feature-card__icon-tile">
            <image
              class="feature-card__icon"
              :src="item.icon"
              mode="aspectFit"
            />
          </view>
          <view class="feature-card__arrow">
            <image
              src="/static/feature-arrow.svg"
              mode="aspectFit"
            />
          </view>
        </view>
        <text class="feature-card__title">{{ item.name }}</text>
        <text class="feature-card__desc">{{ item.description }}</text>
      </view>
    </view>

    <view v-if="draftResume" class="resume-card" @click="continueDraft">
      <view class="resume-card__icon">↻</view>
      <view class="resume-card__copy">
        <text class="resume-card__title">{{ draftResume.title }}</text>
        <text class="resume-card__desc">{{ draftResume.description }}</text>
      </view>
      <text class="resume-card__action">{{ draftResume.action }}</text>
    </view>

    <view class="shop-card" @click="openShop">
      <image
        v-if="shop.logoUrl"
        class="shop-card__logo"
        :src="shop.logoUrl"
        mode="aspectFill"
      />
      <view v-else class="shop-card__logo shop-card__logo--fallback">
        <up-icon name="camera" size="18" color="#831a29" />
      </view>
      <view class="shop-card__copy">
        <text class="shop-card__title">{{ shopReady ? shop.name : '完善店铺信息' }}</text>
        <text class="shop-card__desc">
          {{ shopReady ? shopPhoneLabel : '店名会印在生成的菜单和海报上' }}
        </text>
      </view>
      <text class="shop-card__action">{{ shopReady ? '编辑' : '去设置' }}</text>
    </view>

    <view class="brand-promise">
      <text class="brand-promise__title">
        专业出图 · 商用清晰 · 隐私保护
      </text>
      <text class="brand-promise__desc">从拍摄到专业设计，只需几分钟</text>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { getCapsuleSafeNavbarStyle } from '@/utils/capsuleLayout.js'
import { CREATION_MODES, STORAGE_KEYS } from '@/utils/creationModes.js'
import { clearCreationProgress, getDraftResume } from '@/utils/draftSession.js'
import {
  hasShopProfile,
  loadShopProfile,
} from '@/utils/shopProfile.js'
import coverHero from '@/static/covers/home-hero-food.jpg'
import coverMenu from '@/static/covers/result-menu-light.jpg'
import coverPoster from '@/static/covers/result-poster-light.jpg'

const featureIcons = {
  menu: '/static/feature-menu.svg',
  takeaway: '/static/feature-takeaway.svg',
  poster: '/static/feature-poster.svg',
  templates: '/static/feature-templates.svg',
}

const features = [
  ...Object.values(CREATION_MODES).map(({ key, name, home }) => ({
    key,
    name,
    description: home.description,
    icon: featureIcons[key],
  })),
  {
    key: 'templates',
    name: '模板广场',
    description: '精选餐饮设计灵感',
    icon: featureIcons.templates,
  },
]

const shop = ref(loadShopProfile())
const draftResume = ref(getDraftResume())
const shopReady = computed(() => hasShopProfile(shop.value))
const shopPhoneLabel = computed(() => shop.value.phone || '店名将出现在生成图上')
const navbarSafeStyle = computed(() => getCapsuleSafeNavbarStyle())
const heroPhoto = coverHero
const heroChipA = coverPoster
const heroChipB = coverMenu

onShow(() => {
  shop.value = loadShopProfile()
  draftResume.value = getDraftResume()
})

const openShop = () => {
  uni.navigateTo({
    url: '/pages/shop/shop',
  })
}

const continueDraft = () => {
  if (!draftResume.value?.url) return
  uni.navigateTo({
    url: draftResume.value.url,
  })
}

const openFeature = (key) => {
  if (key === 'templates') {
    uni.navigateTo({
      url: '/pages/templates/templates',
    })
    return
  }

  const job = uni.getStorageSync(STORAGE_KEYS.job)
  const storedMode = uni.getStorageSync(STORAGE_KEYS.mode) || key
  const dishes = uni.getStorageSync(STORAGE_KEYS.dishes)
  const inProgress = ['queued', 'generating', 'processing', 'pending'].includes(
    job?.status,
  )
  const sameModeDraft =
    storedMode === key && Array.isArray(dishes) && dishes.length

  if (inProgress) {
    uni.showModal({
      title: '有作品正在生成',
      content: '要先查看生成进度，还是开始新的创作？',
      confirmText: '查看进度',
      cancelText: '开始新的',
      success: ({ confirm }) => {
        if (!confirm) {
          clearCreationProgress()
        }
        uni.navigateTo({
          url: confirm
            ? `/pages/generating/generating?mode=${storedMode}`
            : `/pages/upload/upload?mode=${key}`,
        })
      },
    })
    return
  }

  if (sameModeDraft) {
    uni.showModal({
      title: '开始新作品？',
      content: '当前还有未完成的编辑内容，开始新的会覆盖上次进度。',
      confirmText: '开始新的',
      cancelText: '继续上次',
      success: ({ confirm }) => {
        if (confirm) {
          clearCreationProgress()
        }
        uni.navigateTo({
          url: confirm
            ? `/pages/upload/upload?mode=${key}`
            : `/pages/edit/edit?mode=${key}`,
        })
      },
    })
    return
  }

  uni.navigateTo({
    url: `/pages/upload/upload?mode=${key}`,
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
    calc(env(safe-area-inset-bottom) + 32rpx);
  overflow-x: hidden;
  background: #fbf7f2;
}

.brand-bar,
.brand,
.section-heading,
.feature-card__top,
.resume-card,
.shop-card {
  display: flex;
  align-items: center;
}

.brand-bar,
.section-heading,
.feature-card__top {
  justify-content: space-between;
}

.brand__logo {
  width: 72rpx;
  height: 72rpx;
  border-radius: 22rpx;
}

.brand__copy {
  display: flex;
  margin-left: 20rpx;
  flex-direction: column;
}

.brand__name {
  color: #2a1b18;
  font-size: 34rpx;
  font-weight: 750;
  line-height: 1.1;
}

.brand__slogan {
  margin-top: 6rpx;
  color: #8d7c74;
  font-size: 24rpx;
}

.shop-entry {
  max-width: 220rpx;
  flex-shrink: 0;
  padding: 13rpx 22rpx;
  overflow: hidden;
  color: #831a29;
  font-size: 24rpx;
  font-weight: 750;
  text-overflow: ellipsis;
  white-space: nowrap;
  border-radius: 26rpx;
  background: #fff0e6;
}

.hero {
  position: relative;
  height: 640rpx;
  margin-top: 36rpx;
  overflow: hidden;
  border: 2rpx solid rgba(255, 236, 214, 0.28);
  border-radius: 44rpx;
  background: #2a1210;
  box-shadow:
    0 28rpx 56rpx rgba(42, 18, 16, 0.18),
    inset 0 1rpx 0 rgba(255, 244, 230, 0.18);
}

.hero__photo {
  display: block;
  width: 100%;
  height: 640rpx;
}

.hero__veil,
.hero__glow,
.hero__content,
.hero__gallery {
  position: absolute;
}

.hero__veil {
  inset: 0;
  background:
    linear-gradient(
      112deg,
      rgba(22, 9, 8, 0.78) 0%,
      rgba(22, 9, 8, 0.42) 46%,
      rgba(22, 9, 8, 0.08) 100%
    ),
    linear-gradient(180deg, rgba(22, 9, 8, 0.08) 58%, rgba(22, 9, 8, 0.42) 100%);
}

.hero__glow {
  top: -80rpx;
  right: -40rpx;
  width: 280rpx;
  height: 280rpx;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 186, 122, 0.28) 0%, transparent 70%);
}

.hero__content {
  z-index: 2;
  top: 0;
  left: 0;
  right: 220rpx;
  bottom: 0;
  padding: 36rpx 32rpx 32rpx 36rpx;
}

.hero__eyebrow {
  display: inline-flex;
  padding: 8rpx 18rpx;
  color: #ffe7c8;
  font-size: 24rpx;
  letter-spacing: 1rpx;
  border: 1rpx solid rgba(255, 214, 168, 0.42);
  border-radius: 999rpx;
  background: rgba(255, 244, 230, 0.1);
}

.hero__kicker {
  display: block;
  margin-top: 22rpx;
  color: #f3c48a;
  font-size: 24rpx;
  font-weight: 700;
  letter-spacing: 4rpx;
}

.hero__title {
  display: block;
  color: #fffaf4;
  font-size: 46rpx;
  font-weight: 760;
  line-height: 1.22;
}

.hero__kicker + .hero__title {
  margin-top: 10rpx;
}

.hero__rule {
  width: 72rpx;
  height: 4rpx;
  margin: 18rpx 0 16rpx;
  border-radius: 4rpx;
  background: linear-gradient(90deg, #f3c48a 0%, rgba(243, 196, 138, 0) 100%);
}

.hero__desc {
  display: block;
  color: #f6e0cc;
  font-size: 24rpx;
}

.hero__meta {
  display: flex;
  margin-top: 16rpx;
  gap: 12rpx;
}

.hero__meta text {
  padding: 6rpx 14rpx;
  color: #fff6ea;
  font-size: 24rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.12);
}

.hero__button {
  display: flex;
  width: 292rpx;
  height: 84rpx;
  margin-top: 28rpx;
  align-items: center;
  justify-content: center;
  gap: 10rpx;
  color: #3a1c12;
  font-size: 26rpx;
  font-weight: 750;
  border-radius: 999rpx;
  background: linear-gradient(180deg, #fff4e4 0%, #f3c48a 100%);
  box-shadow: 0 14rpx 28rpx rgba(28, 10, 8, 0.28);
}

.hero__button-arrow {
  font-size: 28rpx;
}

.hero__gallery {
  z-index: 2;
  right: 24rpx;
  bottom: 36rpx;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.hero__chip {
  display: block;
  width: 168rpx;
  height: 168rpx;
  border: 6rpx solid rgba(255, 248, 238, 0.92);
  border-radius: 36rpx;
  box-shadow: 0 16rpx 32rpx rgba(20, 8, 6, 0.28);
}

.hero__chip--a {
  transform: rotate(8deg);
}

.hero__chip--b {
  width: 148rpx;
  height: 148rpx;
  margin-top: -36rpx;
  margin-right: 24rpx;
  transform: rotate(-7deg);
}

.section-heading {
  margin: 62rpx 4rpx 36rpx;
}

.section-heading__title,
.section-heading__subtitle {
  display: block;
}

.section-heading__title {
  color: #2a1b18;
  font-size: 42rpx;
  font-weight: 760;
}

.section-heading__subtitle {
  margin-top: 5rpx;
  color: #8d7c74;
  font-size: 24rpx;
}

.section-heading__quota {
  padding: 14rpx 24rpx;
  color: #f35b2a;
  font-size: 24rpx;
  border-radius: 28rpx;
  background: #fff0e6;
}

.feature-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 32rpx 30rpx;
}

.feature-card {
  height: 256rpx;
  padding: 26rpx;
  overflow: hidden;
  border: 2rpx solid #eaded7;
  border-radius: 40rpx;
  background: #fff;
  box-shadow: 0 12rpx 28rpx rgba(42, 27, 24, 0.07);
}

.feature-card__icon-tile {
  display: flex;
  width: 92rpx;
  height: 92rpx;
  align-items: center;
  justify-content: center;
  border: 1rpx solid rgba(255, 255, 255, 0.95);
  border-radius: 30rpx;
  background: linear-gradient(145deg, #fff9f5 0%, #ffece4 100%);
  box-shadow:
    inset 0 2rpx 0 rgba(255, 255, 255, 0.9),
    0 8rpx 18rpx rgba(131, 26, 41, 0.07);
}

.feature-card__icon {
  width: 60rpx;
  height: 60rpx;
}

.feature-card__arrow {
  display: flex;
  width: 48rpx;
  height: 48rpx;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #fff4ed;
}

.feature-card__arrow image {
  width: 24rpx;
  height: 24rpx;
}

.feature-card__title,
.feature-card__desc {
  display: block;
}

.feature-card__title {
  margin-top: 16rpx;
  color: #2a1b18;
  font-size: 30rpx;
  font-weight: 750;
}

.feature-card__desc {
  margin-top: 10rpx;
  overflow: hidden;
  color: #8d7c74;
  font-size: 24rpx;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.resume-card,
.shop-card {
  min-height: 152rpx;
  margin-top: 28rpx;
  padding: 24rpx 28rpx;
  border: 2rpx solid #eaded7;
  border-radius: 40rpx;
  background: #fff;
}

.resume-card {
  border-color: #f3ddcd;
  background: #fff7f0;
}

.resume-card__icon,
.shop-card__logo {
  display: flex;
  width: 88rpx;
  height: 88rpx;
  align-items: center;
  justify-content: center;
  border-radius: 28rpx;
  flex-shrink: 0;
}

.resume-card__icon {
  color: #f35b2a;
  font-size: 36rpx;
  font-weight: 700;
  background: #fff;
}

.shop-card__logo--fallback {
  color: #831a29;
  font-size: 34rpx;
  font-weight: 760;
  background: #fff0e6;
}

.resume-card__copy,
.shop-card__copy {
  min-width: 0;
  margin: 0 20rpx;
  flex: 1;
}

.resume-card__title,
.shop-card__title,
.resume-card__desc,
.shop-card__desc {
  display: block;
}

.resume-card__title,
.shop-card__title {
  overflow: hidden;
  color: #2a1b18;
  font-size: 28rpx;
  font-weight: 750;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.resume-card__desc,
.shop-card__desc {
  margin-top: 8rpx;
  overflow: hidden;
  color: #8d7c74;
  font-size: 24rpx;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.resume-card__action,
.shop-card__action {
  color: #f35b2a;
  font-size: 24rpx;
  font-weight: 650;
  flex-shrink: 0;
}

.brand-promise {
  display: flex;
  min-height: 132rpx;
  margin-top: 36rpx;
  padding: 28rpx 40rpx;
  justify-content: center;
  border-radius: 36rpx;
  background: #f9eae4;
  flex-direction: column;
}

.brand-promise__title,
.brand-promise__desc {
  display: block;
}

.brand-promise__title {
  color: #831a29;
  font-size: 26rpx;
  font-weight: 650;
}

.brand-promise__desc {
  margin-top: 10rpx;
  color: #8d7c74;
  font-size: 24rpx;
}
</style>
