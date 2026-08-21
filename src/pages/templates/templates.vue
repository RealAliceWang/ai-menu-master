<template>
  <view class="page">
    <view class="navbar">
      <view class="navbar__back" @click="goBack">
        <up-icon name="arrow-left" size="19" color="#2a1b18" />
      </view>
      <text class="navbar__title">模板广场</text>
      <view class="navbar__back navbar__back--ghost"></view>
    </view>

    <view class="hero">
      <view class="hero__glow hero__glow--one"></view>
      <view class="hero__glow hero__glow--two"></view>
      <view class="hero__content">
        <text class="hero__eyebrow">DESIGN INSPIRATION</text>
        <text class="hero__title">找到适合你的餐饮风格</text>
        <text class="hero__desc">
          精选菜单、外卖主图与促销海报模板，持续更新
        </text>
        <view class="hero__stats">
          <view>
            <text class="hero__stat-value">{{ catalog.length }}</text>
            <text class="hero__stat-label">套精选模板</text>
          </view>
          <view class="hero__stat-divider"></view>
          <view>
            <text class="hero__stat-value">3</text>
            <text class="hero__stat-label">类创作场景</text>
          </view>
        </view>
      </view>
    </view>

    <scroll-view class="category-scroll" scroll-x :show-scrollbar="false">
      <view class="category-list">
        <view
          v-for="item in categories"
          :key="item.key"
          :class="[
            'category-chip',
            { 'category-chip--active': activeCategory === item.key },
          ]"
          @click="activeCategory = item.key"
        >
          <text>{{ item.label }}</text>
          <text class="category-chip__count">{{ item.count }}</text>
        </view>
      </view>
    </scroll-view>

    <view class="section-heading">
      <view>
        <text class="section-heading__title">{{ activeCategoryLabel }}</text>
        <text class="section-heading__desc">点击模板查看并用于创作</text>
      </view>
      <text class="section-heading__count">
        {{ filteredTemplates.length }} 款
      </text>
    </view>

    <view v-if="filteredTemplates.length" class="template-grid">
      <view
        v-for="item in filteredTemplates"
        :key="item.id"
        :class="[
          'template-card',
          { 'template-card--selected': selectedTemplate?.id === item.id },
        ]"
        @click="selectTemplate(item)"
      >
        <view :class="['template-preview', `template-preview--${item.tone}`]">
          <image
            class="template-preview__image"
            :src="item.cover"
            mode="aspectFill"
            :lazy-load="false"
          />
          <view class="template-preview__shade"></view>
          <view class="template-preview__top">
            <text class="template-preview__mode">{{ item.modeLabel }}</text>
            <text class="template-preview__badge">{{ item.badge }}</text>
          </view>

          <view class="template-preview__content">
            <template v-if="item.mode === 'menu'">
              <text class="template-preview__eyebrow">TODAY'S MENU</text>
              <text class="template-preview__headline">{{ item.name }}</text>
              <view class="template-preview__menu-line">
                <text>主厨推荐</text>
                <text>¥48</text>
              </view>
            </template>

            <template v-else-if="item.mode === 'takeaway'">
              <text class="template-preview__eyebrow">BEST SELLER</text>
              <text class="template-preview__headline">{{ item.name }}</text>
              <text class="template-preview__subtitle">现点现做 · 暖心送达</text>
              <text class="template-preview__price">到手价 ¥48</text>
            </template>

            <template v-else>
              <text class="template-preview__eyebrow">LIMITED OFFER</text>
              <text class="template-preview__headline">{{ item.name }}</text>
              <text class="template-preview__subtitle">限定美味 · 欢迎到店</text>
              <view class="template-preview__poster-meta">
                <text>08.18—08.31</text>
                <text>立即预约 →</text>
              </view>
            </template>
          </view>
        </view>

        <view class="template-card__info">
          <view class="template-card__copy">
            <text class="template-card__name">{{ item.name }}</text>
            <text class="template-card__desc">{{ item.description }}</text>
          </view>
          <view
            v-if="selectedTemplate?.id === item.id"
            class="template-card__check"
          >
            ✓
          </view>
        </view>
      </view>
    </view>

    <view v-else class="templates-empty">
      <empty-state
        scene="empty"
        title="这里还没有模板"
        description="换一个分类看看，或直接开始制作。"
        primary-label="开始制作"
        secondary-label="查看全部分类"
        @primary="startCreate"
        @secondary="showAllTemplates"
      />
    </view>

    <view v-if="selectedTemplate" class="bottom-action">
      <view class="bottom-action__copy">
        <text class="bottom-action__label">已选择</text>
        <text class="bottom-action__name">{{ selectedTemplate.name }}</text>
      </view>
      <view class="bottom-action__button" @click="useSelectedTemplate">
        使用此模板
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import EmptyState from '@/components/empty-state/empty-state.vue'
import {
  CREATION_MODES,
  DEFAULT_CREATION_MODE,
  STORAGE_KEYS,
  getDefaultOutputSize,
} from '@/utils/creationModes.js'
import { MODE_COVERS } from '@/utils/templateCovers.js'

const activeCategory = ref('all')
const selectedTemplate = ref(null)

const modeMeta = Object.freeze({
  menu: {
    label: '菜单',
    covers: MODE_COVERS.menu,
  },
  takeaway: {
    label: '外卖主图',
    covers: MODE_COVERS.takeaway,
  },
  poster: {
    label: '促销海报',
    covers: MODE_COVERS.poster,
  },
})

const catalog = Object.values(CREATION_MODES).flatMap((modeConfig) =>
  modeConfig.edit.templates.map((template, index) => ({
    ...template,
    mode: modeConfig.key,
    modeLabel: modeMeta[modeConfig.key].label,
    cover:
      modeMeta[modeConfig.key].covers[
        index % modeMeta[modeConfig.key].covers.length
      ],
  })),
)

const categories = computed(() => [
  { key: 'all', label: '全部模板', count: catalog.length },
  ...Object.keys(modeMeta).map((key) => ({
    key,
    label: modeMeta[key].label,
    count: catalog.filter((item) => item.mode === key).length,
  })),
])

const filteredTemplates = computed(() =>
  activeCategory.value === 'all'
    ? catalog
    : catalog.filter((item) => item.mode === activeCategory.value),
)

const activeCategoryLabel = computed(
  () =>
    categories.value.find((item) => item.key === activeCategory.value)?.label ||
    '全部模板',
)

onLoad((options) => {
  const requestedMode = options?.mode
  if (requestedMode && modeMeta[requestedMode]) {
    activeCategory.value = requestedMode
  }

  const storedTemplate = uni.getStorageSync(STORAGE_KEYS.template)
  const storedMode =
    uni.getStorageSync(STORAGE_KEYS.mode) || DEFAULT_CREATION_MODE
  selectedTemplate.value =
    catalog.find(
      (item) => item.id === storedTemplate && item.mode === storedMode,
    ) || null
})

const selectTemplate = (item) => {
  selectedTemplate.value = item
}

const useSelectedTemplate = () => {
  if (!selectedTemplate.value) return

  const { mode, id } = selectedTemplate.value
  const storedMode = uni.getStorageSync(STORAGE_KEYS.mode)
  if (storedMode && storedMode !== mode) {
    uni.setStorageSync(STORAGE_KEYS.brief, {})
  }
  uni.setStorageSync(STORAGE_KEYS.mode, mode)
  uni.setStorageSync(STORAGE_KEYS.template, id)
  uni.setStorageSync(STORAGE_KEYS.outputSize, getDefaultOutputSize(mode))
  uni.removeStorageSync(STORAGE_KEYS.job)
  uni.navigateTo({
    url: `/pages/upload/upload?mode=${mode}`,
  })
}

const goBack = () => {
  uni.navigateBack({
    fail: () => {
      uni.reLaunch({
        url: '/pages/index/index',
      })
    },
  })
}

const startCreate = () => {
  uni.navigateTo({
    url: '/pages/upload/upload?mode=menu',
  })
}

const showAllTemplates = () => {
  activeCategory.value = 'all'
}
</script>

<style lang="scss" scoped>
.page {
  width: 100%;
  min-height: 100vh;
  box-sizing: border-box;
  padding:
    calc(var(--status-bar-height) + 40rpx)
    32rpx
    calc(env(safe-area-inset-bottom) + 190rpx);
  overflow-x: hidden;
  background: #fbf7f2;
}

.navbar,
.section-heading,
.template-preview__top,
.template-card__info,
.bottom-action,
.hero__stats,
.template-preview__menu-line,
.template-preview__poster-meta {
  display: flex;
  align-items: center;
}

.navbar,
.section-heading,
.template-preview__top,
.template-card__info,
.bottom-action,
.template-preview__menu-line,
.template-preview__poster-meta {
  justify-content: space-between;
}

.navbar {
  height: 80rpx;
}

.navbar__back {
  display: flex;
  width: 80rpx;
  height: 80rpx;
  align-items: center;
  justify-content: center;
  border: 2rpx solid #eaded7;
  border-radius: 50%;
  background: #fff;
}

.navbar__back--ghost {
  border-color: transparent;
  background: transparent;
}

.navbar__title {
  color: #2a1b18;
  font-size: 32rpx;
  font-weight: 750;
}

.hero {
  position: relative;
  min-height: 360rpx;
  margin-top: 34rpx;
  padding: 38rpx 36rpx;
  overflow: hidden;
  border: 2rpx solid #f0d8c6;
  border-radius: 48rpx;
  background: linear-gradient(145deg, #fff8f0 0%, #ffe7d4 100%);
}

.hero__glow {
  position: absolute;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.7);
  filter: blur(2rpx);
}

.hero__glow--one {
  top: -86rpx;
  right: -52rpx;
  width: 280rpx;
  height: 280rpx;
}

.hero__glow--two {
  right: 148rpx;
  bottom: -120rpx;
  width: 220rpx;
  height: 220rpx;
  background: rgba(243, 91, 42, 0.1);
}

.hero__content {
  position: relative;
  z-index: 1;
}

.hero__eyebrow,
.hero__title,
.hero__desc,
.hero__stat-value,
.hero__stat-label,
.section-heading__title,
.section-heading__desc,
.template-preview__eyebrow,
.template-preview__headline,
.template-preview__subtitle,
.template-preview__price,
.template-card__name,
.template-card__desc,
.bottom-action__label,
.bottom-action__name {
  display: block;
}

.hero__eyebrow {
  color: #d75a32;
  font-size: 24rpx;
  font-weight: 750;
  letter-spacing: 3rpx;
}

.hero__title {
  max-width: 560rpx;
  margin-top: 20rpx;
  color: #3c241d;
  font-size: 46rpx;
  font-weight: 780;
  line-height: 1.28;
}

.hero__desc {
  max-width: 560rpx;
  margin-top: 14rpx;
  color: #8b6554;
  font-size: 24rpx;
  line-height: 1.55;
}

.hero__stats {
  margin-top: 34rpx;
}

.hero__stat-value {
  color: #d84f29;
  font-size: 30rpx;
  font-weight: 780;
}

.hero__stat-label {
  margin-top: 4rpx;
  color: #9b7463;
  font-size: 24rpx;
}

.hero__stat-divider {
  width: 2rpx;
  height: 54rpx;
  margin: 0 34rpx;
  background: rgba(198, 130, 95, 0.32);
}

.category-scroll {
  width: calc(100% + 32rpx);
  margin-top: 36rpx;
}

.category-list {
  display: inline-flex;
  padding-right: 32rpx;
  gap: 16rpx;
}

.category-chip {
  display: flex;
  height: 68rpx;
  padding: 0 24rpx;
  align-items: center;
  color: #806b62;
  font-size: 24rpx;
  border: 2rpx solid #eaded7;
  border-radius: 34rpx;
  background: #fff;
  white-space: nowrap;
}

.category-chip--active {
  color: #fff;
  border-color: #f35b2a;
  background: #f35b2a;
  box-shadow: 0 12rpx 24rpx rgba(243, 91, 42, 0.2);
}

.category-chip__count {
  margin-left: 10rpx;
  opacity: 0.72;
}

.section-heading {
  margin: 44rpx 4rpx 26rpx;
}

.section-heading__title {
  color: #2a1b18;
  font-size: 36rpx;
  font-weight: 760;
}

.section-heading__desc {
  margin-top: 5rpx;
  color: #8d7c74;
  font-size: 24rpx;
}

.section-heading__count {
  color: #d55a32;
  font-size: 24rpx;
}

.template-grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
}

.templates-empty {
  margin-top: 12rpx;
}

.template-card {
  width: 48.6%;
  margin-bottom: 24rpx;
  box-sizing: border-box;
  padding: 10rpx;
  border: 2rpx solid #eaded7;
  border-radius: 34rpx;
  background: #fff;
  box-shadow: 0 12rpx 28rpx rgba(74, 44, 33, 0.07);
  transition:
    border-color 0.2s ease,
    transform 0.2s ease;
}

.template-card--selected {
  border-color: #f35b2a;
  box-shadow:
    inset 0 0 0 2rpx #f35b2a,
    0 16rpx 30rpx rgba(243, 91, 42, 0.13);
  transform: translateY(-4rpx);
}

.template-preview {
  position: relative;
  height: 320rpx;
  overflow: hidden;
  border-radius: 26rpx;
  background: #e8d4c4;
}

.template-preview__image {
  display: block;
  width: 100%;
  height: 320rpx;
}

.template-preview__shade {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 100%;
}

.template-preview__shade {
  background: linear-gradient(
    180deg,
    rgba(42, 27, 24, 0) 0%,
    rgba(42, 27, 24, 0.06) 42%,
    rgba(24, 12, 8, 0.62) 100%
  );
}

.template-preview--warm-feast .template-preview__shade {
  background: linear-gradient(180deg, rgba(243, 91, 42, 0.08), rgba(72, 28, 16, 0.58));
}

.template-preview--oriental .template-preview__shade {
  background: linear-gradient(180deg, rgba(180, 92, 48, 0.08), rgba(62, 28, 18, 0.6));
}

.template-preview--minimal .template-preview__shade {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.08), rgba(48, 32, 24, 0.52));
}

.template-preview--sage .template-preview__shade {
  background: linear-gradient(180deg, rgba(90, 130, 72, 0.1), rgba(28, 42, 22, 0.58));
}

.template-preview--peach .template-preview__shade {
  background: linear-gradient(180deg, rgba(255, 140, 110, 0.12), rgba(78, 32, 28, 0.58));
}

.template-preview--cocoa .template-preview__shade {
  background: linear-gradient(180deg, rgba(140, 92, 58, 0.1), rgba(48, 28, 18, 0.6));
}

.template-preview--sunny .template-preview__shade {
  background: linear-gradient(180deg, rgba(255, 196, 72, 0.12), rgba(72, 42, 16, 0.56));
}

.template-preview__top {
  position: absolute;
  z-index: 2;
  top: 14rpx;
  right: 14rpx;
  left: 14rpx;
}

.template-preview__mode,
.template-preview__badge {
  padding: 8rpx 12rpx;
  font-size: 24rpx;
  font-weight: 650;
  border-radius: 20rpx;
  background: rgba(255, 252, 247, 0.9);
  backdrop-filter: blur(8rpx);
}

.template-preview__mode {
  color: #6d493b;
}

.template-preview__badge {
  color: #d74f28;
}

.template-preview__content {
  position: absolute;
  z-index: 2;
  right: 14rpx;
  bottom: 14rpx;
  left: 14rpx;
  padding: 12rpx 14rpx;
  border: 2rpx solid rgba(255, 255, 255, 0.55);
  border-radius: 20rpx;
  background: rgba(255, 251, 246, 0.72);
  box-shadow: 0 10rpx 22rpx rgba(83, 48, 33, 0.09);
}

.template-preview__eyebrow {
  color: #d65c36;
  font-size: 24rpx;
  font-weight: 750;
}

.template-preview__headline {
  margin-top: 6rpx;
  overflow: hidden;
  color: #3e271f;
  font-size: 28rpx;
  font-weight: 780;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.template-preview__subtitle {
  margin-top: 6rpx;
  overflow: hidden;
  color: #8f6959;
  font-size: 24rpx;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.template-preview__menu-line,
.template-preview__poster-meta {
  margin-top: 9rpx;
  color: #77584a;
  font-size: 24rpx;
}

.template-preview__price {
  margin-top: 8rpx;
  color: #d84f29;
  font-size: 24rpx;
  font-weight: 780;
}

.template-preview__poster-meta {
  color: #a0593e;
  font-weight: 650;
}

.template-card__info {
  min-height: 100rpx;
  padding: 18rpx 10rpx 10rpx;
}

.template-card__copy {
  min-width: 0;
}

.template-card__name {
  overflow: hidden;
  color: #2a1b18;
  font-size: 25rpx;
  font-weight: 750;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.template-card__desc {
  margin-top: 6rpx;
  overflow: hidden;
  color: #9b877d;
  font-size: 24rpx;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.template-card__check {
  display: flex;
  width: 42rpx;
  height: 42rpx;
  margin-left: 8rpx;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 24rpx;
  font-weight: 750;
  border-radius: 50%;
  background: #f35b2a;
  flex-shrink: 0;
}

.bottom-action {
  position: fixed;
  z-index: 20;
  right: 24rpx;
  bottom: calc(env(safe-area-inset-bottom) + 20rpx);
  left: 24rpx;
  min-height: 126rpx;
  padding: 20rpx 22rpx 20rpx 28rpx;
  border: 2rpx solid rgba(234, 222, 215, 0.9);
  border-radius: 40rpx;
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 20rpx 44rpx rgba(69, 40, 29, 0.14);
  backdrop-filter: blur(18rpx);
}

.bottom-action__label {
  color: #9d877d;
  font-size: 24rpx;
}

.bottom-action__name {
  margin-top: 4rpx;
  color: #2a1b18;
  font-size: 27rpx;
  font-weight: 750;
}

.bottom-action__button {
  display: flex;
  height: 82rpx;
  padding: 0 34rpx;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 24rpx;
  font-weight: 750;
  border-radius: 41rpx;
  background: #f35b2a;
  box-shadow: 0 12rpx 24rpx rgba(243, 91, 42, 0.22);
}
</style>
