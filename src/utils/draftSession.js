import {
  STORAGE_KEYS,
  getCreationModeConfig,
} from './creationModes.js'

export const clearCreationProgress = () => {
  uni.removeStorageSync(STORAGE_KEYS.dishes)
  uni.removeStorageSync(STORAGE_KEYS.uploads)
  uni.removeStorageSync(STORAGE_KEYS.job)
}

export const loadUploadDraft = () => {
  const stored = uni.getStorageSync(STORAGE_KEYS.uploads)
  if (!stored || typeof stored !== 'object') return null
  if (!Array.isArray(stored.images) || !stored.images.length) return null
  return {
    mode: stored.mode,
    images: stored.images,
  }
}

export const saveUploadDraft = (mode, images) => {
  if (!Array.isArray(images) || !images.length) {
    const existing = loadUploadDraft()
    if (!existing || existing.mode === mode) {
      uni.removeStorageSync(STORAGE_KEYS.uploads)
    }
    return
  }

  uni.setStorageSync(STORAGE_KEYS.uploads, {
    mode,
    images: images.map((item) => ({
      id: item.id,
      url: item.url,
      status: item.status || 'pending',
      reason: item.reason || '',
      fingerprint: item.fingerprint || null,
    })),
  })
}

export const dishesToUploadImages = (dishes = []) =>
  (Array.isArray(dishes) ? dishes : [])
    .filter((item) => item?.imageUrl || item?.imageId)
    .map((item, index) => ({
      id: item.imageId || item.id || `dish-photo-${index}`,
      url: item.imageUrl || item.imageId,
      status: 'passed',
      reason: '',
      fingerprint: item.fingerprint || null,
    }))

// After edit-page add/remove/replace, dishes are the source of truth.
// Keep only unrecognized extras the user just picked on the upload page.
export const mergeUploadImagesWithDishes = (currentImages = [], dishes = []) => {
  const fromDishes = dishesToUploadImages(dishes)
  if (!fromDishes.length) {
    return Array.isArray(currentImages) ? currentImages : []
  }

  const dishUrls = new Set(fromDishes.map((item) => item.url))
  const extras = (Array.isArray(currentImages) ? currentImages : []).filter(
    (item) =>
      item?.url && !dishUrls.has(item.url) && item.status !== 'passed',
  )
  return [...fromDishes, ...extras]
}

export const syncUploadDraftFromDishes = (mode, dishes) => {
  saveUploadDraft(mode, dishesToUploadImages(dishes))
}

export const getDraftResume = () => {
  const mode = uni.getStorageSync(STORAGE_KEYS.mode)
  const modeConfig = getCreationModeConfig(mode)
  const job = uni.getStorageSync(STORAGE_KEYS.job)
  const dishes = uni.getStorageSync(STORAGE_KEYS.dishes)
  const uploads = loadUploadDraft()

  if (['queued', 'generating', 'processing', 'pending'].includes(job?.status)) {
    return {
      type: 'generating',
      mode: modeConfig.key,
      title: `正在生成 · ${modeConfig.name}`,
      description: '生成尚未完成，可继续查看进度',
      action: '查看进度',
      url: `/pages/generating/generating?mode=${modeConfig.key}`,
    }
  }

  if (job?.status === 'completed' && (job.resultUrl || job.resultFileId)) {
    return {
      type: 'result',
      mode: modeConfig.key,
      title: `上次作品 · ${modeConfig.name}`,
      description: '已生成高清设计，可直接查看或再改一版',
      action: '查看作品',
      url: `/pages/result/result?mode=${modeConfig.key}`,
    }
  }

  if (Array.isArray(dishes) && dishes.length) {
    return {
      type: 'edit',
      mode: modeConfig.key,
      title: `继续上次 · ${modeConfig.name}`,
      description: `已识别 ${dishes.length} ${modeConfig.edit.countSuffix}，可直接确认风格后出图`,
      action: '继续编辑',
      url: `/pages/edit/edit?mode=${modeConfig.key}`,
    }
  }

  if (uploads?.images?.length) {
    const uploadMode = getCreationModeConfig(uploads.mode)
    return {
      type: 'upload',
      mode: uploadMode.key,
      title: `未完成上传 · ${uploadMode.name}`,
      description: `已选 ${uploads.images.length} 张照片，可继续识别`,
      action: '继续上传',
      url: `/pages/upload/upload?mode=${uploadMode.key}&resume=1`,
    }
  }

  return null
}
