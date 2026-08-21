<template>
  <view class="page">
    <view class="navbar" :style="navbarSafeStyle">
      <view class="navbar__back" @click="goBack">
        <image src="/static/back-arrow.svg" mode="aspectFit" />
      </view>
      <text class="navbar__title">{{ config.title }}</text>
      <text class="navbar__help" @click="showHelp">帮助</text>
    </view>

    <view class="steps">
      <template v-for="(step, index) in modeConfig.steps" :key="step">
        <view :class="['step', { 'step--active': index === 0 }]">
          <view class="step__dot">{{ index + 1 }}</view>
          <text>{{ step }}</text>
        </view>
        <view
          v-if="index < modeConfig.steps.length - 1"
          class="steps__line"
          :class="{ 'steps__line--active': index === 0 }"
        ></view>
      </template>
    </view>

    <view class="intro">
      <view class="intro__copy">
        <text class="intro__eyebrow">{{ modeConfig.name }} · STEP 01</text>
        <text class="intro__title">{{ config.introTitle }}</text>
        <text class="intro__desc">{{ introDescription }}</text>
        <text class="intro__limit">
          支持 {{ config.min }}–{{ config.max }} 张
        </text>
      </view>
      <image
        class="intro__illustration"
        :src="uploadIllustration"
        mode="aspectFit"
      />
    </view>

    <view class="upload-card">
      <view class="upload-card__header">
        <text class="upload-card__title">{{ config.imageLabel }}</text>
        <text class="upload-card__count">
          <text :class="{ 'upload-card__count--ready': isReady }">
            {{ images.length }}
          </text>
          / {{ config.max }}
        </text>
      </view>

      <view
        class="photo-grid"
        :class="{ 'photo-grid--empty': images.length === 0 }"
      >
        <view
          v-for="(item, index) in images"
          :key="item.id"
          :class="['photo-item', `photo-item--${item.status || 'pending'}`]"
          @click="onPhotoTap(index)"
        >
          <image class="photo-item__image" :src="item.url" mode="aspectFill" />
          <text class="photo-item__number">{{ index + 1 }}</text>
          <view
            v-if="item.status === 'failed'"
            class="photo-item__fail"
            @click.stop="retakeImage(index)"
          >
            <text>{{ item.reason?.includes('失效') ? '已失效' : '未识别' }}</text>
            <text>点此重拍</text>
          </view>
          <view v-else-if="item.status === 'passed'" class="photo-item__pass">
            ✓
          </view>
          <view class="photo-item__remove" @click.stop="removeImage(index)">
            <up-icon name="close" size="12" color="#ffffff" />
          </view>
        </view>

        <view
          v-if="images.length < config.max"
          class="add-photo"
          :class="{ 'add-photo--wide': images.length === 0 }"
          @click="chooseSource"
        >
          <view class="add-photo__icon">
            <image src="/static/camera-v2.svg" mode="aspectFit" />
          </view>
          <text class="add-photo__title">{{ config.addTitle }}</text>
          <text class="add-photo__desc">相册 / 拍照</text>
        </view>
      </view>
      <view
        class="dish-validation-tip"
        :class="{ 'dish-validation-tip--web': isWebPreview }"
      >
        <text class="dish-validation-tip__icon">{{ isWebPreview ? '!' : '✓' }}</text>
        <text>
          {{
            isWebPreview
              ? '浏览器预览无法检测菜品，请用微信扫预览码识别、重拍和出图'
              : '每张照片单独检测。同一道菜不要重复上传，未通过的可重拍'
          }}
        </text>
      </view>
    </view>

    <view class="guide-card">
      <text class="guide-card__title">✦ 真实拍摄参考</text>
      <text class="guide-card__subtitle">三种推荐构图，任选一种拍摄</text>
      <view class="guide-grid">
        <view
          v-for="(example, index) in guideExamples"
          :key="example.label"
          class="guide-example"
        >
          <view class="guide-example__photo">
            <image :src="example.image" mode="aspectFill" />
            <text class="guide-example__tag">参考 {{ index + 1 }}</text>
          </view>
          <text class="guide-example__label">{{ example.label }}</text>
        </view>
      </view>
    </view>

    <view class="privacy-tip">
      <up-icon name="lock-fill" size="12" color="#9c8980" />
      <text>照片仅用于本次 AI 设计，不会公开展示</text>
    </view>

    <view class="bottom-bar">
      <view class="bottom-bar__copy">
        <text class="bottom-bar__label">{{ statusLabel }}</text>
        <text class="bottom-bar__value">{{ statusValue }}</text>
      </view>
      <view
        :class="[
          'bottom-bar__button',
          { 'bottom-bar__button--disabled': !isReady || recognizing },
        ]"
        @click="recognizeDishes"
      >
        <text>{{ recognizing ? config.busyAction : config.action }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { onLoad, onShow, onUnload } from '@dcloudio/uni-app'
import {
  isCloudFileId,
  recognizeImages,
  resolveLocalImagePath,
  uploadImages,
} from '@/services/api.js'
import {
  DEFAULT_CREATION_MODE,
  STORAGE_KEYS,
  getDefaultOutputSize,
  getCreationModeConfig,
  isValidOutputSizeSelection,
} from '@/utils/creationModes.js'
import { getCapsuleSafeNavbarStyle } from '@/utils/capsuleLayout.js'
import {
  loadUploadDraft,
  mergeUploadImagesWithDishes,
  saveUploadDraft,
} from '@/utils/draftSession.js'
import { safeNavigateBack } from '@/utils/navigation.js'
import { SCENE_COVERS } from '@/utils/templateCovers.js'
import {
  findDuplicateDishIndexes,
  getPhotoFingerprint,
  isSamePhoto,
} from '@/utils/photoFingerprint.js'

const mode = ref(DEFAULT_CREATION_MODE)
const images = ref([])
const recognizing = ref(false)
const suppressDraftSave = ref(false)
const isWebPreview = uni.getSystemInfoSync().uniPlatform === 'web'

// Three distinct shooting references, one per recommended composition
const guideExamples = [
  { label: '光线充足', image: SCENE_COVERS.poster },
  { label: '单菜完整', image: SCENE_COVERS.takeaway },
  { label: '45° 取景', image: SCENE_COVERS.menu },
]
const uploadIllustration = SCENE_COVERS.upload
const navbarSafeStyle = computed(() => getCapsuleSafeNavbarStyle())

const modeConfig = computed(() => getCreationModeConfig(mode.value))
const config = computed(() => modeConfig.value.upload)
const failedCount = computed(
  () => images.value.filter((item) => item.status === 'failed').length,
)
const validCount = computed(
  () => images.value.filter((item) => item.status !== 'failed').length,
)
const missingCount = computed(() =>
  Math.max(0, config.value.min - validCount.value),
)
const isReady = computed(
  () =>
    validCount.value >= config.value.min &&
    images.value.length <= config.value.max &&
    failedCount.value === 0,
)
const statusLabel = computed(() => {
  if (failedCount.value) return '需重拍'
  if (missingCount.value) return '还差'
  return '已选择'
})
const statusValue = computed(() => {
  if (failedCount.value) return `${failedCount.value} 张`
  if (missingCount.value) return `${missingCount.value} 张`
  return `${images.value.length} 张`
})
const introDescription = computed(() => {
  if (mode.value === 'menu') {
    return '每张照片尽量只展示一道菜'
  }

  return config.value.description
})

const createPhoto = (url, index = 0, status = 'pending', fingerprint = null) => ({
  id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
  url,
  status,
  reason: '',
  fingerprint,
})

const collectFingerprints = (photos = []) =>
  photos.map((item) => item.fingerprint).filter(Boolean)

const promptDuplicateUpload = (sourceType, allRejected) => {
  uni.showModal({
    title: '发现重复菜品',
    content: allRejected
      ? '这道菜已经添加过了，请换一张不同的菜重新上传。'
      : '已忽略重复的菜品照片，请再补一张不同的菜。',
    confirmText: '重新上传',
    cancelText: '知道了',
    success: ({ confirm }) => {
      if (confirm) {
        openImagePicker(sourceType)
      }
    },
  })
}

onLoad((options) => {
  const storedMode = uni.getStorageSync(STORAGE_KEYS.mode)
  mode.value = getCreationModeConfig(options?.mode || storedMode).key
  if (storedMode && storedMode !== mode.value) {
    uni.setStorageSync(STORAGE_KEYS.brief, {})
    uni.setStorageSync(
      STORAGE_KEYS.outputSize,
      getDefaultOutputSize(mode.value),
    )
    uni.removeStorageSync(STORAGE_KEYS.job)
    uni.removeStorageSync(STORAGE_KEYS.dishes)
    uni.removeStorageSync(STORAGE_KEYS.uploads)
  }
  uni.setStorageSync(STORAGE_KEYS.mode, mode.value)

  const storedDishes = uni.getStorageSync(STORAGE_KEYS.dishes)
  if (Array.isArray(storedDishes) && storedDishes.length) {
    images.value = mergeUploadImagesWithDishes([], storedDishes)
    return
  }

  const draft = loadUploadDraft()
  const shouldResume = String(options?.resume || '') === '1'
  if (draft?.images?.length && (shouldResume || draft.mode === mode.value)) {
    void restoreDraftImages(draft.images)
  }
})

const syncImagesFromEditedDishes = () => {
  const storedMode = uni.getStorageSync(STORAGE_KEYS.mode)
  const storedDishes = uni.getStorageSync(STORAGE_KEYS.dishes)
  if (storedMode !== mode.value || !Array.isArray(storedDishes) || !storedDishes.length) {
    return
  }

  const nextImages = mergeUploadImagesWithDishes(images.value, storedDishes)
  const unchanged =
    nextImages.length === images.value.length &&
    nextImages.every((item, index) => item.url === images.value[index]?.url)
  if (unchanged) return
  images.value = nextImages
}

onShow(() => {
  // Coming back from edit must pick up deleted/replaced dishes.
  suppressDraftSave.value = false
  syncImagesFromEditedDishes()
})

const markPhotoFailed = (photoId, reason = '未识别到清晰菜品') => {
  const targetIndex = images.value.findIndex((photo) => photo.id === photoId)
  if (targetIndex < 0) return
  images.value.splice(targetIndex, 1, {
    ...images.value[targetIndex],
    status: 'failed',
    reason,
  })
}

const restoreDraftImages = async (draftImages) => {
  const nextImages = []
  for (const [index, item] of draftImages.entries()) {
    const url = item.url
    const photo = {
      id: item.id || `${Date.now()}-${index}`,
      url,
      status: item.status || 'pending',
      reason: item.reason || '',
      fingerprint: item.fingerprint || null,
    }
    if (!url) {
      nextImages.push({
        ...photo,
        status: 'failed',
        reason: '照片已失效，请重拍',
      })
      continue
    }
    if (isCloudFileId(url) || photo.status === 'failed') {
      nextImages.push(photo)
      continue
    }
    try {
      photo.url = await resolveLocalImagePath(url)
      photo.fingerprint = photo.fingerprint || (await getPhotoFingerprint(photo.url))
      nextImages.push(photo)
    } catch {
      nextImages.push({
        ...photo,
        status: 'failed',
        reason: '照片已失效，请重拍',
      })
    }
  }
  images.value = nextImages
}

watch(
  images,
  (nextImages) => {
    if (suppressDraftSave.value) return
    saveUploadDraft(mode.value, nextImages)
  },
  { deep: true },
)

onUnload(() => {
  if (!suppressDraftSave.value) {
    saveUploadDraft(mode.value, images.value)
  }
  if (recognizing.value) {
    recognizing.value = false
    uni.hideLoading()
  }
})

const goBack = () => {
  safeNavigateBack()
}

const showHelp = () => {
  const tips = Array.isArray(config.value.tips) ? config.value.tips : []
  uni.showModal({
    title: config.value.tipsTitle,
    content: tips.map((tip, index) => `${index + 1}. ${tip}`).join('\n'),
    showCancel: false,
    confirmText: '知道了',
  })
}

const chooseSource = () => {
  uni.showActionSheet({
    itemList: ['从相册选择', '拍照'],
    success: ({ tapIndex }) => {
      openImagePicker(tapIndex === 0 ? 'album' : 'camera')
    },
  })
}

const openImagePicker = (sourceType) => {
  const availableCount = config.value.max - images.value.length

  uni.chooseImage({
    count: sourceType === 'camera' ? 1 : availableCount,
    sizeType: ['compressed'],
    sourceType: [sourceType],
    success: async ({ tempFilePaths }) => {
      const nextImages = []
      let duplicateCount = 0
      for (const [index, url] of tempFilePaths.entries()) {
        try {
          const resolved = await resolveLocalImagePath(url)
          const fingerprint = await getPhotoFingerprint(resolved)
          const alreadyAdded = [
            ...collectFingerprints(images.value),
            ...collectFingerprints(nextImages),
          ].some((item) => isSamePhoto(item, fingerprint))
          if (alreadyAdded) {
            duplicateCount += 1
            continue
          }
          nextImages.push(createPhoto(resolved, index, 'pending', fingerprint))
        } catch {
          nextImages.push({
            ...createPhoto(url, index),
            status: 'failed',
            reason: '照片已失效，请重拍',
          })
        }
      }
      if (nextImages.length) {
        images.value = [...images.value, ...nextImages].slice(0, config.value.max)
      }
      if (duplicateCount) {
        promptDuplicateUpload(sourceType, nextImages.length === 0)
      }
    },
    fail: (error) => {
      if (!String(error?.errMsg).includes('cancel')) {
        uni.showToast({
          title: '照片读取失败，请重试',
          icon: 'none',
        })
      }
    },
  })
}

const previewImage = (index) => {
  const urls = images.value.map((item) => item.url)
  uni.previewImage({
    current: urls[index],
    urls,
  })
}

const onPhotoTap = (index) => {
  if (images.value[index]?.status === 'failed') {
    retakeImage(index)
    return
  }
  previewImage(index)
}

const replaceImageAt = (index, sourceType) => {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: [sourceType],
    success: async ({ tempFilePaths }) => {
      const nextUrl = tempFilePaths[0]
      if (!nextUrl) return
      const current = images.value[index]
      try {
        const resolved = await resolveLocalImagePath(nextUrl)
        const fingerprint = await getPhotoFingerprint(resolved)
        const alreadyAdded = images.value.some(
          (item, itemIndex) =>
            itemIndex !== index && isSamePhoto(item.fingerprint, fingerprint),
        )
        if (alreadyAdded) {
          uni.showModal({
            title: '发现重复菜品',
            content: '这道菜已经添加过了，请换一张不同的菜重新上传。',
            confirmText: '重新上传',
            cancelText: '知道了',
            success: ({ confirm }) => {
              if (confirm) {
                replaceImageAt(index, sourceType)
              }
            },
          })
          return
        }
        images.value.splice(index, 1, {
          ...createPhoto(resolved, index, 'pending', fingerprint),
          id: current?.id || `${Date.now()}-${index}`,
        })
      } catch {
        uni.showToast({
          title: '照片读取失败，请重拍',
          icon: 'none',
        })
      }
    },
  })
}

const retakeImage = (index) => {
  uni.showActionSheet({
    itemList: ['重拍一张', '从相册替换'],
    success: ({ tapIndex }) => {
      replaceImageAt(index, tapIndex === 0 ? 'camera' : 'album')
    },
  })
}

const removeImage = (index) => {
  images.value.splice(index, 1)
}

const getRecognitionErrorMessage = (error) => {
  const message = String(error?.message || error?.errMsg || '')
  if (/timeout|timed out|超时/i.test(message)) {
    return '菜品识别超时，请检查网络后重新识别。'
  }
  if (/file path invalid|INVALID_LOCAL_IMAGE|照片已失效/i.test(message)) {
    return '有照片已失效，请重拍后再识别。'
  }
  if (/cloud\.callFunction|云函数/i.test(message)) {
    return '云端识别服务调用失败，请稍后重新识别。'
  }
  if (/cloud\.uploadFile|uploadFile:fail/i.test(message)) {
    return '有照片上传失败，请重拍后再识别。'
  }
  return message || '菜品识别失败，请重新识别。'
}

const handleRecognitionError = (error) => {
  const invalidImageIndexes = Array.isArray(
    error?.details?.invalidImageIndexes,
  )
    ? error.details.invalidImageIndexes
    : []

  if (error?.code === 'INVALID_LOCAL_IMAGE') {
    const firstPending = images.value.find((item) => item.status !== 'failed')
    if (firstPending) {
      markPhotoFailed(firstPending.id, '照片已失效，请重拍')
    }
    uni.showModal({
      title: '有照片需要重拍',
      content: '这张照片已失效，请单独重拍，其他照片会保留。',
      confirmText: '重拍这张',
      cancelText: '稍后处理',
      success: ({ confirm }) => {
        const firstFailedIndex = images.value.findIndex(
          (item) => item.status === 'failed',
        )
        if (confirm && firstFailedIndex >= 0) {
          retakeImage(firstFailedIndex)
        }
      },
    })
    return
  }

  if (error?.code === 'INVALID_DISH_IMAGE') {
    const invalidSet = new Set(invalidImageIndexes)
    const candidates = images.value.filter((item) => item.status !== 'failed')
    candidates.forEach((item, index) => {
      if (!invalidSet.has(index)) return
      const targetIndex = images.value.findIndex((photo) => photo.id === item.id)
      if (targetIndex < 0) return
      images.value.splice(targetIndex, 1, {
        ...images.value[targetIndex],
        status: 'failed',
        reason: '未识别到清晰菜品',
      })
    })
    const firstFailedIndex = images.value.findIndex(
      (item) => item.status === 'failed',
    )
    uni.showModal({
      title: '有照片未通过检测',
      content:
        error.message ||
        '已标出未识别的照片，可单独重拍，其他照片会保留。',
      confirmText: '重拍这张',
      cancelText: '稍后处理',
      success: ({ confirm }) => {
        if (confirm && firstFailedIndex >= 0) {
          retakeImage(firstFailedIndex)
        }
      },
    })
    return
  }

  if (error?.code === 'DISH_VALIDATION_UNAVAILABLE') {
    uni.showModal({
      title: isWebPreview ? '请用微信扫码识别' : '暂时无法检测照片',
      content: isWebPreview
        ? '浏览器预览没有菜品检测服务。请用微信扫描电脑上的预览二维码，即可识别菜品、单独重拍并出图。'
        : error.message || '请先配置菜品图片检测服务。',
      showCancel: false,
      confirmText: '知道了',
    })
    return
  }

  uni.showModal({
    title: '菜品识别失败',
    content: getRecognitionErrorMessage(error),
    showCancel: false,
    confirmText: '知道了',
  })
}

const recognizeDishes = async () => {
  if (recognizing.value) {
    return
  }
  if (!isReady.value) {
    if (failedCount.value) {
      uni.showToast({
        title: `有 ${failedCount.value} 张需重拍`,
        icon: 'none',
      })
    } else if (missingCount.value) {
      uni.showToast({
        title: `还需 ${missingCount.value} 张照片`,
        icon: 'none',
      })
    } else {
      uni.showToast({
        title: '请先添加菜品照片',
        icon: 'none',
      })
    }
    return
  }

  recognizing.value = true
  uni.showLoading({
    title: '正在上传',
    mask: true,
  })

  try {
    const candidateImages = images.value.filter(
      (item) => item.status !== 'failed',
    )
    const uploadedImages = []
    for (const [index, item] of candidateImages.entries()) {
      try {
        const [file] = await uploadImages([item.url], () => {
          uni.showLoading({
            title: `上传 ${index + 1}/${candidateImages.length}`,
            mask: true,
          })
        })
        uploadedImages.push(file)
        const targetIndex = images.value.findIndex((photo) => photo.id === item.id)
        if (targetIndex >= 0) {
          images.value.splice(targetIndex, 1, {
            ...images.value[targetIndex],
            url: file.url,
            fileId: file.id,
          })
        }
      } catch (error) {
        if (error?.code === 'INVALID_LOCAL_IMAGE') {
          markPhotoFailed(item.id, '照片已失效，请重拍')
          continue
        }
        throw error
      }
    }
    if (uploadedImages.length < config.value.min) {
      uni.hideLoading()
      const firstFailedIndex = images.value.findIndex(
        (item) => item.status === 'failed',
      )
      uni.showModal({
        title: '有照片需要重拍',
        content: '有照片已失效，请单独重拍，其他照片会保留。',
        confirmText: '重拍这张',
        cancelText: '稍后处理',
        success: ({ confirm }) => {
          if (confirm && firstFailedIndex >= 0) {
            retakeImage(firstFailedIndex)
          }
        },
      })
      return
    }
    uni.showLoading({
      title: 'AI识别中',
      mask: true,
    })

    const recognition = await recognizeImages({
      mode: mode.value,
      images: uploadedImages,
    })
    const duplicateIndexes = findDuplicateDishIndexes(recognition.dishes)
    if (duplicateIndexes.length) {
      uni.hideLoading()
      duplicateIndexes.forEach((index) => {
        const source = candidateImages[index]
        if (source) {
          markPhotoFailed(source.id, '与已添加菜品重复')
        }
      })
      const firstFailedIndex = images.value.findIndex(
        (item) => item.status === 'failed',
      )
      const duplicateName =
        recognition.dishes[duplicateIndexes[0]]?.name || '这道菜'
      uni.showModal({
        title: '发现重复菜品',
        content: `「${duplicateName}」已经添加过了，请换一张不同的菜重新上传。`,
        confirmText: '重新上传',
        cancelText: '稍后处理',
        success: ({ confirm }) => {
          if (confirm && firstFailedIndex >= 0) {
            retakeImage(firstFailedIndex)
          }
        },
      })
      return
    }
    const storedTemplate = uni.getStorageSync(STORAGE_KEYS.template)
    const selectedTemplate = modeConfig.value.edit.templates.some(
      (item) => item.id === storedTemplate,
    )
      ? storedTemplate
      : modeConfig.value.edit.defaultTemplate
    const storedBrief = uni.getStorageSync(STORAGE_KEYS.brief)
    const storedOutputSize = uni.getStorageSync(STORAGE_KEYS.outputSize)
    const hasValidBrief =
      storedBrief &&
      typeof storedBrief === 'object' &&
      !Array.isArray(storedBrief)
    const hasValidOutputSize =
      isValidOutputSizeSelection(storedOutputSize)

    suppressDraftSave.value = true
    images.value = uploadedImages.map((item) => ({
      id: item.id,
      url: item.url,
      status: 'passed',
      reason: '',
    }))
    uni.removeStorageSync(STORAGE_KEYS.uploads)
    uni.setStorageSync(STORAGE_KEYS.dishes, recognition.dishes)
    uni.setStorageSync(STORAGE_KEYS.template, selectedTemplate)
    if (!hasValidBrief) {
      uni.setStorageSync(STORAGE_KEYS.brief, {})
    }
    if (!hasValidOutputSize) {
      uni.setStorageSync(
        STORAGE_KEYS.outputSize,
        getDefaultOutputSize(mode.value),
      )
    }
    uni.removeStorageSync(STORAGE_KEYS.job)
    uni.hideLoading()
    uni.navigateTo({
      url: `/pages/edit/edit?mode=${mode.value}`,
      success: () => {
        if (recognition.source === 'local-fallback') {
          uni.showToast({
            title: '请确认识别结果',
            icon: 'none',
          })
        }
      },
    })
  } catch (error) {
    uni.hideLoading()
    handleRecognitionError(error)
  } finally {
    recognizing.value = false
  }
}
</script>

<style lang="scss" scoped>
.page {
  width: 100%;
  min-height: 100vh;
  padding:
    calc(var(--status-bar-height) + 40rpx)
    32rpx
    calc(env(safe-area-inset-bottom) + 220rpx);
  overflow-x: hidden;
  background: #fbf7f2;
}

.navbar,
.upload-card__header,
.bottom-bar,
.privacy-tip {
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

.navbar__back image {
  width: 40rpx;
  height: 40rpx;
}

.navbar__title {
  max-width: 480rpx;
  overflow: hidden;
  color: #2a1b18;
  font-size: 32rpx;
  font-weight: 750;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.navbar__help {
  width: 80rpx;
  flex-shrink: 0;
  color: #831a29;
  font-size: 24rpx;
  font-weight: 600;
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
  color: #8d7c74;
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
  color: #8d7c74;
  font-size: 24rpx;
  font-weight: 700;
  border: 2rpx solid #eaded7;
  border-radius: 50%;
  background: #fff;
}

.step--active {
  color: #f35b2a;
  font-weight: 650;
}

.step--active .step__dot {
  color: #fff;
  border-color: #f35b2a;
  background: #f35b2a;
}

.steps__line {
  height: 2rpx;
  margin-top: 21rpx;
  background: #eaded7;
  flex: 1;
}

.steps__line--active {
  background: #f35b2a;
}

.intro {
  display: flex;
  min-height: 364rpx;
  overflow: hidden;
  align-items: stretch;
  border-radius: 48rpx;
  background: #fdede3;
}

.intro__copy {
  width: 56%;
  padding: 36rpx 0 36rpx 36rpx;
  flex-shrink: 0;
}

.intro__eyebrow,
.intro__title,
.intro__desc,
.intro__limit {
  display: block;
}

.intro__eyebrow {
  color: #f35b2a;
  font-size: 24rpx;
  font-weight: 750;
}

.intro__title {
  margin-top: 24rpx;
  color: #2a1b18;
  font-size: 42rpx;
  font-weight: 760;
  line-height: 1.25;
}

.intro__desc {
  width: 270rpx;
  margin-top: 16rpx;
  overflow: hidden;
  color: #8d7c74;
  font-size: 24rpx;
  line-height: 1.45;
  text-overflow: ellipsis;
}

.intro__limit {
  width: fit-content;
  margin-top: 22rpx;
  padding: 14rpx 26rpx;
  color: #831a29;
  font-size: 24rpx;
  font-weight: 600;
  border-radius: 28rpx;
  background: #fff;
}

.intro__illustration {
  display: block;
  width: 44%;
  height: 340rpx;
  align-self: flex-end;
  background: transparent;
}

.upload-card {
  margin-top: 40rpx;
  padding: 30rpx;
  border: 2rpx solid #eaded7;
  border-radius: 44rpx;
  background: #fff;
  box-shadow: 0 16rpx 36rpx rgba(42, 27, 24, 0.07);
}

.upload-card__header {
  justify-content: space-between;
}

.upload-card__title {
  color: #2a1b18;
  font-size: 32rpx;
  font-weight: 750;
}

.upload-card__count {
  color: #8d7c74;
  font-size: 24rpx;
}

.upload-card__count--ready {
  color: #f35b2a;
  font-weight: 750;
}

.photo-grid {
  display: grid;
  margin-top: 36rpx;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16rpx;
}

.photo-grid--empty {
  display: block;
}

.dish-validation-tip {
  display: flex;
  margin-top: 22rpx;
  padding: 18rpx 20rpx;
  align-items: center;
  color: #6f625c;
  font-size: 24rpx;
  border-radius: 22rpx;
  background: #f7f4ef;
  gap: 12rpx;
}

.dish-validation-tip--web {
  color: #831a29;
  background: #fff0e6;
}

.dish-validation-tip--web .dish-validation-tip__icon {
  background: #f35b2a;
}

.dish-validation-tip__icon {
  display: flex;
  width: 32rpx;
  height: 32rpx;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 24rpx;
  font-weight: 700;
  border-radius: 50%;
  background: #668251;
  flex-shrink: 0;
}

.photo-item,
.add-photo {
  position: relative;
  height: 196rpx;
  overflow: hidden;
  border-radius: 28rpx;
}

.photo-item__image {
  width: 100%;
  height: 100%;
}

.photo-item__number {
  position: absolute;
  bottom: 10rpx;
  left: 10rpx;
  display: flex;
  width: 36rpx;
  height: 36rpx;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 24rpx;
  border-radius: 50%;
  background: rgba(42, 27, 24, 0.72);
}

.photo-item--failed .photo-item__image {
  filter: grayscale(0.35) brightness(0.72);
}

.photo-item__fail {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 24rpx;
  font-weight: 700;
  background: rgba(42, 27, 24, 0.46);
  flex-direction: column;
  gap: 6rpx;
}

.photo-item__pass {
  position: absolute;
  bottom: 10rpx;
  right: 10rpx;
  display: flex;
  width: 36rpx;
  height: 36rpx;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 24rpx;
  font-weight: 700;
  border-radius: 50%;
  background: #668251;
}

.photo-item__remove {
  position: absolute;
  top: 8rpx;
  right: 8rpx;
  display: flex;
  width: 38rpx;
  height: 38rpx;
  align-items: center;
  justify-content: center;
  border: 3rpx solid #fff;
  border-radius: 50%;
  background: rgba(42, 27, 24, 0.72);
}

.add-photo {
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2rpx dashed #f35b2a;
  background: #fef9f5;
  flex-direction: column;
}

.add-photo--wide {
  height: 296rpx;
}

.add-photo__icon {
  display: flex;
  width: 128rpx;
  height: 128rpx;
  align-items: center;
  justify-content: center;
  border-radius: 40rpx;
  background: #ffeae1;
}

.add-photo__icon image {
  width: 64rpx;
  height: 64rpx;
}

.add-photo__title,
.add-photo__desc {
  display: block;
}

.add-photo__title {
  margin-top: 20rpx;
  color: #2a1b18;
  font-size: 26rpx;
  font-weight: 650;
}

.add-photo__desc {
  margin-top: 10rpx;
  color: #8d7c74;
  font-size: 24rpx;
}

.guide-card {
  margin-top: 40rpx;
  padding: 20rpx 28rpx 28rpx;
  border-radius: 44rpx;
  background: #f9eae4;
}

.guide-card__title,
.guide-card__subtitle {
  display: block;
}

.guide-card__title {
  color: #831a29;
  font-size: 28rpx;
  font-weight: 750;
}

.guide-card__subtitle {
  margin-top: 8rpx;
  color: #8d7c74;
  font-size: 24rpx;
}

.guide-grid {
  display: grid;
  margin-top: 18rpx;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20rpx;
}

.guide-example {
  overflow: hidden;
  border: 2rpx solid #eaded7;
  border-radius: 26rpx;
  background: #fff;
  box-shadow: 0 6rpx 16rpx rgba(42, 27, 24, 0.06);
}

.guide-example__photo {
  position: relative;
  height: 120rpx;
  overflow: hidden;
}

.guide-example__photo image {
  width: 100%;
  height: 100%;
}

.guide-example__tag {
  position: absolute;
  top: 10rpx;
  left: 10rpx;
  padding: 7rpx 12rpx;
  color: #831a29;
  font-size: 24rpx;
  font-weight: 650;
  border-radius: 18rpx;
  background: rgba(255, 249, 244, 0.94);
}

.guide-example__label {
  display: block;
  padding: 12rpx 6rpx;
  color: #2a1b18;
  font-size: 24rpx;
  font-weight: 650;
  text-align: center;
}

.privacy-tip {
  margin-top: 42rpx;
  justify-content: center;
  color: #8d7c74;
  font-size: 24rpx;
  gap: 10rpx;
}

.bottom-bar {
  position: fixed;
  z-index: 20;
  right: 0;
  bottom: 0;
  left: 0;
  width: 100%;
  min-width: 0;
  padding: 28rpx 32rpx calc(env(safe-area-inset-bottom) + 28rpx);
  border-top: 2rpx solid #eaded7;
  background: rgba(255, 255, 255, 0.97);
  box-shadow: 0 -12rpx 36rpx rgba(42, 27, 24, 0.08);
}

.bottom-bar__copy {
  display: flex;
  width: 144rpx;
  flex-shrink: 0;
  flex-direction: column;
}

.bottom-bar__label {
  color: #8d7c74;
  font-size: 24rpx;
}

.bottom-bar__value {
  margin-top: 7rpx;
  color: #2a1b18;
  font-size: 32rpx;
  font-weight: 750;
}

.bottom-bar__button {
  display: flex;
  height: 112rpx;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 30rpx;
  font-weight: 750;
  border-radius: 56rpx;
  background: #f35b2a;
  flex: 1;
}

.bottom-bar__button--disabled {
  opacity: 0.5;
}
</style>
