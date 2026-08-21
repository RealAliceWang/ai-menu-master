<template>
  <view class="page">
    <view class="navbar">
      <view class="navbar__back" @click="goBack">
        <image src="/static/back-arrow.svg" mode="aspectFit" />
      </view>
      <text class="navbar__title">店铺信息</text>
      <view class="navbar__back navbar__back--ghost"></view>
    </view>

    <view class="intro">
      <text class="intro__eyebrow">BRAND IDENTITY</text>
      <text class="intro__title">让每张设计图都带上你的店</text>
      <text class="intro__desc">店名会出现在菜单、外卖主图和促销海报上</text>
    </view>

    <view class="profile-card">
      <view class="logo-row" @click="chooseLogo">
        <image
          v-if="form.logoUrl"
          class="logo-row__image"
          :src="form.logoUrl"
          mode="aspectFill"
        />
        <view v-else class="logo-row__placeholder">
          <up-icon name="camera" size="22" color="#831a29" />
        </view>
        <view class="logo-row__copy">
          <text class="logo-row__title">店铺标识</text>
          <text class="logo-row__desc">建议上传清晰的方形 Logo，选填</text>
        </view>
        <text class="logo-row__action">{{ form.logoUrl ? '更换' : '上传' }}</text>
      </view>

      <view class="field">
        <text class="field__label">
          店铺名称
          <text class="field__required">必填</text>
        </text>
        <input
          class="field__input"
          maxlength="16"
          placeholder="例如：巷口小馆"
          :value="form.name"
          @input="onNameInput"
        />
        <text class="field__hint">{{ form.name.length }}/16 字</text>
      </view>

      <view class="field">
        <text class="field__label">联系电话</text>
        <input
          class="field__input"
          type="number"
          maxlength="20"
          placeholder="选填，方便顾客联系"
          :value="form.phone"
          @input="onPhoneInput"
        />
      </view>
    </view>

    <view class="preview-card">
      <text class="preview-card__label">出图预览</text>
      <view class="preview-card__art">
        <image
          v-if="form.logoUrl"
          class="preview-card__logo"
          :src="form.logoUrl"
          mode="aspectFill"
        />
        <view class="preview-card__copy">
          <text class="preview-card__name">{{ previewName }}</text>
          <text class="preview-card__phone">
            {{ form.phone || '电话将显示在店铺卡片上' }}
          </text>
        </view>
      </view>
    </view>

    <view class="bottom-bar">
      <view class="bottom-bar__button" @click="saveProfile">
        <text>保存店铺信息</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onLoad, onUnload } from '@dcloudio/uni-app'
import { safeNavigateBack } from '@/utils/navigation.js'
import {
  getShopDisplayName,
  loadShopProfile,
  saveShopProfile,
} from '@/utils/shopProfile.js'

const form = ref(loadShopProfile())
const didLeave = ref(false)

const previewName = computed(() => getShopDisplayName(form.value))

onLoad(() => {
  form.value = loadShopProfile()
})

onUnload(() => {
  persistIfNamed()
})

const onNameInput = (event) => {
  form.value.name = String(event.detail?.value || '').slice(0, 16)
}

const onPhoneInput = (event) => {
  form.value.phone = String(event.detail?.value || '').slice(0, 20)
}

const persistIfNamed = () => {
  const name = String(form.value.name || '').trim()
  if (!name) {
    return false
  }

  saveShopProfile({
    ...form.value,
    name,
    phone: String(form.value.phone || '').trim(),
  })
  return true
}

const leavePage = () => {
  if (didLeave.value) {
    return
  }
  didLeave.value = true
  safeNavigateBack()
}

const goBack = () => {
  persistIfNamed()
  leavePage()
}

const chooseLogo = () => {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: ({ tempFilePaths }) => {
      form.value.logoUrl = tempFilePaths[0] || ''
    },
  })
}

const saveProfile = () => {
  if (!persistIfNamed()) {
    uni.showToast({
      title: '请先填写店铺名称',
      icon: 'none',
    })
    return
  }

  uni.showToast({
    title: '店铺信息已保存',
    icon: 'success',
  })
  setTimeout(leavePage, 400)
}
</script>

<style lang="scss" scoped>
.page {
  width: 100%;
  min-height: 100vh;
  padding:
    calc(var(--status-bar-height) + 40rpx)
    32rpx
    calc(env(safe-area-inset-bottom) + 200rpx);
  background: #fbf7f2;
}

.navbar,
.logo-row,
.preview-card__art {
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
  border: 2rpx solid #eaded7;
  border-radius: 50%;
  background: #fff;
}

.navbar__back--ghost {
  border-color: transparent;
  background: transparent;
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

.bottom-bar {
  position: fixed;
  z-index: 20;
  right: 24rpx;
  bottom: calc(env(safe-area-inset-bottom) + 20rpx);
  left: 24rpx;
}

.bottom-bar__button {
  display: flex;
  height: 96rpx;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 30rpx;
  font-weight: 750;
  border-radius: 48rpx;
  background: #f35b2a;
  box-shadow: 0 16rpx 32rpx rgba(243, 91, 42, 0.22);
}

.intro {
  margin-top: 36rpx;
  padding: 36rpx 32rpx;
  border-radius: 40rpx;
  background: #f9eae4;
}

.intro__eyebrow,
.intro__title,
.intro__desc {
  display: block;
}

.intro__eyebrow {
  color: #f35b2a;
  font-size: 24rpx;
  font-weight: 750;
  letter-spacing: 2rpx;
}

.intro__title {
  margin-top: 16rpx;
  color: #2a1b18;
  font-size: 40rpx;
  font-weight: 760;
}

.intro__desc {
  margin-top: 12rpx;
  color: #8d7c74;
  font-size: 24rpx;
}

.profile-card,
.preview-card {
  margin-top: 28rpx;
  padding: 32rpx;
  border: 2rpx solid #eaded7;
  border-radius: 40rpx;
  background: #fff;
  box-shadow: 0 12rpx 28rpx rgba(42, 27, 24, 0.06);
}

.logo-row__image,
.logo-row__placeholder {
  width: 112rpx;
  height: 112rpx;
  border-radius: 32rpx;
  flex-shrink: 0;
}

.logo-row__placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #831a29;
  font-size: 40rpx;
  font-weight: 760;
  background: #fff0e6;
}

.logo-row__copy {
  min-width: 0;
  margin-left: 24rpx;
  flex: 1;
}

.logo-row__title,
.logo-row__desc {
  display: block;
}

.logo-row__title {
  color: #2a1b18;
  font-size: 28rpx;
  font-weight: 750;
}

.logo-row__desc {
  margin-top: 8rpx;
  color: #8d7c74;
  font-size: 24rpx;
}

.logo-row__action {
  color: #f35b2a;
  font-size: 24rpx;
  font-weight: 650;
}

.field {
  margin-top: 32rpx;
}

.field__label {
  color: #8d7c74;
  font-size: 24rpx;
}

.field__required {
  margin-left: 8rpx;
  color: #f35b2a;
}

.field__input {
  height: 88rpx;
  margin-top: 12rpx;
  padding: 0 24rpx;
  color: #2a1b18;
  font-size: 28rpx;
  border: 2rpx solid #eaded7;
  border-radius: 24rpx;
  background: #fef9f5;
}

.field__hint {
  display: block;
  margin-top: 10rpx;
  color: #8d7c74;
  font-size: 24rpx;
  text-align: right;
}

.preview-card__label {
  color: #8d7c74;
  font-size: 24rpx;
}

.preview-card__art {
  min-height: 128rpx;
  margin-top: 20rpx;
  padding: 20rpx 24rpx;
  gap: 20rpx;
  border-radius: 28rpx;
  background: #fff7f0;
}

.preview-card__logo {
  width: 72rpx;
  height: 72rpx;
  border-radius: 20rpx;
}

.preview-card__copy {
  margin-left: 0;
}

.preview-card__name,
.preview-card__phone {
  display: block;
}

.preview-card__name {
  color: #2a1b18;
  font-size: 30rpx;
  font-weight: 750;
}

.preview-card__phone {
  margin-top: 8rpx;
  color: #8d7c74;
  font-size: 24rpx;
}
</style>
