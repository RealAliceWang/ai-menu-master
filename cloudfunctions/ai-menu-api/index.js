const crypto = require('node:crypto')
const http = require('node:http')
const https = require('node:https')
const cloud = require('wx-server-sdk')
const { composeShareCard } = require('./shareCard.cjs')
const { loadFallbackQr } = require('./qrBadge.cjs')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const MODE_LABELS = {
  menu: '菜单',
  takeaway: '外卖主图',
  poster: '促销海报',
}
const MODE_IMAGE_LIMITS = {
  menu: { min: 3, max: 20 },
  takeaway: { min: 1, max: 3 },
  poster: { min: 1, max: 3 },
}

function requestJson(url, options = {}, body, timeoutMs = 120000) {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url)
    const transport = parsedUrl.protocol === 'https:' ? https : http
    const request = transport.request(
      parsedUrl,
      {
        method: options.method || 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      },
      (response) => {
        const chunks = []
        response.on('data', (chunk) => chunks.push(chunk))
        response.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8')
          let payload = {}
          try {
            payload = text ? JSON.parse(text) : {}
          } catch {
            payload = {}
          }
          const statusCode = Number(response.statusCode || 500)
          if (statusCode < 200 || statusCode >= 300) {
            reject(
              new Error(
                payload?.error?.message ||
                  payload?.message ||
                  `AI 服务异常（${statusCode}）`,
              ),
            )
            return
          }
          resolve(payload)
        })
      },
    )
    request.setTimeout(timeoutMs, () => {
      request.destroy(new Error('AI 服务请求超时'))
    })
    request.on('error', reject)
    if (body) {
      request.write(body)
    }
    request.end()
  })
}

function parseJsonContent(content) {
  const normalized = String(content || '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim()
  return JSON.parse(normalized)
}

function normalizeDish(item, image, index) {
  const price = Number(item?.price ?? item?.suggestedPrice)
  return {
    id: `dish-${Date.now()}-${index}`,
    imageId: image.id,
    imageUrl: image.url || image.id,
    name: String(item?.name || `待确认菜品 ${index + 1}`).slice(0, 30),
    price: String(Number.isFinite(price) && price > 0 ? price : 38),
    description: String(
      item?.description || '请补充这道菜的口味与特色',
    ).slice(0, 80),
    category: String(item?.category || '菜品').slice(0, 20),
    imageValidated: true,
  }
}

function getInvalidDishImageIndexes(items) {
  return items.reduce((indexes, item, index) => {
    const rawConfidence = Number(item?.confidence)
    const confidence =
      rawConfidence > 1 ? rawConfidence / 100 : rawConfidence
    const isDishPhoto =
      item?.isDishPhoto === true || item?.isDishPhoto === 'true'
    if (
      !isDishPhoto ||
      !Number.isFinite(confidence) ||
      confidence < 0.6
    ) {
      indexes.push(index)
    }
    return indexes
  }, [])
}

function assertDishPhotos(items) {
  const invalidImageIndexes = getInvalidDishImageIndexes(items)
  if (!invalidImageIndexes.length) return

  const numbers = invalidImageIndexes.map((index) => index + 1).join('、')
  const error = new Error(
    `第 ${numbers} 张照片未识别到清晰菜品，请重新拍摄`,
  )
  error.code = 'INVALID_DISH_IMAGE'
  error.details = { invalidImageIndexes }
  throw error
}

async function downloadCloudFile(fileID, expectedDirectory = '') {
  const normalizedFileId = String(fileID || '')
  if (
    normalizedFileId.length > 1024 ||
    !normalizedFileId.startsWith('cloud://')
  ) {
    throw new Error('图片不是有效的云存储文件')
  }
  if (
    expectedDirectory &&
    !normalizedFileId.includes(`/${expectedDirectory}`)
  ) {
    throw new Error('云存储文件路径无效')
  }
  const response = await cloud.downloadFile({ fileID: normalizedFileId })
  return response.fileContent
}

function detectImageMimeType(buffer) {
  if (buffer.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) {
    return 'image/png'
  }
  if (buffer.subarray(0, 4).toString('ascii') === 'RIFF') {
    return 'image/webp'
  }
  return 'image/jpeg'
}

function getHealthStatus() {
  const sharp = require('sharp')
  return {
    ready: true,
    runtime: process.version,
    renderer: `sharp-${sharp.versions.sharp}`,
    imageEngine: `vips-${sharp.versions.vips}`,
  }
}

async function mapWithConcurrency(items, limit, mapper) {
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

async function recognizeWithQwen(mode, images, apiKey) {
  const content = [
    {
      type: 'text',
      text:
        `请按上传顺序严格审核并识别这些用于${MODE_LABELS[mode]}的图片。` +
        '只有主体清晰展示可售卖的成品菜肴、饮品或甜品才算菜品照片；电脑屏幕、人物、环境、菜单文字、包装、原材料或无法辨认的图片都不是菜品照片。' +
        '只返回 {"dishes":[{"isDishPhoto":true或false,"confidence":0到1,"reason":"简短原因","name":"菜名","suggestedPrice":数字,"description":"20字以内卖点","category":"分类"}]}，' +
        `dishes 数量必须等于 ${images.length}；不确定时 isDishPhoto 必须为 false，禁止猜测。`,
    },
  ]
  let totalBytes = 0
  const buffers = await mapWithConcurrency(images, 3, async (image) => {
    const buffer = await downloadCloudFile(
      image.id || image.imageId,
      'uploads/',
    )
    if (buffer.length > 3 * 1024 * 1024) {
      throw new Error('单张识别图片不能超过 3 MB')
    }
    totalBytes += buffer.length
    if (totalBytes > 30 * 1024 * 1024) {
      throw new Error('识别图片总大小不能超过 30 MB')
    }
    return buffer
  })
  for (const buffer of buffers) {
    content.push({
      type: 'image_url',
      image_url: {
        url: `data:${detectImageMimeType(buffer)};base64,${buffer.toString('base64')}`,
      },
    })
  }

  const baseUrl = String(
    process.env.DASHSCOPE_BASE_URL ||
      'https://dashscope.aliyuncs.com/compatible-mode/v1',
  ).replace(/\/$/, '')
  const requestBody = JSON.stringify({
    model: process.env.DASHSCOPE_VISION_MODEL || 'qwen3-vl-flash',
    temperature: 0.2,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: '你是严格的餐饮图片审核与识别助手，只返回 JSON。',
      },
      { role: 'user', content },
    ],
  })
  const response = await requestJson(
    `${baseUrl}/chat/completions`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
    },
    requestBody,
    45000,
  )
  const parsed = parseJsonContent(response?.choices?.[0]?.message?.content)
  const dishes = Array.isArray(parsed) ? parsed : parsed?.dishes
  if (!Array.isArray(dishes) || dishes.length !== images.length) {
    throw new Error('千问返回的菜品数量与图片数量不一致')
  }
  assertDishPhotos(dishes)

  return {
    dishes: dishes.map((item, index) =>
      normalizeDish(item, images[index], index),
    ),
    source: 'qwen',
  }
}

function assertImageCount(mode, images, incremental = false) {
  const imageLimits = MODE_IMAGE_LIMITS[mode]
  if (!imageLimits) throw new Error('创作模式无效')
  const min = incremental ? 1 : imageLimits.min
  if (images.length < min || images.length > imageLimits.max) {
    throw new Error(
      incremental
        ? `一次请添加 1–${imageLimits.max} 张图片`
        : `${MODE_LABELS[mode]}需上传 ${imageLimits.min}–${imageLimits.max} 张图片`,
    )
  }
}

async function recognize(payload) {
  const mode = String(payload.mode || '')
  const images = Array.isArray(payload.images) ? payload.images : []
  if (!MODE_LABELS[mode]) throw new Error('创作模式无效')
  assertImageCount(mode, images, payload.incremental === true)

  const apiKey = process.env.DASHSCOPE_API_KEY || ''
  if (!apiKey) {
    const error = new Error(
      '菜品图片检测服务尚未配置，无法验证照片，请先配置百炼 API Key',
    )
    error.code = 'DISH_VALIDATION_UNAVAILABLE'
    throw error
  }

  try {
    return await recognizeWithQwen(mode, images, apiKey)
  } catch (error) {
    if (error.code === 'INVALID_DISH_IMAGE') throw error
    console.warn(`Qwen recognition failed: ${error.message}`)
    const serviceError = new Error('菜品图片检测失败，请稍后重试')
    serviceError.code = 'DISH_VALIDATION_FAILED'
    throw serviceError
  }
}

function sanitizeJob(job) {
  return {
    jobId: job.jobId,
    jobRecordFileId: job.jobRecordFileId || '',
    status: job.status,
    progress: job.progress,
    stage: job.stage,
    variant: job.variant,
    resultUrl: job.resultUrl || '',
    resultFileId: job.resultFileId || '',
    resultType: job.resultType || '',
    width: job.width,
    height: job.height,
    error: job.error || '',
    provider: 'cloudbase',
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  }
}

async function saveJob(job) {
  const cloudPath = `jobs/${job.jobId}.json`
  const response = await cloud.uploadFile({
    cloudPath,
    fileContent: Buffer.from(JSON.stringify(job)),
  })
  return response.fileID
}

async function readJob(fileID, openid) {
  const buffer = await downloadCloudFile(fileID, 'jobs/')
  const job = JSON.parse(buffer.toString('utf8'))
  if (job.ownerOpenId !== openid) throw new Error('无权访问此生成任务')
  return job
}

async function getTemporaryUrl(fileID) {
  const response = await cloud.getTempFileURL({ fileList: [fileID] })
  return response.fileList?.[0]?.tempFileURL || fileID
}

async function createJob(payload, openid) {
  const mode = String(payload.mode || '')
  if (!MODE_LABELS[mode]) throw new Error('创作模式无效')
  const sourceLimits = MODE_IMAGE_LIMITS[mode]
  const sourceDishes = Array.isArray(payload.dishes) ? payload.dishes : []
  if (
    sourceDishes.length < sourceLimits.min ||
    sourceDishes.length > sourceLimits.max
  ) {
    throw new Error(
      `${MODE_LABELS[mode]}需上传 ${sourceLimits.min}–${sourceLimits.max} 张菜品图片`,
    )
  }
  const dishes = sourceDishes.map((dish) => ({
    imageId: String(dish.imageId || dish.imageUrl || '').slice(0, 1024),
    imageUrl: String(dish.imageUrl || dish.imageId || '').slice(0, 1024),
    name: String(dish.name || '').slice(0, 30),
    price: String(dish.price || '').slice(0, 12),
    description: String(dish.description || '').slice(0, 80),
    category: String(dish.category || '').slice(0, 20),
    imageValidated: dish.imageValidated === true,
  }))
  if (dishes.some((dish) => !dish.imageValidated)) {
    throw new Error('请先通过菜品照片检测后再生成')
  }

  const brief = {
    headline: String(payload.brief?.headline || '').trim(),
    subtitle: String(payload.brief?.subtitle || '').trim(),
    shopName: String(payload.brief?.shopName || '').trim().slice(0, 16),
    shopPhone: String(payload.brief?.shopPhone || '').trim().slice(0, 20),
  }
  if (mode === 'poster' && brief.headline.length > 8) {
    throw new Error('活动主题最多输入 8 个字')
  }
  if (mode === 'poster' && brief.subtitle.length > 14) {
    throw new Error('促销说明最多输入 14 个字')
  }

  const now = new Date().toISOString()
  const job = {
    jobId: `job-${crypto.randomUUID()}`,
    status: 'generating',
    progress: 20,
    stage: 'rendering',
    variant: Number(payload.variant || 0),
    ownerOpenId: openid,
    createdAt: now,
    updatedAt: now,
  }

  try {
    const { renderArtwork } = require('./render.cjs')
    const sourceFileIds = [
      ...new Set(
        dishes
          .map((dish) => dish.imageId || dish.imageUrl)
          .filter(Boolean),
      ),
    ]
    if (sourceFileIds.length < sourceLimits.min) {
      throw new Error(
        `${MODE_LABELS[mode]}至少需要 ${sourceLimits.min} 张不同的菜品图片`,
      )
    }
    let totalSourceBytes = 0
    const sourceLoaders = sourceFileIds.map(
      (sourceFileId) => async () => {
        const source = await downloadCloudFile(sourceFileId, 'uploads/')
        if (source.length > 8 * 1024 * 1024) {
          throw new Error('单张生成源图不能超过 8 MB')
        }
        totalSourceBytes += source.length
        if (totalSourceBytes > 30 * 1024 * 1024) {
          throw new Error('生成源图总大小不能超过 30 MB')
        }
        return source
      },
    )
    let qrBuffer = null
    try {
      qrBuffer = await getMiniProgramCodeBuffer()
    } catch (error) {
      console.warn('Official mini-program code unavailable, using fallback QR', error?.message)
    }
    const rendered = await renderArtwork(sourceLoaders, {
      mode,
      dishes,
      brief,
      template: String(payload.template || ''),
      outputSize: payload.outputSize || {},
      variant: job.variant,
      qrBuffer,
    })
    const result = await cloud.uploadFile({
      cloudPath: `generated/${job.jobId}.png`,
      fileContent: rendered.buffer,
    })
    Object.assign(job, {
      status: 'completed',
      progress: 100,
      stage: 'completed',
      resultFileId: result.fileID,
      resultUrl: await getTemporaryUrl(result.fileID),
      resultType: 'rendered',
      width: rendered.width,
      height: rendered.height,
      updatedAt: new Date().toISOString(),
    })
  } catch (error) {
    Object.assign(job, {
      status: 'failed',
      progress: 100,
      stage: 'failed',
      error: error.message || '生成失败，请稍后重试',
      updatedAt: new Date().toISOString(),
    })
  }

  job.jobRecordFileId = await saveJob(job)
  return { job: sanitizeJob(job) }
}

async function getJob(payload, openid) {
  const job = await readJob(payload.jobRecordFileId, openid)
  if (job.resultFileId) {
    job.resultUrl = await getTemporaryUrl(job.resultFileId)
  }
  job.jobRecordFileId = payload.jobRecordFileId
  return { job: sanitizeJob(job) }
}

async function getMiniProgramCodeBuffer() {
  const versions = ['trial', 'develop', 'release']
  let lastError = null
  for (const envVersion of versions) {
    try {
      const result = await cloud.openapi.wxacode.getUnlimited({
        scene: 'from=share',
        page: 'pages/index/index',
        checkPath: false,
        envVersion,
        width: 430,
      })
      if (result?.errCode && result.errCode !== 0) {
        lastError = new Error(result.errMsg || '生成小程序码失败')
        continue
      }
      if (result?.buffer) return result.buffer
    } catch (error) {
      lastError = error
    }
  }
  const error = new Error(
    lastError?.message || '无法生成小程序码，请先发布体验版或正式版',
  )
  error.code = 'WXACODE_UNAVAILABLE'
  throw error
}

async function createShareCard(payload) {
  const fileId = String(payload.resultFileId || '')
  if (!fileId.startsWith('cloud://')) {
    throw new Error('没有可分享的作品图')
  }
  const artwork = await downloadCloudFile(fileId, 'generated')
  let qrCode = null
  try {
    qrCode = await getMiniProgramCodeBuffer()
  } catch (error) {
    console.warn('Share card using fallback QR', error?.message)
    qrCode = loadFallbackQr()
  }
  const shareCard = await composeShareCard(artwork, qrCode)
  const upload = await cloud.uploadFile({
    cloudPath: `share-cards/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}.png`,
    fileContent: shareCard,
  })
  return {
    fileId: upload.fileID,
    url: await getTemporaryUrl(upload.fileID),
  }
}

async function cancelJob(payload, openid) {
  const job = await readJob(payload.jobRecordFileId, openid)
  if (['completed', 'failed', 'canceled'].includes(job.status)) {
    job.jobRecordFileId = payload.jobRecordFileId
    return { job: sanitizeJob(job) }
  }
  Object.assign(job, {
    status: 'canceled',
    stage: 'canceled',
    error: '用户已取消生成',
    updatedAt: new Date().toISOString(),
  })
  job.jobRecordFileId = await saveJob(job)
  return { job: sanitizeJob(job) }
}

exports.main = async (event) => {
  try {
    const action = String(event.action || '')
    const payload = event.payload || {}
    const openid = cloud.getWXContext().OPENID
    const actions = {
      health: () => getHealthStatus(),
      recognize: () => recognize(payload),
      createJob: () => createJob(payload, openid),
      getJob: () => getJob(payload, openid),
      cancelJob: () => cancelJob(payload, openid),
      createShareCard: () => createShareCard(payload),
    }
    if (!actions[action]) throw new Error(`不支持的操作：${action}`)
    return { ok: true, data: await actions[action]() }
  } catch (error) {
    console.error(error)
    return {
      ok: false,
      error: {
        message: error.message || '云函数暂时不可用',
        code: error.code || 'CLOUD_FUNCTION_ERROR',
        details: error.details || {},
      },
    }
  }
}
