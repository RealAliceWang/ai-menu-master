<template>
  <view class="page">
    <view class="navbar" :style="navbarSafeStyle">
      <view class="navbar__back" @click="goBackToEdit">
        <image src="/static/back-arrow.svg" mode="aspectFit" />
      </view>
      <text class="navbar__title">{{ modeConfig.name }}结果</text>
      <view class="navbar__home" @click="goHome">
        <up-icon name="home" size="20" color="#2a1b18" />
      </view>
    </view>

    <template v-if="hasCompletedResult">
      <view class="success-card">
        <view class="success-card__icon">✓</view>
        <view>
          <text class="success-card__title">{{ config.title }}</text>
          <text class="success-card__desc">{{ config.description }}</text>
        </view>
      </view>

      <view class="result-shell">
      <image
        v-if="hasRenderedResult"
        class="rendered-artwork"
        :src="posterImage"
        mode="aspectFill"
        :style="artworkStyle"
        @click="previewResult"
      />

      <view
        v-else-if="mode === 'menu'"
        :class="[
          'artwork',
          'menu-artwork',
          `poster--${selectedTemplateTone}`,
          { 'artwork--landscape': isLandscape },
        ]"
        :style="artworkStyle"
        @click="previewResult"
      >
        <view class="poster__hero">
          <image class="poster__image" :src="posterImage" mode="aspectFill" />
          <view class="poster__shade"></view>
          <view class="poster__brand">
            <view v-if="shop.logoUrl" class="poster__brand-mark">
              <image :src="shop.logoUrl" mode="aspectFill" />
            </view>
            <text>{{ shopBrandName }}</text>
            <text class="poster__edition">{{ config.edition }}</text>
          </view>
          <view class="poster__hero-copy">
            <text class="poster__eyebrow">{{ config.eyebrow }}</text>
            <text class="poster__headline">{{ posterHeadline }}</text>
            <text class="poster__subtitle">{{ posterSubtitle }}</text>
            <view class="poster__accent"></view>
            <text class="poster__story">窗边暖光 · 一桌热气 · 好好吃饭</text>
          </view>
        </view>

        <view class="poster__menu">
          <view class="poster__menu-heading">
            <view>
              <text class="poster__menu-kicker">WARM TABLE STORY</text>
              <text class="poster__menu-title">{{ config.brandSubtitle }}</text>
            </view>
            <text class="poster__menu-number">{{ menuDishCountLabel }}</text>
          </view>
          <view
            v-if="primaryDish.id"
            class="poster-dish poster-dish--featured"
          >
            <view class="poster-dish__crown">
              <image src="/static/crown.svg" mode="aspectFit" />
            </view>
            <view class="poster-dish__copy">
              <text class="poster-dish__name">{{ primaryDish.name }}</text>
              <text class="poster-dish__desc">
                {{ primaryDish.description }}
              </text>
            </view>
            <text class="poster-dish__price">¥{{ primaryDish.price }}</text>
          </view>
          <view class="poster-dish-grid">
            <view
              v-for="dish in remainingPosterDishes"
              :key="dish.id"
              class="poster-dish"
            >
              <view class="poster-dish__copy">
                <text class="poster-dish__name">{{ dish.name }}</text>
                <text class="poster-dish__desc">{{ dish.description }}</text>
              </view>
              <text class="poster-dish__price">¥{{ dish.price }}</text>
            </view>
          </view>
          <view class="poster__footer">
            <text>GOOD FOOD · GOOD MOOD</text>
            <text>NO. 2026</text>
          </view>
        </view>
        <view class="artwork-qr">
          <image src="/static/miniprogram-qr.png" mode="aspectFit" />
          <text>扫码打开</text>
        </view>
      </view>

      <view
        v-else-if="mode === 'takeaway'"
        :class="[
          'artwork',
          'takeaway-artwork',
          `poster--${selectedTemplateTone}`,
          { 'artwork--landscape': isLandscape },
        ]"
        :style="artworkStyle"
        @click="previewResult"
      >
        <image
          class="takeaway-artwork__image"
          :src="posterImage"
          mode="aspectFill"
        />
        <view class="takeaway-artwork__shade"></view>
        <view class="takeaway-artwork__brand">
          <image
            v-if="shop.logoUrl"
            :src="shop.logoUrl"
            mode="aspectFill"
          />
          <text class="takeaway-artwork__brand-name">{{ shopBrandName }}</text>
          <text class="takeaway-artwork__platform">外卖平台主图</text>
        </view>
        <view class="takeaway-artwork__content">
          <text class="takeaway-artwork__badge">BEST SELLER · 人气单品</text>
          <text class="takeaway-artwork__headline">{{ posterHeadline }}</text>
          <text class="takeaway-artwork__subtitle">{{ posterSubtitle }}</text>
          <text class="takeaway-artwork__scene">窗边暖光里，刚送到的这一口正冒着热气</text>
        </view>
        <view class="takeaway-artwork__product">
          <view>
            <text class="takeaway-artwork__name">{{ primaryDish.name }}</text>
            <text class="takeaway-artwork__desc">
              {{ primaryDish.description }}
            </text>
          </view>
          <view class="takeaway-artwork__price">
            <text>到手价</text>
            <text>¥{{ primaryDish.price }}</text>
          </view>
        </view>
        <view class="artwork-qr">
          <image src="/static/miniprogram-qr.png" mode="aspectFit" />
          <text>扫码打开</text>
        </view>
      </view>

      <view
        v-else
        :class="[
          'artwork',
          'promo-artwork',
          `poster--${selectedTemplateTone}`,
          { 'artwork--landscape': isLandscape },
        ]"
        :style="artworkStyle"
        @click="previewResult"
      >
        <image
          class="promo-artwork__image"
          :src="posterImage"
          mode="aspectFill"
        />
        <view class="promo-artwork__shade"></view>
        <view class="promo-artwork__brand">
          <image
            v-if="shop.logoUrl"
            :src="shop.logoUrl"
            mode="aspectFill"
          />
          <text>{{ shopBrandName }} · 限时活动</text>
        </view>
        <view class="promo-artwork__copy">
          <text class="promo-artwork__eyebrow">SUNSET GATHERING · LIMITED OFFER</text>
          <text class="promo-artwork__headline">{{ posterHeadline }}</text>
          <text class="promo-artwork__subtitle">{{ posterSubtitle }}</text>
          <view class="promo-artwork__divider"></view>
          <text class="promo-artwork__story">日落以后，和喜欢的人一起碰杯</text>
          <text class="promo-artwork__dish">{{ primaryDish.name }}</text>
          <text class="promo-artwork__price">活动价 ¥{{ primaryDish.price }}</text>
          <view class="promo-artwork__tags">
            <text
              v-for="dish in remainingPosterDishes"
              :key="dish.id"
            >
              {{ dish.name }}
            </text>
          </view>
        </view>
        <view class="promo-artwork__stamp">
          <text>限时</text>
          <text>特惠</text>
        </view>
        <view class="artwork-qr artwork-qr--left">
          <image src="/static/miniprogram-qr.png" mode="aspectFit" />
          <text>扫码打开</text>
        </view>
      </view>

      <view class="result-shell__meta">
        <text class="result-shell__quality">高清生成</text>
        <text>{{ outputSize.label }} · {{ resultResolution }}</text>
      </view>
      </view>

      <view class="action-grid">
        <view class="action-card action-card--save" @click="saveResult">
          <view class="action-card__icon">
            <up-icon name="download" size="22" color="#ffffff" />
          </view>
          <view class="action-card__copy">
            <text class="action-card__title">保存图片</text>
            <text class="action-card__desc">保存到手机相册</text>
          </view>
        </view>

        <view class="action-card action-card--share" @click="shareWithQrCard">
          <view class="action-card__icon">
            <image
              class="action-card__icon-image"
              src="/static/share-arrow.svg"
              mode="aspectFit"
            />
          </view>
          <view class="action-card__copy">
            <text class="action-card__title">分享海报</text>
            <text class="action-card__desc">带小程序码，可发微信</text>
          </view>
        </view>
      </view>

      <view class="regenerate-card">
        <view class="regenerate-card__copy">
          <text class="regenerate-card__title">还要调整内容？</text>
          <text class="regenerate-card__desc">
            {{ config.regenerateDescription }}
          </text>
        </view>
        <view class="regenerate-card__actions">
          <text class="regenerate-card__edit" @click="goBackToEdit">返回编辑</text>
          <view class="regenerate-card__button" @click="regenerate">
            {{ regenerating ? '生成中...' : '换一版' }}
          </view>
        </view>
      </view>
    </template>

    <view v-else class="result-empty">
      <empty-state
        scene="empty"
        title="还没有作品"
        description="先完成识图和排版，再回来查看。"
        primary-label="返回继续制作"
        secondary-label="回到首页"
        @primary="returnToCreation"
        @secondary="goHome"
      />
    </view>

    <view class="brand-footer">
      <image src="/static/brand-logo-v2.png" mode="aspectFill" />
      <text>AI菜单大师 · 让每道菜都更有食欲</text>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onLoad, onShareAppMessage, onShow } from '@dcloudio/uni-app'
import EmptyState from '@/components/empty-state/empty-state.vue'
import {
  createGenerationJob,
  createShareCard,
  downloadGeneratedFile,
  getGenerationJob,
} from '@/services/api.js'
import {
  DEFAULT_CREATION_MODE,
  STORAGE_KEYS,
  getDefaultOutputSize,
  getCreationModeConfig,
  getNextTemplateId,
  isValidOutputSizeSelection,
} from '@/utils/creationModes.js'
import { getCapsuleSafeNavbarStyle } from '@/utils/capsuleLayout.js'
import { getArtworkBrandName, loadShopProfile } from '@/utils/shopProfile.js'
import { SCENE_COVERS } from '@/utils/templateCovers.js'

const job = ref({})
const dishes = ref([])
const mode = ref(DEFAULT_CREATION_MODE)
const creativeBrief = ref({})
const selectedTemplate = ref('')
const outputSize = ref(getDefaultOutputSize(DEFAULT_CREATION_MODE))
const saving = ref(false)
const sharing = ref(false)
const regenerating = ref(false)
const shop = ref(loadShopProfile())
const uniPlatform = uni.getSystemInfoSync().uniPlatform
const LIGHT_SCENE_IMAGE_BY_MODE = Object.freeze({
  menu: SCENE_COVERS.menu,
  takeaway: SCENE_COVERS.takeaway,
  poster: SCENE_COVERS.poster,
})

const modeConfig = computed(() => getCreationModeConfig(mode.value))
const config = computed(() => modeConfig.value.result)
const selectedTemplateTone = computed(
  () =>
    modeConfig.value.edit.templates.find(
      (item) => item.id === selectedTemplate.value,
    )?.tone || 'warm-feast',
)
const posterDishes = computed(() => {
  if (mode.value === 'menu') {
    return dishes.value.slice(0, 3)
  }
  return dishes.value.slice(0, mode.value === 'takeaway' ? 1 : 3)
})
const primaryDish = computed(() => posterDishes.value[0] || {})
const remainingPosterDishes = computed(() => posterDishes.value.slice(1))
const menuDishCountLabel = computed(
  () => `精选 · ${String(posterDishes.value.length).padStart(2, '0')} 道`,
)
const posterHeadline = computed(
  () => creativeBrief.value.headline || config.value.defaultHeadline,
)
const posterSubtitle = computed(
  () => creativeBrief.value.subtitle || config.value.defaultSubtitle,
)
const shopBrandName = computed(() => getArtworkBrandName(shop.value))
const navbarSafeStyle = computed(() => getCapsuleSafeNavbarStyle())
const hasRenderedResult = computed(
  () => job.value.resultType === 'rendered' && Boolean(job.value.resultUrl),
)
const hasCompletedResult = computed(
  () =>
    job.value.status === 'completed' &&
    Boolean(job.value.resultUrl || job.value.resultFileId),
)
const posterImage = computed(() => {
  return (
    String(job.value.resultUrl || '') ||
    LIGHT_SCENE_IMAGE_BY_MODE[mode.value]
  )
})
const resultResolution = computed(
  () => `${outputSize.value.width} × ${outputSize.value.height} px`,
)
const isLandscape = computed(
  () => Number(outputSize.value.width) > Number(outputSize.value.height),
)
const artworkStyle = computed(() => {
  const width = Math.max(1, Number(outputSize.value.width))
  const height = Math.max(1, Number(outputSize.value.height))
  const previewHeight = Math.min(1200, Math.max(360, (654 * height) / width))

  return {
    height: `${previewHeight}rpx`,
  }
})

onLoad((options) => {
  const storedMode = uni.getStorageSync(STORAGE_KEYS.mode)
  const storedJob = uni.getStorageSync(STORAGE_KEYS.job)
  const storedDishes = uni.getStorageSync(STORAGE_KEYS.dishes)
  const storedBrief = uni.getStorageSync(STORAGE_KEYS.brief)
  const storedTemplate = uni.getStorageSync(STORAGE_KEYS.template)
  const storedOutputSize = uni.getStorageSync(STORAGE_KEYS.outputSize)

  mode.value = getCreationModeConfig(options?.mode || storedMode).key
  job.value =
    storedJob?.resultUrl || storedJob?.resultFileId ? storedJob : {}
  dishes.value =
    Array.isArray(storedDishes) && storedDishes.length
      ? storedDishes
      : []
  creativeBrief.value = storedBrief || {}
  selectedTemplate.value =
    storedTemplate || modeConfig.value.edit.defaultTemplate
  outputSize.value = isValidOutputSizeSelection(storedOutputSize)
    ? { ...storedOutputSize }
    : getDefaultOutputSize(mode.value)
  uni.setStorageSync(STORAGE_KEYS.mode, mode.value)
})

const refreshCloudResult = async () => {
  if (job.value.jobRecordFileId && job.value.resultFileId) {
    const latestJob = await getGenerationJob(job.value)
    job.value = latestJob
    uni.setStorageSync(STORAGE_KEYS.job, latestJob)
  }
}

onShow(() => {
  shop.value = loadShopProfile()
  void refreshCloudResult().catch(() => {})
})

onShareAppMessage(() => ({
  title: config.value.shareTitle,
  path: '/pages/index/index',
  imageUrl: posterImage.value,
}))

const previewResult = async () => {
  await refreshCloudResult().catch(() => {})
  uni.previewImage({
    current: posterImage.value,
    urls: [posterImage.value],
  })
}

const saveWebResult = async () => {
  if (typeof document === 'undefined') {
    await previewResult()
    return
  }
  const response = await fetch(posterImage.value)
  if (!response.ok) {
    throw new Error(`图片下载失败（${response.status}）`)
  }
  const objectUrl = URL.createObjectURL(await response.blob())
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = `ai-menu-${Date.now()}.png`
  link.rel = 'noopener'
  link.click()
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
}

const saveResult = () => {
  if (saving.value || !hasCompletedResult.value) {
    return
  }

  saving.value = true
  if (uniPlatform === 'web') {
    saveWebResult()
      .catch((error) => {
        uni.showToast({
          title: error?.message || '图片下载失败',
          icon: 'none',
        })
      })
      .finally(() => {
        saving.value = false
      })
    return
  }

  uni.showLoading({
    title: '正在保存',
    mask: true,
  })
  refreshCloudResult()
    .then(() => downloadGeneratedFile(job.value))
    .then((tempFilePath) => {
      uni.saveImageToPhotosAlbum({
        filePath: tempFilePath,
        success: () => {
          uni.hideLoading()
          saving.value = false
          uni.showToast({
            title: '已保存到相册',
            icon: 'success',
          })
        },
        fail: finishSaveWithError,
      })
    })
    .catch(finishSaveWithError)
}

const finishSaveWithError = (error) => {
  uni.hideLoading()
  saving.value = false
  const message = String(error?.errMsg || error?.message || '')
  let title = '保存失败，请稍后重试'
  if (/auth|permission|authorize|deny/i.test(message)) {
    title = '保存失败，请检查相册权限'
  } else if (/download|下载|statusCode|fail/i.test(message)) {
    title = '图片下载失败，请重试'
  }
  uni.showToast({
    title,
    icon: 'none',
  })
}

const saveShareCardToAlbum = (filePath) => {
  uni.saveImageToPhotosAlbum({
    filePath,
    success: () => {
      uni.showToast({
        title: '已保存，可发到微信',
        icon: 'success',
      })
    },
    fail: finishSaveWithError,
  })
}

const shareWithQrCard = async () => {
  if (sharing.value || !hasCompletedResult.value) return

  if (uniPlatform === 'web') {
    uni.setClipboardData({
      data: posterImage.value,
      success: () => {
        uni.showToast({
          title: '图片链接已复制',
          icon: 'none',
        })
      },
    })
    return
  }

  sharing.value = true
  uni.showLoading({
    title: '生成分享图',
    mask: true,
  })
  try {
    await refreshCloudResult().catch(() => {})
    const card = await createShareCard(job.value)
    const tempFilePath = await downloadGeneratedFile({
      resultUrl: card.url,
    })
    uni.hideLoading()
    sharing.value = false
    uni.showModal({
      title: '分享图已生成',
      content: '图上带小程序码。可保存后发到微信，或先预览再长按转发。',
      confirmText: '保存到相册',
      cancelText: '先预览',
      success: ({ confirm }) => {
        if (confirm) {
          saveShareCardToAlbum(tempFilePath)
          return
        }
        uni.previewImage({
          current: tempFilePath,
          urls: [tempFilePath],
        })
      },
    })
  } catch (error) {
    uni.hideLoading()
    sharing.value = false
    const code = error?.code || ''
    const message = String(error?.message || error?.errMsg || '')
    uni.showModal({
      title: '暂时无法生成小程序码',
      content:
        code === 'WXACODE_UNAVAILABLE' || /wxacode|小程序码|openapi/i.test(message)
          ? '小程序未发布或未开通生成小程序码权限。可先保存作品图发到微信；发布体验版后即可生成带码分享图。'
          : message || '分享图生成失败，可先保存作品图。',
      confirmText: '保存作品图',
      cancelText: '知道了',
      success: ({ confirm }) => {
        if (confirm) saveResult()
      },
    })
  }
}

const regenerate = async () => {
  if (regenerating.value || !dishes.value.length) return

  regenerating.value = true
  try {
    const nextTemplateId = getNextTemplateId(mode.value, selectedTemplate.value)
    const nextDishes =
      dishes.value.length > 1
        ? dishes.value.slice(1).concat(dishes.value[0])
        : dishes.value
    selectedTemplate.value = nextTemplateId
    uni.setStorageSync(STORAGE_KEYS.template, nextTemplateId)
    const nextJob = await createGenerationJob({
      mode: mode.value,
      dishes: nextDishes,
      brief: {
        ...creativeBrief.value,
        shopName: shop.value.name,
        shopPhone: shop.value.phone,
      },
      template: nextTemplateId,
      outputSize: outputSize.value,
      variant: Number(job.value.variant || 0) + 1,
    })
    uni.setStorageSync(STORAGE_KEYS.job, nextJob)
    uni.redirectTo({
      url: `/pages/generating/generating?mode=${mode.value}`,
      fail: () => {
        regenerating.value = false
      },
    })
  } catch (error) {
    regenerating.value = false
    uni.showToast({
      title: error?.message || '重新生成失败',
      icon: 'none',
      duration: 3000,
    })
  }
}

const goHome = () => {
  uni.reLaunch({
    url: '/pages/index/index',
  })
}

const goBackToEdit = () => {
  if (!dishes.value.length) {
    returnToCreation()
    return
  }

  const pages = getCurrentPages()
  const previous = pages[pages.length - 2]
  if (previous?.route === 'pages/edit/edit') {
    uni.navigateBack()
    return
  }

  uni.redirectTo({
    url: `/pages/edit/edit?mode=${mode.value}`,
  })
}

const returnToCreation = () => {
  const targetPage = dishes.value.length ? 'edit' : 'upload'
  uni.redirectTo({
    url: `/pages/${targetPage}/${targetPage}?mode=${mode.value}`,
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
    calc(env(safe-area-inset-bottom) + 44rpx);
  overflow-x: hidden;
  background: #fbf7f2;
}

.navbar,
.success-card,
.action-card,
.brand-footer,
.poster__brand,
.poster-dish,
.poster__footer,
.result-shell__meta {
  display: flex;
  align-items: center;
}

.navbar,
.poster__footer,
.result-shell__meta {
  justify-content: space-between;
}

.navbar {
  height: 80rpx;
}

.navbar__back,
.navbar__home {
  display: flex;
  width: 80rpx;
  height: 80rpx;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border: 2rpx solid #eaded7;
  border-radius: 50%;
  background: #fff;
}

.navbar__back image {
  width: 40rpx;
  height: 40rpx;
}

.navbar__title {
  flex: 1;
  min-width: 0;
  padding: 0 12rpx;
  overflow: hidden;
  color: #2a1b18;
  font-size: 32rpx;
  font-weight: 750;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.navbar__logo {
  width: 72rpx;
  height: 72rpx;
  border-radius: 22rpx;
}

.success-card {
  min-height: 128rpx;
  margin-top: 34rpx;
  padding: 24rpx 28rpx;
  border: 2rpx solid #f3ddcd;
  border-radius: 40rpx;
  background: #fff2e7;
}

.success-card__icon {
  display: flex;
  width: 80rpx;
  height: 80rpx;
  margin-right: 28rpx;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 34rpx;
  border-radius: 50%;
  background: #e8643a;
}

.success-card__title,
.success-card__desc {
  display: block;
}

.success-card__title {
  color: #2a1b18;
  font-size: 30rpx;
  font-weight: 750;
}

.success-card__desc {
  margin-top: 8rpx;
  color: #8d7c74;
  font-size: 24rpx;
}

.result-empty {
  margin-top: 34rpx;
}

.result-shell {
  margin-top: 32rpx;
  padding: 18rpx 18rpx 0;
  overflow: hidden;
  border: 2rpx solid #f0dfd1;
  border-radius: 48rpx;
  background: #fff;
  box-shadow: 0 24rpx 52rpx rgba(116, 67, 43, 0.11);
}

.artwork {
  position: relative;
  width: 100%;
  overflow: hidden;
  border-radius: 36rpx;
  background: #fff;
}

.artwork-qr {
  position: absolute;
  z-index: 4;
  right: 20rpx;
  bottom: 20rpx;
  display: flex;
  width: 148rpx;
  padding: 10rpx 10rpx 8rpx;
  align-items: center;
  border-radius: 20rpx;
  background: #fffdf8;
  box-shadow: 0 8rpx 20rpx rgba(63, 38, 30, 0.16);
  flex-direction: column;
}

.artwork-qr--left {
  right: auto;
  left: 20rpx;
}

.artwork-qr image {
  width: 120rpx;
  height: 120rpx;
}

.artwork-qr text {
  margin-top: 4rpx;
  color: #6b4a3f;
  font-size: 24rpx;
  font-weight: 700;
}

.rendered-artwork {
  display: block;
  width: 100%;
  border-radius: 36rpx;
  background: #fff8f0;
}

.menu-artwork {
  display: block;
}

.poster__hero {
  position: relative;
  height: 414rpx;
  overflow: hidden;
}

.poster__image,
.poster__shade {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.poster__shade {
  background: linear-gradient(
    180deg,
    rgba(255, 251, 245, 0.08) 0%,
    rgba(255, 248, 238, 0.04) 52%,
    rgba(255, 244, 230, 0.82) 100%
  );
}

.poster--oriental .poster__shade {
  background: linear-gradient(
    180deg,
    rgba(248, 249, 235, 0.08),
    rgba(244, 238, 216, 0.82)
  );
}

.poster--minimal .poster__shade {
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.06),
    rgba(255, 250, 244, 0.88)
  );
}

.poster--sage .poster__shade {
  background: linear-gradient(
    180deg,
    rgba(247, 251, 238, 0.04),
    rgba(231, 242, 218, 0.88)
  );
}

.poster--peach .poster__shade {
  background: linear-gradient(
    180deg,
    rgba(255, 247, 241, 0.04),
    rgba(255, 224, 210, 0.88)
  );
}

.poster--cocoa .poster__shade {
  background: linear-gradient(
    180deg,
    rgba(255, 250, 244, 0.04),
    rgba(235, 218, 201, 0.9)
  );
}

.poster--sunny .poster__shade {
  background: linear-gradient(
    180deg,
    rgba(255, 253, 234, 0.04),
    rgba(255, 239, 182, 0.88)
  );
}

.poster__brand {
  position: absolute;
  z-index: 2;
  top: 32rpx;
  right: 32rpx;
  left: 32rpx;
  padding: 12rpx 16rpx;
  color: #4a2e24;
  font-size: 24rpx;
  font-weight: 750;
  border: 2rpx solid rgba(233, 210, 192, 0.78);
  border-radius: 24rpx;
  background: rgba(255, 252, 247, 0.88);
  backdrop-filter: blur(12rpx);
}

.poster__brand-mark {
  width: 68rpx;
  height: 68rpx;
  margin-right: 16rpx;
  padding: 8rpx;
  border-radius: 20rpx;
  background: #fff;
}

.poster__brand-mark image {
  width: 100%;
  height: 100%;
  border-radius: 14rpx;
}

.poster__edition {
  margin-left: auto;
  color: #b85c3a;
  font-size: 24rpx;
  font-weight: 650;
}

.poster__hero-copy {
  position: absolute;
  z-index: 2;
  right: 36rpx;
  bottom: 24rpx;
  left: 36rpx;
  padding: 24rpx 26rpx 20rpx;
  border: 2rpx solid rgba(255, 255, 255, 0.72);
  border-radius: 30rpx;
  background: rgba(255, 249, 240, 0.9);
  box-shadow: 0 14rpx 32rpx rgba(94, 50, 31, 0.12);
  backdrop-filter: blur(16rpx);
}

.poster__eyebrow,
.poster__headline,
.poster__subtitle {
  display: block;
}

.poster__eyebrow {
  color: #d95a31;
  font-size: 24rpx;
  font-weight: 650;
}

.poster__headline {
  margin-top: 12rpx;
  color: #3f261e;
  font-size: 52rpx;
  font-weight: 760;
}

.poster__subtitle {
  margin-top: 8rpx;
  color: #7f5c4c;
  font-size: 28rpx;
}

.poster__accent {
  width: 92rpx;
  height: 6rpx;
  margin-top: 18rpx;
  border-radius: 4rpx;
  background: #e8643a;
}

.poster__story {
  display: block;
  margin-top: 12rpx;
  color: #a26e57;
  font-size: 24rpx;
  letter-spacing: 1rpx;
}

.poster__menu {
  height: calc(100% - 414rpx);
  padding: 26rpx 20rpx 24rpx;
  overflow: hidden;
  background:
    radial-gradient(circle at 92% 8%, rgba(245, 184, 139, 0.18), transparent 28%),
    #fffaf4;
}

.poster__menu-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  padding: 0 8rpx;
  gap: 16rpx;
}

.poster__menu-heading > view {
  min-width: 0;
}

.poster__menu-kicker,
.poster__menu-title {
  display: block;
}

.poster__menu-kicker {
  color: #cf7650;
  font-size: 24rpx;
  font-weight: 650;
  letter-spacing: 2rpx;
}

.poster__menu-title {
  margin-top: 6rpx;
  color: #4a2e24;
  font-size: 28rpx;
  font-weight: 760;
}

.poster__menu-number {
  color: #a47c69;
  font-size: 24rpx;
  white-space: nowrap;
  flex-shrink: 0;
}

.poster-dish {
  display: flex;
  min-width: 0;
  align-items: center;
  min-height: 104rpx;
  padding: 18rpx 16rpx;
  border-bottom: 2rpx solid #eaded7;
}

.poster-dish--featured {
  margin-top: 18rpx;
  border: 2rpx solid rgba(232, 100, 58, 0.38);
  border-radius: 24rpx;
  background: #fff3e8;
  box-shadow: 0 8rpx 20rpx rgba(147, 87, 58, 0.08);
}

.poster-dish__crown {
  display: flex;
  width: 52rpx;
  height: 52rpx;
  margin-right: 16rpx;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #d85b35;
}

.poster-dish__crown image {
  width: 32rpx;
  height: 32rpx;
}

.poster-dish__copy {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
}

.poster-dish__name {
  color: #2a1b18;
  font-size: 24rpx;
  font-weight: 750;
}

.poster-dish__desc {
  margin-top: 8rpx;
  overflow: hidden;
  color: #8d7c74;
  font-size: 24rpx;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.poster-dish__price {
  margin-left: 20rpx;
  color: #df5d35;
  font-size: 24rpx;
  font-weight: 760;
  white-space: nowrap;
  flex-shrink: 0;
}

.poster__footer {
  display: flex;
  padding: 34rpx 16rpx 10rpx;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  color: #9b4d35;
  font-size: 24rpx;
  font-weight: 650;
}

.poster__footer text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.poster__footer text:last-child {
  color: #8d7c74;
  flex-shrink: 0;
}

.menu-artwork.artwork--landscape {
  display: grid;
  grid-template-columns: 44% 56%;
}

.menu-artwork.artwork--landscape .poster__hero {
  height: 100%;
}

.menu-artwork.artwork--landscape .poster__menu {
  height: 100%;
  padding: 24rpx;
}

.menu-artwork.artwork--landscape .poster__brand {
  right: 20rpx;
  left: 20rpx;
}

.menu-artwork.artwork--landscape .poster__edition {
  display: none;
}

.menu-artwork.artwork--landscape .poster__hero-copy {
  bottom: 28rpx;
  left: 24rpx;
}

.menu-artwork.artwork--landscape .poster__headline {
  font-size: 42rpx;
}

.menu-artwork.artwork--landscape .poster-dish {
  min-height: 74rpx;
  padding: 10rpx 8rpx;
}

.menu-artwork.artwork--landscape .poster-dish--featured {
  margin-top: 10rpx;
}

.menu-artwork.artwork--landscape .poster-dish__desc,
.menu-artwork.artwork--landscape .poster__footer {
  display: none;
}

.takeaway-artwork {
  color: #3e261e;
  background:
    radial-gradient(circle at 18% 14%, rgba(255, 221, 188, 0.5), transparent 31%),
    #fff8f0;
}

.takeaway-artwork__image,
.takeaway-artwork__shade,
.promo-artwork__image,
.promo-artwork__shade {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.takeaway-artwork__shade {
  background:
    linear-gradient(
      90deg,
      #fff9f2 0%,
      rgba(255, 249, 242, 0.98) 36%,
      rgba(255, 249, 242, 0.18) 68%,
      rgba(255, 249, 242, 0) 100%
    ),
    linear-gradient(0deg, rgba(255, 245, 234, 0.8), transparent 36%);
}

.takeaway-artwork.poster--minimal .takeaway-artwork__shade {
  background:
    linear-gradient(90deg, #fffefa 0%, rgba(255, 254, 250, 0.96) 38%, transparent 76%),
    linear-gradient(0deg, rgba(247, 242, 235, 0.78), transparent 38%);
}

.takeaway-artwork.poster--oriental .takeaway-artwork__shade {
  background:
    linear-gradient(90deg, #fff8ed 0%, rgba(255, 244, 229, 0.96) 38%, transparent 76%),
    linear-gradient(0deg, rgba(245, 228, 207, 0.76), transparent 38%);
}

.takeaway-artwork.poster--sage .takeaway-artwork__shade {
  background:
    linear-gradient(90deg, #f7faef 0%, rgba(240, 247, 226, 0.96) 38%, transparent 76%),
    linear-gradient(0deg, rgba(221, 236, 205, 0.76), transparent 38%);
}

.takeaway-artwork.poster--peach .takeaway-artwork__shade {
  background:
    linear-gradient(90deg, #fff7f1 0%, rgba(255, 232, 221, 0.96) 38%, transparent 76%),
    linear-gradient(0deg, rgba(255, 216, 199, 0.76), transparent 38%);
}

.takeaway-artwork.poster--sunny .takeaway-artwork__shade {
  background:
    linear-gradient(90deg, #fffbea 0%, rgba(255, 243, 198, 0.96) 38%, transparent 76%),
    linear-gradient(0deg, rgba(255, 231, 153, 0.74), transparent 38%);
}

.takeaway-artwork__image {
  inset: auto -8% 0 auto;
  width: 78%;
  height: 84%;
  border-top-left-radius: 50%;
  border-bottom-left-radius: 24%;
}

.takeaway-artwork__brand,
.promo-artwork__brand {
  position: absolute;
  z-index: 2;
  top: 28rpx;
  right: 28rpx;
  left: 28rpx;
  display: flex;
  align-items: center;
  color: #4a2e24;
  font-size: 24rpx;
  font-weight: 750;
}

.takeaway-artwork__brand image,
.promo-artwork__brand image {
  width: 58rpx;
  height: 58rpx;
  margin-right: 14rpx;
  border: 7rpx solid rgba(255, 255, 255, 0.94);
  border-radius: 18rpx;
  box-shadow: 0 8rpx 18rpx rgba(102, 57, 35, 0.1);
}

.takeaway-artwork__platform {
  margin-left: auto;
  padding: 9rpx 13rpx;
  overflow: hidden;
  color: #bb5c38;
  font-size: 24rpx;
  text-overflow: ellipsis;
  white-space: nowrap;
  border: 2rpx solid #f0d9c7;
  border-radius: 22rpx;
  background: rgba(255, 251, 246, 0.88);
  flex-shrink: 0;
}

.takeaway-artwork__brand-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.takeaway-artwork__content {
  position: absolute;
  z-index: 2;
  top: 27%;
  left: 36rpx;
  width: 48%;
}

.takeaway-artwork__badge {
  display: inline-flex;
  max-width: 100%;
  box-sizing: border-box;
  padding: 9rpx 14rpx;
  overflow: hidden;
  color: #c14f2c;
  font-size: 24rpx;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
  border-radius: 24rpx;
  background: #ffe4d2;
}

.takeaway-artwork__headline,
.takeaway-artwork__subtitle,
.takeaway-artwork__name,
.takeaway-artwork__desc,
.takeaway-artwork__price text {
  display: block;
}

.takeaway-artwork__headline {
  margin-top: 22rpx;
  color: #40271f;
  font-size: 54rpx;
  font-weight: 780;
  line-height: 1.15;
}

.takeaway-artwork__subtitle {
  margin-top: 14rpx;
  color: #9b6049;
  font-size: 28rpx;
}

.takeaway-artwork__scene {
  display: block;
  margin-top: 18rpx;
  color: #ad7f6b;
  font-size: 24rpx;
  line-height: 1.6;
}

.takeaway-artwork__product {
  position: absolute;
  z-index: 2;
  right: 28rpx;
  bottom: 28rpx;
  left: 28rpx;
  display: flex;
  min-height: 124rpx;
  padding: 22rpx 24rpx;
  align-items: center;
  justify-content: space-between;
  color: #3e261e;
  border: 2rpx solid rgba(237, 211, 192, 0.9);
  border-radius: 28rpx;
  background: rgba(255, 252, 247, 0.92);
  box-shadow: 0 16rpx 34rpx rgba(113, 67, 42, 0.14);
  backdrop-filter: blur(16rpx);
}

.takeaway-artwork__product > view:first-child {
  min-width: 0;
  flex: 1;
}

.takeaway-artwork__name {
  font-size: 28rpx;
  font-weight: 750;
}

.takeaway-artwork__desc {
  max-width: 370rpx;
  margin-top: 8rpx;
  overflow: hidden;
  color: #9a7160;
  font-size: 24rpx;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.takeaway-artwork__price {
  margin-left: 20rpx;
  padding: 12rpx 18rpx;
  text-align: center;
  border-radius: 24rpx;
  color: #bf4d2b;
  background: #ffe0ce;
  flex-shrink: 0;
}

.takeaway-artwork__price text:first-child {
  font-size: 24rpx;
}

.takeaway-artwork__price text:last-child {
  margin-top: 4rpx;
  font-size: 34rpx;
  font-weight: 780;
}

.takeaway-artwork.artwork--landscape .takeaway-artwork__content {
  top: 30%;
  width: 52%;
}

.takeaway-artwork.artwork--landscape .takeaway-artwork__headline {
  font-size: 44rpx;
}

.takeaway-artwork.artwork--landscape .takeaway-artwork__product {
  right: 24rpx;
  bottom: 24rpx;
  left: 52%;
}

.promo-artwork {
  color: #42271f;
  background:
    radial-gradient(circle at 82% 12%, rgba(255, 211, 174, 0.42), transparent 31%),
    #fff7ed;
}

.promo-artwork__image {
  top: auto;
  bottom: 0;
  height: 61%;
  object-position: center;
  border-radius: 48% 48% 0 0;
}

.promo-artwork__shade {
  background:
    linear-gradient(
      180deg,
      #fff8ef 0%,
      rgba(255, 248, 239, 0.98) 31%,
      rgba(255, 248, 239, 0.44) 49%,
      rgba(255, 248, 239, 0.04) 74%
    ),
    linear-gradient(0deg, rgba(115, 56, 37, 0.18), transparent 28%);
}

.promo-artwork.poster--minimal .promo-artwork__shade {
  background:
    linear-gradient(180deg, #fffefa 0%, rgba(255, 253, 248, 0.97) 33%, transparent 76%),
    linear-gradient(0deg, rgba(100, 75, 58, 0.12), transparent 28%);
}

.promo-artwork.poster--oriental .promo-artwork__shade {
  background:
    linear-gradient(180deg, #fff8eb 0%, rgba(253, 242, 221, 0.97) 33%, transparent 76%),
    linear-gradient(0deg, rgba(125, 63, 38, 0.16), transparent 28%);
}

.promo-artwork.poster--sage .promo-artwork__shade {
  background:
    linear-gradient(180deg, #f7faef 0%, rgba(237, 245, 224, 0.97) 33%, transparent 76%),
    linear-gradient(0deg, rgba(74, 96, 61, 0.14), transparent 28%);
}

.promo-artwork.poster--peach .promo-artwork__shade {
  background:
    linear-gradient(180deg, #fff5ef 0%, rgba(255, 229, 217, 0.97) 33%, transparent 76%),
    linear-gradient(0deg, rgba(134, 61, 42, 0.14), transparent 28%);
}

.promo-artwork.poster--cocoa .promo-artwork__shade {
  background:
    linear-gradient(180deg, #fff9f2 0%, rgba(239, 222, 205, 0.97) 33%, transparent 76%),
    linear-gradient(0deg, rgba(91, 61, 43, 0.16), transparent 28%);
}

.promo-artwork__copy {
  position: absolute;
  z-index: 2;
  top: 15%;
  right: 42rpx;
  left: 42rpx;
  width: auto;
  min-width: 0;
}

.promo-artwork__eyebrow,
.promo-artwork__headline,
.promo-artwork__subtitle,
.promo-artwork__dish,
.promo-artwork__price {
  display: block;
}

.promo-artwork__eyebrow {
  overflow: hidden;
  color: #d3633e;
  font-size: 24rpx;
  font-weight: 750;
  text-overflow: ellipsis;
  white-space: nowrap;
  letter-spacing: 4rpx;
}

.promo-artwork__headline {
  margin-top: 18rpx;
  color: #7f2f26;
  font-size: 62rpx;
  font-weight: 800;
  line-height: 1.1;
}

.promo-artwork__subtitle {
  margin-top: 12rpx;
  overflow: hidden;
  color: #9b5d48;
  font-size: 28rpx;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.promo-artwork__divider {
  width: 110rpx;
  height: 8rpx;
  margin: 20rpx 0;
  border-radius: 4rpx;
  background: #e56a40;
}

.promo-artwork__story {
  display: block;
  margin-bottom: 12rpx;
  color: #b2735c;
  font-size: 24rpx;
}

.promo-artwork__dish {
  color: #4b2d24;
  font-size: 26rpx;
  font-weight: 750;
}

.promo-artwork__price {
  margin-top: 10rpx;
  color: #d95730;
  font-size: 34rpx;
  font-weight: 780;
}

.promo-artwork__tags {
  display: flex;
  margin-top: 24rpx;
  flex-wrap: wrap;
  gap: 10rpx;
}

.promo-artwork__tags text {
  max-width: 100%;
  box-sizing: border-box;
  padding: 9rpx 15rpx;
  overflow: hidden;
  color: #8e513d;
  font-size: 24rpx;
  text-overflow: ellipsis;
  white-space: nowrap;
  border: 2rpx solid rgba(225, 177, 145, 0.52);
  border-radius: 20rpx;
  background: rgba(255, 249, 241, 0.76);
}

.promo-artwork__stamp {
  position: absolute;
  z-index: 2;
  right: 34rpx;
  bottom: 40rpx;
  display: flex;
  width: 122rpx;
  height: 122rpx;
  align-items: center;
  justify-content: center;
  color: #bd492d;
  font-size: 25rpx;
  font-weight: 800;
  border: 8rpx solid rgba(255, 255, 255, 0.86);
  border-radius: 50%;
  background: #ffe2c8;
  box-shadow: 0 12rpx 26rpx rgba(112, 59, 38, 0.16);
  transform: rotate(-9deg);
  flex-direction: column;
}

.promo-artwork.artwork--landscape .promo-artwork__copy {
  top: 23%;
  width: 55%;
}

.promo-artwork.artwork--landscape .promo-artwork__headline {
  font-size: 48rpx;
}

.promo-artwork.artwork--landscape .promo-artwork__stamp {
  right: 42rpx;
  bottom: 32rpx;
}

.result-shell__meta {
  height: 80rpx;
  color: #8d7c74;
  font-size: 24rpx;
}

.result-shell__quality {
  color: #2f805b;
  font-weight: 650;
}

.action-grid {
  display: grid;
  margin-top: 46rpx;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 30rpx;
}

.action-card {
  height: 156rpx;
  padding: 0 28rpx;
  text-align: left;
  border-radius: 40rpx;
}

.action-card::after {
  border: 0;
}

.action-card--save {
  color: #fff;
  background: #f35b2a;
}

.action-card--share {
  color: #2a1b18;
  border: 2rpx solid #eaded7;
  background: #fff;
}

.action-card__icon {
  display: flex;
  width: 84rpx;
  height: 84rpx;
  margin-right: 20rpx;
  align-items: center;
  justify-content: center;
  border-radius: 28rpx;
  background: rgba(255, 255, 255, 0.18);
  flex-shrink: 0;
}

.action-card--share .action-card__icon {
  background: #fff0e6;
}

.action-card__icon-image {
  width: 46rpx;
  height: 46rpx;
}

.action-card__copy {
  min-width: 0;
  flex: 1;
}

.action-card__title,
.action-card__desc {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.action-card__title {
  color: inherit;
  font-size: 26rpx;
  font-weight: 750;
}

.action-card__desc {
  margin-top: 9rpx;
  color: inherit;
  font-size: 24rpx;
  opacity: 0.75;
}

.regenerate-card {
  display: flex;
  margin-top: 40rpx;
  padding: 28rpx 28rpx 24rpx;
  flex-direction: column;
  align-items: stretch;
  border-radius: 40rpx;
  background: #f9eae4;
}

.regenerate-card__copy {
  min-width: 0;
}

.regenerate-card__title,
.regenerate-card__desc {
  display: block;
}

.regenerate-card__title {
  color: #2a1b18;
  font-size: 26rpx;
  font-weight: 750;
}

.regenerate-card__desc {
  margin-top: 8rpx;
  color: #8d7c74;
  font-size: 24rpx;
  line-height: 1.45;
}

.regenerate-card__actions {
  display: flex;
  margin-top: 22rpx;
  align-items: stretch;
  gap: 12rpx;
}

.regenerate-card__edit,
.regenerate-card__button {
  flex: 1;
  min-width: 0;
  padding: 20rpx 12rpx;
  font-size: 24rpx;
  font-weight: 700;
  text-align: center;
  border-radius: 36rpx;
}

.regenerate-card__edit {
  color: #831a29;
  background: #fff0e6;
}

.regenerate-card__button {
  color: #f35b2a;
  background: #fff;
}

.brand-footer {
  margin-top: 48rpx;
  justify-content: center;
  color: #8d7c74;
  font-size: 24rpx;
}

.brand-footer image {
  width: 36rpx;
  height: 36rpx;
  margin-right: 16rpx;
  border-radius: 10rpx;
}
</style>
