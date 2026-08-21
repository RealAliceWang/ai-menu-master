const DEFAULT_API_BASE_URL =
  typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:8787/api`
    : 'http://localhost:8787/api'
const API_BASE_URL = String(
  import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL,
).replace(/\/$/, '')
const CLOUD_ENV_ID = String(import.meta.env.VITE_WECHAT_CLOUD_ENV || '')
const CLOUD_FUNCTION_NAME = String(
  import.meta.env.VITE_WECHAT_CLOUD_FUNCTION || 'ai-menu-api',
)
let cloudInitialized = false

const getErrorMessage = (payload, fallback) =>
  payload?.error?.message || payload?.message || fallback

const createServiceError = (payload, fallback) => {
  const error = new Error(getErrorMessage(payload, fallback))
  error.code = payload?.error?.code || payload?.code || 'SERVICE_ERROR'
  error.details = payload?.error?.details || payload?.details || {}
  return error
}

const parsePayload = (value) => {
  if (typeof value !== 'string') return value || {}
  try {
    return JSON.parse(value)
  } catch {
    return {}
  }
}

export const isCloudBaseEnabled = () =>
  Boolean(
    CLOUD_ENV_ID &&
      typeof wx !== 'undefined' &&
      wx.cloud &&
      typeof wx.cloud.callFunction === 'function',
  )

const initializeCloudBase = () => {
  if (!isCloudBaseEnabled() || cloudInitialized) return
  wx.cloud.init({
    env: CLOUD_ENV_ID,
    traceUser: true,
  })
  cloudInitialized = true
}

const callCloudFunction = async (action, payload = {}) => {
  initializeCloudBase()
  const response = await wx.cloud.callFunction({
    name: CLOUD_FUNCTION_NAME,
    data: { action, payload },
  })
  const result = response?.result || {}
  if (result.ok !== true || !result.data || typeof result.data !== 'object') {
    throw createServiceError(result, '云服务调用失败')
  }
  return result.data
}

const httpRequest = ({ path, method = 'GET', data, timeout = 180000 }) =>
  new Promise((resolve, reject) => {
    uni.request({
      url: `${API_BASE_URL}${path}`,
      method,
      data,
      timeout,
      header: {
        'Content-Type': 'application/json',
      },
      success: (response) => {
        const payload = parsePayload(response.data)
        if (response.statusCode >= 200 && response.statusCode < 300) {
          resolve(payload)
          return
        }
        reject(createServiceError(payload, `请求失败（${response.statusCode}）`))
      },
      fail: (error) => {
        reject(new Error(error?.errMsg || '无法连接生成服务'))
      },
    })
  })

const uploadImageByHttp = (filePath) =>
  new Promise((resolve, reject) => {
    uni.uploadFile({
      url: `${API_BASE_URL}/uploads`,
      filePath,
      name: 'file',
      timeout: 180000,
      success: (response) => {
        const payload = parsePayload(response.data)
        if (response.statusCode >= 200 && response.statusCode < 300) {
          resolve(payload.file)
          return
        }
        reject(
          createServiceError(
            payload,
            `图片上传失败（${response.statusCode}）`,
          ),
        )
      },
      fail: (error) => {
        reject(new Error(error?.errMsg || '图片上传失败'))
      },
    })
  })

const getImageInfo = (src) =>
  new Promise((resolve, reject) => {
    uni.getImageInfo({ src, success: resolve, fail: reject })
  })

export const isCloudFileId = (value) => String(value || '').startsWith('cloud://')

const createInvalidLocalImageError = () => {
  const error = new Error('照片已失效，请重拍这张')
  error.code = 'INVALID_LOCAL_IMAGE'
  return error
}

export const resolveLocalImagePath = async (filePath) => {
  if (isCloudFileId(filePath)) return filePath
  const info = await getImageInfo(filePath).catch(() => null)
  const resolved = String(info?.path || '').trim()
  if (!resolved) {
    throw createInvalidLocalImageError()
  }
  return resolved
}

const compressImageForCloudBase = async (filePath) => {
  try {
    const info = await getImageInfo(filePath)
    const sourcePath = info.path || filePath
    if (Math.max(Number(info.width), Number(info.height)) <= 1600) {
      return sourcePath
    }
    return await new Promise((resolve, reject) => {
      const size =
        Number(info.width) >= Number(info.height)
          ? { compressedWidth: 1600 }
          : { compressedHeight: 1600 }
      uni.compressImage({
        src: sourcePath,
        quality: 78,
        ...size,
        success: ({ tempFilePath }) => resolve(tempFilePath || sourcePath),
        fail: reject,
      })
    })
  } catch {
    return filePath
  }
}

const uploadImageByCloudBase = async (filePath) => {
  if (isCloudFileId(filePath)) {
    return {
      id: filePath,
      url: filePath,
      provider: 'cloudbase',
    }
  }

  initializeCloudBase()
  const localPath = await resolveLocalImagePath(filePath)
  const uploadPath = await compressImageForCloudBase(localPath)
  const extension = String(localPath).match(/\.[a-zA-Z0-9]+$/)?.[0] || '.jpg'
  const cloudPath = `uploads/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 10)}${extension}`
  try {
    const response = await wx.cloud.uploadFile({
      cloudPath,
      filePath: uploadPath,
    })
    return {
      id: response.fileID,
      url: response.fileID,
      provider: 'cloudbase',
    }
  } catch (error) {
    const message = String(error?.errMsg || error?.message || '')
    if (/file path invalid|invalid file|not found|ENOENT/i.test(message)) {
      throw createInvalidLocalImageError()
    }
    throw new Error('图片上传失败，请重试')
  }
}

export const uploadImage = (filePath) =>
  isCloudBaseEnabled()
    ? uploadImageByCloudBase(filePath)
    : uploadImageByHttp(filePath)

const mapWithConcurrency = async (items, limit, mapper) => {
  const results = new Array(items.length)
  let nextIndex = 0
  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    async () => {
      while (nextIndex < items.length) {
        const index = nextIndex
        nextIndex += 1
        results[index] = await mapper(items[index], index)
      }
    },
  )
  await Promise.all(workers)
  return results
}

export const uploadImages = async (filePaths, onProgress) => {
  let completed = 0
  return mapWithConcurrency(filePaths, 3, async (filePath) => {
    const file = await uploadImage(filePath)
    completed += 1
    onProgress?.(completed, filePaths.length)
    return file
  })
}

export const recognizeImages = async ({ mode, images, incremental = false }) => {
  const payload = isCloudBaseEnabled()
    ? await callCloudFunction('recognize', {
        mode,
        images,
        incremental: Boolean(incremental),
      })
    : await httpRequest({
        path: '/recognize',
        method: 'POST',
        data: { mode, images, incremental: Boolean(incremental) },
      })
  if (!Array.isArray(payload.dishes)) {
    throw new Error('识别服务返回的数据格式无效')
  }
  return payload
}

const assertGenerationJob = (job) => {
  if (!job?.jobId || !job?.status) {
    throw new Error('生成服务返回的任务格式无效')
  }
  return job
}

export const createGenerationJob = async (input) => {
  const payload = isCloudBaseEnabled()
    ? await callCloudFunction('createJob', input)
    : await httpRequest({
        path: '/jobs',
        method: 'POST',
        data: input,
      })
  return assertGenerationJob(payload.job)
}

const normalizeJobReference = (job) =>
  typeof job === 'string' ? { jobId: job } : job || {}

export const getGenerationJob = async (job) => {
  const { jobId, jobRecordFileId = '' } = normalizeJobReference(job)
  const payload = isCloudBaseEnabled()
    ? await callCloudFunction('getJob', { jobId, jobRecordFileId })
    : await httpRequest({
        path: `/jobs/${encodeURIComponent(jobId)}`,
        timeout: 15000,
      })
  return assertGenerationJob(payload.job)
}

export const cancelGenerationJob = (job) => {
  const { jobId, jobRecordFileId = '' } = normalizeJobReference(job)
  return isCloudBaseEnabled()
    ? callCloudFunction('cancelJob', { jobId, jobRecordFileId })
    : httpRequest({
        path: `/jobs/${encodeURIComponent(jobId)}`,
        method: 'DELETE',
      })
}

export const createShareCard = async (job) => {
  const payload = isCloudBaseEnabled()
    ? await callCloudFunction('createShareCard', {
        resultFileId: job?.resultFileId || '',
      })
    : await httpRequest({
        path: '/share-cards',
        method: 'POST',
        data: { resultFileId: job?.resultFileId || '', resultUrl: job?.resultUrl || '' },
      })
  if (!payload?.url && !payload?.fileId) {
    throw new Error('分享图生成失败')
  }
  return payload
}

export const downloadGeneratedFile = (job) => {
  return new Promise((resolve, reject) => {
    uni.downloadFile({
      url: job?.resultUrl,
      success: ({ statusCode, tempFilePath }) => {
        if (statusCode === 200) {
          resolve(tempFilePath)
          return
        }
        reject(new Error(`图片下载失败（${statusCode}）`))
      },
      fail: reject,
    })
  })
}

export { API_BASE_URL, CLOUD_ENV_ID }
