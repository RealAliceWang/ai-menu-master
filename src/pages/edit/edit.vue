<template>
  <view class="page">
    <view class="navbar">
      <view class="navbar__back" @click="goBack">
        <image src="/static/back-arrow.svg" mode="aspectFit" />
      </view>
      <text class="navbar__title">{{ config.title }}</text>
      <view class="navbar__back navbar__back--ghost"></view>
    </view>

    <view class="steps">
      <template v-for="(step, index) in modeConfig.steps" :key="step">
        <view
          :class="[
            'step',
            {
              'step--done': index === 0,
              'step--active': index === 1,
            },
          ]"
        >
          <view class="step__dot">{{ index === 0 ? '✓' : index + 1 }}</view>
          <text>{{ step }}</text>
        </view>
        <view
          v-if="index < modeConfig.steps.length - 1"
          class="steps__line"
          :class="{ 'steps__line--done': index === 0 }"
        ></view>
      </template>
    </view>

    <view class="ai-card">
      <view class="ai-card__icon">
        <image src="/static/ai-done.svg" mode="aspectFit" />
      </view>
      <view class="ai-card__copy">
        <text class="ai-card__title">{{ aiSummaryTitle }}</text>
        <text class="ai-card__desc">{{ config.aiDescription }}</text>
      </view>
      <text class="ai-card__badge">已完成</text>
    </view>

    <view class="shop-summary" @click="openShop">
      <image
        v-if="shop.logoUrl"
        class="shop-summary__logo"
        :src="shop.logoUrl"
        mode="aspectFill"
      />
      <view v-else class="shop-summary__logo shop-summary__logo--fallback">
        <up-icon name="camera" size="18" color="#831a29" />
      </view>
      <view class="shop-summary__copy">
        <text class="shop-summary__title">
          {{ shopReady ? shop.name : '未设置店铺' }}
        </text>
        <text class="shop-summary__desc">
          {{ shopReady ? shopPhoneLabel : '店名会印在生成图上，建议先完善' }}
        </text>
      </view>
      <text class="shop-summary__action">{{ shopReady ? '编辑' : '去设置' }}</text>
    </view>

    <view v-if="config.briefFields.length" class="brief-card">
      <view class="brief-card__heading">
        <view>
          <text class="brief-card__title">创作信息</text>
          <text class="brief-card__desc">点击输入框即可修改画面文案</text>
        </view>
        <text class="brief-card__badge">可修改</text>
      </view>
      <view
        v-for="field in config.briefFields"
        :key="field.key"
        class="brief-field"
      >
        <text class="field-label">
          {{ field.label }}
          <text class="field-label__required">必填</text>
        </text>
        <input
          v-model.trim="creativeBrief[field.key]"
          class="brief-field__input"
          :maxlength="field.maxLength"
          :placeholder="field.placeholder"
        />
        <view class="brief-field__meta">
          <text class="brief-field__hint">
            {{ field.lengthHint || `最多 ${field.maxLength} 字` }}
          </text>
          <text
            :class="[
              'brief-field__count',
              {
                'brief-field__count--full':
                  getBriefLength(field.key) >= field.maxLength,
              },
            ]"
          >
            {{ getBriefLength(field.key) }}/{{ field.maxLength }} 字
          </text>
        </view>
      </view>
    </view>

    <view class="section-heading">
      <view>
        <text class="section-heading__title">{{ config.sectionTitle }}</text>
        <text class="section-heading__desc">{{ config.sectionDescription }}</text>
      </view>
      <view class="section-heading__aside">
        <text class="section-heading__count">
          {{ dishes.length }}/{{ uploadMax }} {{ config.countSuffix }}
        </text>
        <text
          v-if="canAddDish"
          class="section-heading__add"
          @click="chooseAddSource"
        >
          + {{ config.addAction }}
        </text>
      </view>
    </view>

    <view class="dish-list">
      <view
        v-for="(dish, index) in dishes"
        :key="dish.id"
        class="dish-card"
      >
        <view class="dish-card__media" @click="onDishMediaTap(index)">
          <image
            class="dish-card__image"
            :src="dish.imageUrl"
            mode="aspectFill"
          />
          <text class="dish-card__number">{{ index + 1 }}</text>
          <text class="dish-card__change">更换</text>
          <view
            v-if="canRemoveDish"
            class="dish-card__remove"
            @click.stop="removeDish(index)"
          >
            <up-icon name="close" size="12" color="#ffffff" />
          </view>
        </view>
        <view class="dish-card__main">
          <text class="field-label">
            {{ config.nameLabel }}
            <text class="field-label__required">必填</text>
          </text>
          <input
            v-model.trim="dish.name"
            class="name-input"
            maxlength="16"
            :placeholder="config.namePlaceholder"
          />
          <view class="field-divider"></view>
          <view class="price-row">
            <text class="price-row__symbol">¥</text>
            <input
              v-model.trim="dish.price"
              class="price-input"
              type="digit"
              maxlength="7"
              placeholder="0"
            />
            <input
              v-model.trim="dish.category"
              class="category-pill"
              maxlength="8"
              placeholder="分类"
            />
          </view>
          <textarea
            v-model.trim="dish.description"
            class="description-input"
            maxlength="38"
            auto-height
            :placeholder="config.sellingPointPlaceholder"
          />
        </view>
      </view>

      <view
        v-if="canAddDish"
        class="add-dish"
        @click="chooseAddSource"
      >
        <view class="add-dish__icon">+</view>
        <view class="add-dish__copy">
          <text class="add-dish__title">{{ config.addAction }}</text>
          <text class="add-dish__desc">
            还可添加 {{ remainingSlots }} {{ config.countSuffix }}，相册或拍照
          </text>
        </view>
      </view>
    </view>

    <view class="section-heading section-heading--template">
      <view>
        <text class="section-heading__title">{{ config.templateTitle }}</text>
        <text class="section-heading__desc">生成后仍可换一版</text>
      </view>
    </view>

    <view class="style-grid">
      <view
        v-for="item in styleOptions"
        :key="item.id"
        :class="[
          'style-card',
          { 'style-card--selected': selectedTemplate === item.id },
        ]"
        @click="selectedTemplate = item.id"
      >
        <view :class="['style-card__preview', `style-card__preview--${item.tone}`]">
          <image
            class="style-card__image"
            :src="item.cover"
            mode="aspectFill"
            :lazy-load="false"
          />
          <view class="style-card__shade"></view>
          <text class="style-card__badge">{{ item.badge }}</text>
          <view :class="['style-card__caption', `style-card__caption--${item.tone}`]">
            <text class="style-card__eyebrow">{{ styleEyebrow }}</text>
            <view class="style-card__lines">
              <text>主厨推荐</text>
              <text>¥48</text>
            </view>
            <view
              v-if="item.tone === 'oriental' || item.tone === 'minimal'"
              class="style-card__lines"
            >
              <text>时令鲜味</text>
              <text>¥36</text>
            </view>
          </view>
        </view>
        <view class="style-card__meta">
          <text class="style-card__name">{{ item.name }}</text>
          <text class="style-card__desc">{{ item.description }}</text>
        </view>
        <view v-if="selectedTemplate === item.id" class="style-card__check">✓</view>
      </view>
    </view>

    <view class="section-heading section-heading--size">
      <view>
        <text class="section-heading__title">选择输出尺寸</text>
        <text class="section-heading__desc">
          画面将按所选比例智能重新排版
        </text>
      </view>
      <text class="section-heading__count">高清导出</text>
    </view>

    <view class="size-grid">
      <view
        v-for="item in OUTPUT_SIZE_PRESETS"
        :key="item.id"
        :class="[
          'size-card',
          { 'size-card--selected': outputSize.id === item.id },
        ]"
        @click="selectOutputSize(item)"
      >
        <view
          :class="['size-card__shape', `size-card__shape--${item.id.replace(':', '-')}`]"
        ></view>
        <view class="size-card__copy">
          <text class="size-card__label">{{ item.label }}</text>
          <text class="size-card__desc">{{ item.description }}</text>
        </view>
        <view v-if="outputSize.id === item.id" class="size-card__check">✓</view>
      </view>
    </view>

    <view v-if="outputSize.id === 'custom'" class="custom-size">
      <view class="custom-size__field">
        <text>宽度</text>
        <input
          v-model.number="outputSize.width"
          type="number"
          maxlength="4"
          placeholder="1242"
          @blur="clampOutputDimension('width')"
        />
        <text>px</text>
      </view>
      <text class="custom-size__times">×</text>
      <view class="custom-size__field">
        <text>高度</text>
        <input
          v-model.number="outputSize.height"
          type="number"
          maxlength="4"
          placeholder="1656"
          @blur="clampOutputDimension('height')"
        />
        <text>px</text>
      </view>
      <text class="custom-size__hint">
        宽高需在 300–{{ maxOutputDimension }} px 之间
      </text>
    </view>

    <view class="bottom-bar">
      <view class="bottom-bar__summary">
        <text class="bottom-bar__label">{{ config.currentStyleLabel }}</text>
        <text class="bottom-bar__value">{{ outputSummary }}</text>
      </view>
      <view
        :class="[
          'bottom-bar__button',
          { 'bottom-bar__button--disabled': isStarting || isImporting },
        ]"
        @click="startGenerate"
      >
        <text>{{ isStarting ? '正在创建...' : '确认并生成' }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onLoad, onShow, onUnload } from '@dcloudio/uni-app'
import {
  createGenerationJob,
  isCloudBaseEnabled,
  recognizeImages,
  resolveLocalImagePath,
  uploadImages,
} from '@/services/api.js'
import {
  DEFAULT_CREATION_MODE,
  OUTPUT_SIZE_PRESETS,
  STORAGE_KEYS,
  getDefaultOutputSize,
  getCreationModeConfig,
  isValidOutputSizeSelection,
} from '@/utils/creationModes.js'
import { decorateTemplates } from '@/utils/templateCovers.js'
import { syncUploadDraftFromDishes } from '@/utils/draftSession.js'
import { safeNavigateBack } from '@/utils/navigation.js'
import { formatInvalidDishImageMessage } from '@/utils/dishValidation.js'
import {
  findDuplicateDishIndexes,
  normalizeDishName,
} from '@/utils/photoFingerprint.js'
import {
  hasShopProfile,
  loadShopProfile,
} from '@/utils/shopProfile.js'

const dishes = ref([])
const mode = ref(DEFAULT_CREATION_MODE)
const selectedTemplate = ref(
  getCreationModeConfig(DEFAULT_CREATION_MODE).edit.defaultTemplate,
)
const creativeBrief = ref({})
const outputSize = ref(getDefaultOutputSize(DEFAULT_CREATION_MODE))
const isStarting = ref(false)
const isImporting = ref(false)
const shop = ref(loadShopProfile())

const modeConfig = computed(() => getCreationModeConfig(mode.value))
const config = computed(() => modeConfig.value.edit)
const templates = computed(() => config.value.templates)
const styleOptions = computed(() => {
  const stock = decorateTemplates(mode.value, templates.value)
  const dishUrls = dishes.value.map((item) => item.imageUrl).filter(Boolean)
  return stock.map((item, index) => ({
    ...item,
    cover: dishUrls[index % dishUrls.length] || item.cover,
  }))
})
const styleEyebrow = computed(() => {
  if (mode.value === 'takeaway') return 'BEST SELLER'
  if (mode.value === 'poster') return 'LIMITED OFFER'
  return "TODAY'S MENU"
})
const aiSummaryTitle = computed(() =>
  mode.value === 'menu'
    ? `AI 已识别 ${dishes.value.length} 道菜`
    : config.value.aiTitle,
)
const selectedTemplateName = computed(
  () =>
    templates.value.find((item) => item.id === selectedTemplate.value)?.name ||
    templates.value[0].name,
)
const outputSummary = computed(() => {
  const sizeLabel =
    outputSize.value.id === 'custom'
      ? `${outputSize.value.width}×${outputSize.value.height}`
      : outputSize.value.label
  return `${selectedTemplateName.value} · ${sizeLabel}`
})
const shopReady = computed(() => hasShopProfile(shop.value))
const shopPhoneLabel = computed(() => shop.value.phone || '店名将出现在生成图上')
const maxOutputDimension = computed(() => (isCloudBaseEnabled() ? 2048 : 4096))
const uploadMin = computed(() => modeConfig.value.upload.min)
const uploadMax = computed(() => modeConfig.value.upload.max)
const remainingSlots = computed(() =>
  Math.max(0, uploadMax.value - dishes.value.length),
)
const canAddDish = computed(() => remainingSlots.value > 0)
const canRemoveDish = computed(() => dishes.value.length > uploadMin.value)

const getBriefLength = (key) =>
  String(creativeBrief.value[key] || '').length

const getDefaultCreativeBrief = (currentMode, firstDish) => {
  if (currentMode === 'takeaway') {
    return {
      headline: firstDish?.name || '',
      subtitle: firstDish?.description || '',
    }
  }

  if (currentMode === 'poster') {
    return {
      headline: modeConfig.value.result.defaultHeadline,
      subtitle: '主推菜品限时优惠',
    }
  }

  return {
    headline: modeConfig.value.result.defaultHeadline,
    subtitle: modeConfig.value.result.defaultSubtitle,
  }
}

onLoad((options) => {
  const storedMode = uni.getStorageSync(STORAGE_KEYS.mode)
  mode.value = getCreationModeConfig(options?.mode || storedMode).key

  const storedDishes = uni.getStorageSync(STORAGE_KEYS.dishes)
  const storedTemplate = uni.getStorageSync(STORAGE_KEYS.template)
  const storedBrief = uni.getStorageSync(STORAGE_KEYS.brief)
  const storedOutputSize = uni.getStorageSync(STORAGE_KEYS.outputSize)
  dishes.value =
    Array.isArray(storedDishes) && storedDishes.length
      ? storedDishes
      : []

  selectedTemplate.value = templates.value.some(
    (item) => item.id === storedTemplate,
  )
    ? storedTemplate
    : config.value.defaultTemplate

  const defaultBrief = getDefaultCreativeBrief(mode.value, dishes.value[0])
  creativeBrief.value = {
    headline: storedBrief?.headline || defaultBrief.headline,
    subtitle: storedBrief?.subtitle || defaultBrief.subtitle,
  }
  outputSize.value = isValidOutputSizeSelection(storedOutputSize)
    ? { ...storedOutputSize }
    : getDefaultOutputSize(mode.value)
  uni.setStorageSync(STORAGE_KEYS.mode, mode.value)
})

onShow(() => {
  isStarting.value = false
  shop.value = loadShopProfile()
})

const openShop = () => {
  uni.navigateTo({
    url: '/pages/shop/shop',
  })
}

const persistDesignPreferences = () => {
  if (dishes.value.length) {
    uni.setStorageSync(STORAGE_KEYS.dishes, dishes.value)
  }
  syncUploadDraftFromDishes(mode.value, dishes.value)
  uni.setStorageSync(STORAGE_KEYS.template, selectedTemplate.value)
  uni.setStorageSync(STORAGE_KEYS.brief, { ...creativeBrief.value })
  uni.setStorageSync(STORAGE_KEYS.outputSize, { ...outputSize.value })
}

onUnload(() => {
  persistDesignPreferences()
})

const goBack = () => {
  persistDesignPreferences()
  safeNavigateBack(`/pages/upload/upload?mode=${mode.value}`)
}

const previewDish = (index) => {
  const urls = dishes.value.map((item) => item.imageUrl).filter(Boolean)
  if (!urls.length) return
  uni.previewImage({
    current: dishes.value[index]?.imageUrl || urls[0],
    urls,
  })
}

const createBlankDish = (file, index) => ({
  id: `dish-${Date.now()}-${index}`,
  imageId: file.id,
  imageUrl: file.url || file.id,
  name: '',
  price: '',
  description: '',
  category: '精选',
  imageValidated: true,
})

const chooseAddSource = () => {
  if (isImporting.value || isStarting.value) return
  if (!canAddDish.value) {
    uni.showToast({
      title: `最多 ${uploadMax.value} ${config.value.countSuffix}`,
      icon: 'none',
    })
    return
  }

  uni.showActionSheet({
    itemList: ['拍照添加', '从相册添加'],
    success: ({ tapIndex }) => {
      pickAndImportPhotos(tapIndex === 0 ? 'camera' : 'album')
    },
  })
}

const pickAndImportPhotos = (sourceType) => {
  uni.chooseImage({
    count: remainingSlots.value,
    sizeType: ['compressed'],
    sourceType: [sourceType],
    success: ({ tempFilePaths }) => {
      void importAndRecognizePhotos(tempFilePaths)
    },
  })
}

const showDishValidationError = (error, options = {}) => {
  const content =
    error?.code === 'INVALID_DISH_IMAGE'
      ? formatInvalidDishImageMessage(error, options)
      : error?.message || '请换一张清晰的菜品照片后再试。'

  uni.showModal({
    title: '有照片未通过检测',
    content,
    showCancel: false,
    confirmText: '知道了',
  })
}

const isDuplicateOfExisting = (dish) => {
  const key = normalizeDishName(dish?.name)
  if (!key) return false
  return dishes.value.some((item) => normalizeDishName(item.name) === key)
}

const importAndRecognizePhotos = async (tempFilePaths) => {
  const paths = (tempFilePaths || []).filter(Boolean).slice(0, remainingSlots.value)
  if (!paths.length || isImporting.value) return

  isImporting.value = true
  uni.showLoading({
    title: '上传识别中',
    mask: true,
  })

  try {
    const resolved = []
    for (const path of paths) {
      resolved.push(await resolveLocalImagePath(path))
    }
    const files = await uploadImages(resolved)
    const recognition = await recognizeImages({
      mode: mode.value,
      images: files,
      incremental: true,
    })
    const recognized = (recognition.dishes || []).map((dish, index) => ({
      ...createBlankDish(files[index] || files[0], dishes.value.length + index),
      ...dish,
      imageUrl: dish.imageUrl || files[index]?.url || files[index]?.id,
      imageValidated: true,
    }))
    const batchDuplicates = new Set(findDuplicateDishIndexes(recognized))
    const nextDishes = recognized.filter(
      (dish, index) => !batchDuplicates.has(index) && !isDuplicateOfExisting(dish),
    )
    const rejectedCount = recognized.length - nextDishes.length

    if (!nextDishes.length) {
      uni.hideLoading()
      uni.showModal({
        title: rejectedCount ? '发现重复菜品' : '有照片未通过检测',
        content: rejectedCount
          ? '这些菜已经添加过了，请换一张不同的菜。'
          : '未识别到清晰菜品，请换一张菜品照片。',
        showCancel: false,
        confirmText: '知道了',
      })
      return
    }

    dishes.value = [...dishes.value, ...nextDishes].slice(0, uploadMax.value)
    persistDesignPreferences()
    uni.hideLoading()
    uni.showToast({
      title: rejectedCount
        ? `已添加 ${nextDishes.length} ${config.value.countSuffix}，已忽略重复`
        : `已添加 ${nextDishes.length} ${config.value.countSuffix}`,
      icon: 'success',
    })
  } catch (error) {
    uni.hideLoading()
    showDishValidationError(error, {
      startNumber: dishes.value.length + 1,
    })
  } finally {
    isImporting.value = false
  }
}

const replaceDishPhoto = (index, sourceType) => {
  if (isImporting.value || isStarting.value) return
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: [sourceType],
    success: async ({ tempFilePaths }) => {
      const nextUrl = tempFilePaths[0]
      if (!nextUrl) return
      isImporting.value = true
      uni.showLoading({
        title: '检测菜品中',
        mask: true,
      })
      try {
        const resolved = await resolveLocalImagePath(nextUrl)
        const [file] = await uploadImages([resolved])
        const recognition = await recognizeImages({
          mode: mode.value,
          images: [file],
          incremental: true,
        })
        const recognized = recognition.dishes?.[0]
        if (!recognized) {
          throw Object.assign(new Error('未识别到清晰菜品，请换一张菜品照片。'), {
            code: 'INVALID_DISH_IMAGE',
          })
        }
        const current = dishes.value[index]
        dishes.value.splice(index, 1, {
          ...current,
          imageId: file.id,
          imageUrl: recognized.imageUrl || file.url || file.id,
          imageValidated: true,
        })
        persistDesignPreferences()
        uni.hideLoading()
        uni.showToast({
          title: '照片已更换',
          icon: 'success',
        })
      } catch (error) {
        uni.hideLoading()
        showDishValidationError(error, {
          startNumber: index + 1,
        })
      } finally {
        isImporting.value = false
      }
    },
  })
}

const removeDish = (index) => {
  if (!canRemoveDish.value) {
    uni.showToast({
      title: `至少保留 ${uploadMin.value} ${config.value.countSuffix}`,
      icon: 'none',
    })
    return
  }

  uni.showModal({
    title: '删除这道内容？',
    content: '删除后可再添加其他照片。',
    confirmText: '删除',
    cancelText: '取消',
    success: ({ confirm }) => {
      if (!confirm) return
      dishes.value.splice(index, 1)
      persistDesignPreferences()
    },
  })
}

const onDishMediaTap = (index) => {
  const itemList = ['预览图片', '拍照更换', '从相册更换']
  if (canRemoveDish.value) {
    itemList.push('删除这道')
  }

  uni.showActionSheet({
    itemList,
    success: ({ tapIndex }) => {
      if (tapIndex === 0) {
        previewDish(index)
        return
      }
      if (tapIndex === 1) {
        replaceDishPhoto(index, 'camera')
        return
      }
      if (tapIndex === 2) {
        replaceDishPhoto(index, 'album')
        return
      }
      removeDish(index)
    },
  })
}

const clampOutputDimension = (key) => {
  const value = Number(outputSize.value[key])
  if (!Number.isFinite(value)) {
    outputSize.value[key] = key === 'width' ? 1242 : 1656
    return
  }

  const next = Math.min(
    maxOutputDimension.value,
    Math.max(300, Math.round(value)),
  )
  if (next !== value) {
    outputSize.value[key] = next
    uni.showToast({
      title: `已调整到 ${next} px`,
      icon: 'none',
    })
  }
}

const selectOutputSize = (item) => {
  if (item.id === 'custom') {
    const keepCustomValues = outputSize.value.id === 'custom'
    outputSize.value = {
      ...item,
      width: keepCustomValues ? outputSize.value.width : item.width,
      height: keepCustomValues ? outputSize.value.height : item.height,
    }
    return
  }

  outputSize.value = { ...item }
}

const startGenerate = async () => {
  if (isStarting.value || isImporting.value) {
    return
  }

  if (!dishes.value.length) {
    uni.showToast({
      title: '请先上传并识别菜品',
      icon: 'none',
    })
    return
  }

  const hasInvalidDish = dishes.value.some((dish) => {
    const price = Number(dish.price)
    return !dish.name || !dish.price || !Number.isFinite(price) || price <= 0
  })

  if (hasInvalidDish) {
    uni.showToast({
      title: config.value.invalidMessage,
      icon: 'none',
    })
    return
  }

  const hasInvalidBrief = config.value.briefFields.some(
    (field) => !creativeBrief.value[field.key]?.trim(),
  )
  if (hasInvalidBrief) {
    uni.showToast({
      title: config.value.invalidMessage,
      icon: 'none',
    })
    return
  }

  const overLimitField = config.value.briefFields.find(
    (field) => getBriefLength(field.key) > field.maxLength,
  )
  if (overLimitField) {
    uni.showToast({
      title: `${overLimitField.label}最多 ${overLimitField.maxLength} 字`,
      icon: 'none',
    })
    return
  }

  const outputWidth = Number(outputSize.value.width)
  const outputHeight = Number(outputSize.value.height)
  const hasInvalidOutputSize =
    !Number.isFinite(outputWidth) ||
    !Number.isFinite(outputHeight) ||
    outputWidth < 300 ||
    outputHeight < 300 ||
    outputWidth > maxOutputDimension.value ||
    outputHeight > maxOutputDimension.value

  if (hasInvalidOutputSize) {
    uni.showToast({
      title: `自定义尺寸需在 300–${maxOutputDimension.value} px 之间`,
      icon: 'none',
    })
    return
  }

  if (!shopReady.value) {
    uni.showModal({
      title: '还没填写店铺名称',
      content: '店名会印在生成图上。现在去设置，还是先用默认名称「AI菜单大师」出图？',
      confirmText: '去设置',
      cancelText: '先出图',
      success: ({ confirm }) => {
        if (confirm) {
          openShop()
          return
        }
        void createAndOpenJob(outputWidth, outputHeight)
      },
    })
    return
  }

  void createAndOpenJob(outputWidth, outputHeight)
}

const createAndOpenJob = async (outputWidth, outputHeight) => {
  isStarting.value = true
  uni.setStorageSync(STORAGE_KEYS.dishes, dishes.value)
  uni.setStorageSync(STORAGE_KEYS.template, selectedTemplate.value)
  uni.setStorageSync(STORAGE_KEYS.brief, creativeBrief.value)
  uni.setStorageSync(STORAGE_KEYS.outputSize, {
    ...outputSize.value,
    width: outputWidth,
    height: outputHeight,
  })

  try {
    const job = await createGenerationJob({
      mode: mode.value,
      dishes: dishes.value,
      brief: {
        ...creativeBrief.value,
        shopName: shop.value.name,
        shopPhone: shop.value.phone,
      },
      template: selectedTemplate.value,
      outputSize: {
        ...outputSize.value,
        width: outputWidth,
        height: outputHeight,
      },
      variant: 0,
    })
    uni.setStorageSync(STORAGE_KEYS.job, job)
    uni.navigateTo({
      url: `/pages/generating/generating?mode=${mode.value}`,
      fail: () => {
        isStarting.value = false
        uni.showToast({
          title: '页面打开失败，请重试',
          icon: 'none',
        })
      },
    })
  } catch (error) {
    isStarting.value = false
    uni.showToast({
      title: error?.message || '创建任务失败，请重试',
      icon: 'none',
      duration: 3000,
    })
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
    calc(env(safe-area-inset-bottom) + 210rpx);
  overflow-x: hidden;
  background: #fbf7f2;
}

.navbar,
.ai-card,
.shop-summary,
.brief-card__heading,
.section-heading,
.dish-card,
.price-row,
.bottom-bar {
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

.steps {
  display: flex;
  margin: 36rpx 64rpx 32rpx;
  align-items: flex-start;
}

.step {
  display: flex;
  width: 120rpx;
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

.step--active,
.step--done {
  color: #f35b2a;
}

.step--active .step__dot,
.step--done .step__dot {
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

.steps__line--done {
  background: #f35b2a;
}

.ai-card {
  min-height: 144rpx;
  padding: 24rpx 28rpx;
  border-radius: 40rpx;
  background: #f9eae4;
}

.ai-card__icon {
  display: flex;
  width: 88rpx;
  height: 88rpx;
  align-items: center;
  justify-content: center;
  border-radius: 28rpx;
  background: #fff7f1;
}

.ai-card__icon image {
  width: 48rpx;
  height: 48rpx;
}

.ai-card__copy {
  display: flex;
  min-width: 0;
  margin-left: 28rpx;
  flex: 1;
  flex-direction: column;
}

.ai-card__title {
  color: #2a1b18;
  font-size: 30rpx;
  font-weight: 750;
}

.ai-card__desc {
  margin-top: 8rpx;
  color: #8d7c74;
  font-size: 26rpx;
  line-height: 1.45;
}

.shop-summary {
  min-height: 128rpx;
  margin-top: 20rpx;
  padding: 22rpx 24rpx;
  border: 2rpx solid #eaded7;
  border-radius: 36rpx;
  background: #fff;
}

.shop-summary__logo {
  display: flex;
  width: 76rpx;
  height: 76rpx;
  align-items: center;
  justify-content: center;
  border-radius: 22rpx;
  flex-shrink: 0;
}

.shop-summary__logo--fallback {
  color: #831a29;
  font-size: 30rpx;
  font-weight: 760;
  background: #fff0e6;
}

.shop-summary__copy {
  min-width: 0;
  margin: 0 20rpx;
  flex: 1;
}

.shop-summary__title,
.shop-summary__desc {
  display: block;
}

.shop-summary__title {
  overflow: hidden;
  color: #2a1b18;
  font-size: 30rpx;
  font-weight: 750;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.shop-summary__desc {
  margin-top: 6rpx;
  overflow: hidden;
  color: #8d7c74;
  font-size: 26rpx;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.shop-summary__action {
  color: #f35b2a;
  font-size: 26rpx;
  font-weight: 650;
  flex-shrink: 0;
}

.ai-card__badge,
.brief-card__badge {
  padding: 13rpx 18rpx;
  color: #2f805b;
  font-size: 24rpx;
  border-radius: 28rpx;
  background: #e6f5ec;
  flex-shrink: 0;
}

.brief-card {
  margin-top: 28rpx;
  padding: 28rpx;
  border: 2rpx solid #eaded7;
  border-radius: 40rpx;
  background: #fff;
  box-shadow: 0 12rpx 28rpx rgba(42, 27, 24, 0.06);
}

.brief-card__heading,
.section-heading {
  justify-content: space-between;
}

.brief-card__title,
.brief-card__desc {
  display: block;
}

.brief-card__title {
  color: #2a1b18;
  font-size: 30rpx;
  font-weight: 750;
}

.brief-card__desc {
  margin-top: 8rpx;
  color: #8d7c74;
  font-size: 26rpx;
}

.brief-card__badge {
  color: #831a29;
  background: #fff0e6;
}

.brief-field {
  margin-top: 24rpx;
}

.brief-field__input {
  height: 84rpx;
  margin-top: 12rpx;
  padding: 0 22rpx;
  color: #2a1b18;
  font-size: 30rpx;
  border: 2rpx solid #eaded7;
  border-radius: 22rpx;
  background: #fef9f5;
}

.brief-field__meta {
  display: flex;
  margin-top: 10rpx;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
}

.brief-field__hint,
.brief-field__count {
  color: #8d7c74;
  font-size: 24rpx;
}

.brief-field__hint {
  min-width: 0;
  flex: 1;
}

.brief-field__count {
  flex-shrink: 0;
}

.brief-field__count--full {
  color: #f35b2a;
  font-weight: 700;
}

.section-heading {
  margin: 48rpx 4rpx 20rpx;
  align-items: flex-end;
}

.section-heading__title,
.section-heading__desc {
  display: block;
}

.section-heading__title {
  color: #2a1b18;
  font-size: 40rpx;
  font-weight: 760;
}

.section-heading__desc {
  margin-top: 6rpx;
  color: #8d7c74;
  font-size: 26rpx;
}

.section-heading__aside {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 10rpx;
}

.section-heading__count {
  color: #f35b2a;
  font-size: 24rpx;
}

.section-heading__add {
  padding: 8rpx 18rpx;
  color: #831a29;
  font-size: 26rpx;
  font-weight: 700;
  border-radius: 999rpx;
  background: #fff0e6;
}

.dish-card {
  min-height: 276rpx;
  margin-top: 24rpx;
  padding: 22rpx;
  align-items: stretch;
  border: 2rpx solid #eaded7;
  border-radius: 40rpx;
  background: #fff;
  box-shadow: 0 12rpx 28rpx rgba(42, 27, 24, 0.06);
}

.dish-card:first-child {
  margin-top: 0;
}

.dish-card__media {
  position: relative;
  width: 208rpx;
  min-height: 228rpx;
  flex-shrink: 0;
}

.dish-card__image {
  width: 100%;
  height: 100%;
  border-radius: 32rpx;
  background: #f2e8e2;
}

.dish-card__number {
  position: absolute;
  top: -12rpx;
  left: -12rpx;
  display: flex;
  width: 44rpx;
  height: 44rpx;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 24rpx;
  font-weight: 700;
  border-radius: 50%;
  background: #831a29;
}

.dish-card__change {
  position: absolute;
  right: 10rpx;
  bottom: 10rpx;
  padding: 8rpx 16rpx;
  color: #fff;
  font-size: 24rpx;
  font-weight: 700;
  border-radius: 999rpx;
  background: rgba(42, 27, 24, 0.62);
}

.dish-card__remove {
  position: absolute;
  top: -12rpx;
  right: -12rpx;
  display: flex;
  width: 40rpx;
  height: 40rpx;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: rgba(42, 27, 24, 0.72);
}

.dish-card__main {
  min-width: 0;
  margin-left: 32rpx;
  padding-top: 4rpx;
  flex: 1;
}

.field-label {
  color: #8d7c74;
  font-size: 26rpx;
}

.field-label__required {
  margin-left: 8rpx;
  color: #f35b2a;
}

.name-input {
  height: 55rpx;
  color: #2a1b18;
  font-size: 31rpx;
  font-weight: 750;
}

.field-divider {
  height: 2rpx;
  background: #eaded7;
}

.price-row {
  height: 66rpx;
}

.price-row__symbol,
.price-input {
  color: #f35b2a;
  font-weight: 760;
}

.price-row__symbol {
  font-size: 28rpx;
}

.price-input {
  width: 118rpx;
  margin-left: 6rpx;
  font-size: 32rpx;
}

.category-pill {
  max-width: 160rpx;
  height: 48rpx;
  padding: 0 16rpx;
  overflow: hidden;
  color: #831a29;
  font-size: 24rpx;
  border-radius: 28rpx;
  background: #fef1eb;
  text-align: center;
}

.add-dish {
  display: flex;
  margin-top: 24rpx;
  padding: 28rpx 24rpx;
  align-items: center;
  border: 2rpx dashed #e2cfc4;
  border-radius: 40rpx;
  background: #fffaf6;
}

.add-dish__icon {
  display: flex;
  width: 72rpx;
  height: 72rpx;
  align-items: center;
  justify-content: center;
  color: #831a29;
  font-size: 44rpx;
  font-weight: 300;
  border-radius: 24rpx;
  background: #fff0e6;
}

.add-dish__copy {
  min-width: 0;
  margin-left: 22rpx;
}

.add-dish__title,
.add-dish__desc {
  display: block;
}

.add-dish__title {
  color: #2a1b18;
  font-size: 28rpx;
  font-weight: 750;
}

.add-dish__desc {
  margin-top: 6rpx;
  color: #8d7c74;
  font-size: 26rpx;
}

.description-input {
  width: 100%;
  min-height: 76rpx;
  max-height: 160rpx;
  color: #8d7c74;
  font-size: 28rpx;
  line-height: 1.45;
}

.section-heading--template {
  margin-top: 38rpx;
}

.style-grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
}

.style-card {
  position: relative;
  width: 48.6%;
  margin-bottom: 22rpx;
  padding: 10rpx;
  box-sizing: border-box;
  border: 2rpx solid #eaded7;
  border-radius: 34rpx;
  background: #fff;
  box-shadow: 0 12rpx 28rpx rgba(74, 44, 33, 0.07);
}

.style-card--selected {
  border-color: #f35b2a;
  box-shadow:
    inset 0 0 0 2rpx #f35b2a,
    0 16rpx 30rpx rgba(243, 91, 42, 0.14);
}

.style-card__preview {
  position: relative;
  height: 320rpx;
  overflow: hidden;
  border-radius: 26rpx;
  background: #e8d4c4;
}

.style-card__image {
  display: block;
  width: 100%;
  height: 320rpx;
}

.style-card__shade {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 1;
  background: linear-gradient(
    180deg,
    rgba(42, 27, 24, 0) 0%,
    rgba(42, 27, 24, 0.04) 46%,
    rgba(24, 12, 8, 0.58) 100%
  );
}

.style-card__preview--warm-feast .style-card__shade {
  background: linear-gradient(180deg, rgba(243, 91, 42, 0.08), rgba(72, 28, 16, 0.56));
}

.style-card__preview--oriental .style-card__shade {
  background: linear-gradient(180deg, rgba(180, 92, 48, 0.08), rgba(62, 28, 18, 0.58));
}

.style-card__preview--minimal .style-card__shade {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.08), rgba(48, 32, 24, 0.5));
}

.style-card__preview--sage .style-card__shade {
  background: linear-gradient(180deg, rgba(90, 130, 72, 0.1), rgba(28, 42, 22, 0.56));
}

.style-card__preview--peach .style-card__shade {
  background: linear-gradient(180deg, rgba(255, 140, 110, 0.12), rgba(78, 32, 28, 0.56));
}

.style-card__preview--cocoa .style-card__shade {
  background: linear-gradient(180deg, rgba(140, 92, 58, 0.1), rgba(48, 28, 18, 0.58));
}

.style-card__preview--sunny .style-card__shade {
  background: linear-gradient(180deg, rgba(255, 196, 72, 0.12), rgba(72, 42, 16, 0.54));
}

.style-card__badge {
  position: absolute;
  z-index: 2;
  top: 14rpx;
  left: 14rpx;
  padding: 7rpx 12rpx;
  color: #831a29;
  font-size: 24rpx;
  font-weight: 650;
  border-radius: 16rpx;
  background: rgba(255, 252, 247, 0.94);
}

.style-card__caption {
  position: absolute;
  z-index: 2;
  right: 16rpx;
  bottom: 16rpx;
  left: 16rpx;
  padding: 12rpx 14rpx;
  border-radius: 16rpx;
  background: rgba(255, 251, 246, 0.88);
}

.style-card__caption--oriental {
  top: 58rpx;
  right: 16rpx;
  bottom: auto;
  left: auto;
  width: 58%;
}

.style-card__caption--minimal {
  top: 58rpx;
  right: auto;
  bottom: auto;
  left: 16rpx;
  width: 70%;
}

.style-card__caption--sage,
.style-card__caption--sunny {
  right: 16rpx;
  bottom: 16rpx;
  left: auto;
  width: 62%;
}

.style-card__caption--peach,
.style-card__caption--cocoa {
  top: auto;
  right: 20rpx;
  bottom: 20rpx;
  left: 20rpx;
  border-radius: 28rpx;
}

.style-card__lines {
  display: flex;
  margin-top: 6rpx;
  align-items: center;
  justify-content: space-between;
  color: #7a584a;
  font-size: 24rpx;
}

.style-card__eyebrow {
  display: block;
  color: #d65c36;
  font-size: 24rpx;
  font-weight: 750;
  letter-spacing: 1.2rpx;
}

.style-card__meta {
  padding: 16rpx 8rpx 8rpx;
}

.style-card__name,
.style-card__desc {
  display: block;
}

.style-card__name {
  overflow: hidden;
  color: #2a1b18;
  font-size: 25rpx;
  font-weight: 750;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.style-card__desc {
  margin-top: 6rpx;
  overflow: hidden;
  color: #8d7c74;
  font-size: 24rpx;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.style-card__check {
  position: absolute;
  top: 18rpx;
  right: 18rpx;
  z-index: 3;
  display: flex;
  width: 36rpx;
  height: 36rpx;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 24rpx;
  border-radius: 50%;
  background: #f35b2a;
}

.section-heading--size {
  margin-top: 46rpx;
}

.size-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18rpx;
}

.size-card {
  position: relative;
  display: flex;
  height: 116rpx;
  padding: 18rpx 20rpx;
  align-items: center;
  border: 2rpx solid #eaded7;
  border-radius: 28rpx;
  background: #fff;
}

.size-card--selected {
  border-color: #f35b2a;
  background: #fff5ef;
  box-shadow: inset 0 0 0 1rpx #f35b2a;
}

.size-card__shape {
  width: 46rpx;
  height: 46rpx;
  border: 3rpx solid #831a29;
  border-radius: 7rpx;
  background: rgba(131, 26, 41, 0.06);
  flex-shrink: 0;
}

.size-card__shape--3-4 {
  width: 38rpx;
  height: 50rpx;
}

.size-card__shape--16-9 {
  width: 56rpx;
  height: 32rpx;
}

.size-card__shape--custom {
  border-style: dashed;
}

.size-card__copy {
  display: flex;
  min-width: 0;
  margin-left: 18rpx;
  flex-direction: column;
}

.size-card__label {
  color: #2a1b18;
  font-size: 25rpx;
  font-weight: 750;
}

.size-card__desc {
  margin-top: 5rpx;
  color: #8d7c74;
  font-size: 24rpx;
}

.size-card__check {
  position: absolute;
  top: 10rpx;
  right: 10rpx;
  display: flex;
  width: 30rpx;
  height: 30rpx;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 24rpx;
  border-radius: 50%;
  background: #f35b2a;
}

.custom-size {
  display: flex;
  flex-wrap: wrap;
  margin-top: 20rpx;
  padding: 22rpx;
  align-items: center;
  border: 2rpx solid #eaded7;
  border-radius: 28rpx;
  background: #fff;
}

.custom-size__hint {
  width: 100%;
  margin-top: 16rpx;
  color: #8d7c74;
  font-size: 24rpx;
}

.custom-size__field {
  display: flex;
  height: 76rpx;
  padding: 0 18rpx;
  align-items: center;
  color: #8d7c74;
  font-size: 24rpx;
  border-radius: 20rpx;
  background: #fef9f5;
  flex: 1;
}

.custom-size__field input {
  min-width: 0;
  margin: 0 8rpx;
  color: #2a1b18;
  font-size: 24rpx;
  font-weight: 700;
  text-align: center;
  flex: 1;
}

.custom-size__times {
  margin: 0 16rpx;
  color: #831a29;
  font-size: 28rpx;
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
  box-shadow: 0 -10rpx 32rpx rgba(42, 27, 24, 0.08);
}

.bottom-bar__summary {
  display: flex;
  width: 232rpx;
  min-width: 0;
  flex-shrink: 0;
  flex-direction: column;
}

.bottom-bar__label {
  color: #8d7c74;
  font-size: 24rpx;
}

.bottom-bar__value {
  margin-top: 8rpx;
  overflow: hidden;
  color: #2a1b18;
  font-size: 26rpx;
  font-weight: 750;
  text-overflow: ellipsis;
  white-space: nowrap;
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
  opacity: 0.55;
}
</style>
