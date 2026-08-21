const crypto = require('node:crypto')
const fs = require('node:fs')
const fsPromises = require('node:fs/promises')
const path = require('node:path')
const express = require('express')
const multer = require('multer')
const sharp = require('sharp')
const { loadEnvFile } = require('./env.cjs')
const { MODE_IMAGE_LIMITS, MODE_LABELS, recognizeDishes } = require('./ai.cjs')
const { renderArtwork } = require('./render.cjs')

loadEnvFile()

const app = express()
const port = Number(process.env.API_PORT || 8787)
const dataDirectory = path.resolve(__dirname, 'data')
const rawDirectory = path.join(dataDirectory, 'raw')
const uploadDirectory = path.join(dataDirectory, 'uploads')
const generatedDirectory = path.join(dataDirectory, 'generated')
const jobs = new Map()

for (const directory of [rawDirectory, uploadDirectory, generatedDirectory]) {
  fs.mkdirSync(directory, { recursive: true })
}

class AppError extends Error {
  constructor(message, status = 400) {
    super(message)
    this.status = status
  }
}

const storage = multer.diskStorage({
  destination: rawDirectory,
  filename: (_request, file, callback) => {
    const extension = path.extname(file.originalname || '').slice(0, 10)
    callback(null, `${crypto.randomUUID()}${extension}`)
  },
})

const upload = multer({
  storage,
  limits: {
    fileSize: 12 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_request, file, callback) => {
    if (!String(file.mimetype || '').startsWith('image/')) {
      callback(new AppError('仅支持图片文件'))
      return
    }
    callback(null, true)
  },
})

app.set('trust proxy', 1)
app.use(express.json({ limit: '2mb' }))
app.use((request, response, next) => {
  response.set('Access-Control-Allow-Origin', process.env.CORS_ORIGIN || '*')
  response.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  response.set('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS')
  if (request.method === 'OPTIONS') {
    response.sendStatus(204)
    return
  }
  next()
})
app.use('/files/uploads', express.static(uploadDirectory))
app.use('/files/generated', express.static(generatedDirectory))

function publicBaseUrl(request) {
  return String(
    process.env.PUBLIC_BASE_URL || `${request.protocol}://${request.get('host')}`,
  ).replace(/\/$/, '')
}

function publicFileUrl(baseUrl, type, filename) {
  return `${baseUrl}/files/${type}/${encodeURIComponent(filename)}`
}

function getReferenceId(reference) {
  const directId = String(reference?.id || reference?.imageId || '')
  if (directId) return path.basename(directId)

  try {
    const url = new URL(String(reference?.url || reference?.imageUrl || ''))
    return path.basename(decodeURIComponent(url.pathname))
  } catch {
    return ''
  }
}

async function resolveUploadedImage(reference, baseUrl) {
  const id = getReferenceId(reference)
  if (!id) throw new AppError('图片标识无效')

  const filePath = path.join(uploadDirectory, id)
  try {
    await fsPromises.access(filePath)
  } catch {
    throw new AppError(`找不到上传图片：${id}`, 404)
  }

  return {
    id,
    filePath,
    mimeType: 'image/jpeg',
    url: publicFileUrl(baseUrl, 'uploads', id),
  }
}

function sanitizeOutputSize(outputSize) {
  const width = Number(outputSize?.width)
  const height = Number(outputSize?.height)
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width < 300 ||
    height < 300 ||
    width > 4096 ||
    height > 4096
  ) {
    throw new AppError('输出尺寸需在 300–4096 px 之间')
  }
  return {
    ...outputSize,
    width: Math.round(width),
    height: Math.round(height),
  }
}

function sanitizeBrief(mode, brief) {
  const normalized = {
    headline: String(brief?.headline || '').trim(),
    subtitle: String(brief?.subtitle || '').trim(),
    shopName: String(brief?.shopName || '').trim().slice(0, 16),
    shopPhone: String(brief?.shopPhone || '').trim().slice(0, 20),
  }
  if (mode === 'poster') {
    if (normalized.headline.length > 8) {
      throw new AppError('活动主题最多输入 8 个字')
    }
    if (normalized.subtitle.length > 14) {
      throw new AppError('促销说明最多输入 14 个字')
    }
  }
  return normalized
}

function serializeJob(job) {
  return {
    jobId: job.jobId,
    status: job.status,
    progress: job.progress,
    stage: job.stage,
    variant: job.variant,
    resultUrl: job.resultUrl || '',
    resultType: job.resultType || '',
    width: job.width,
    height: job.height,
    error: job.error || '',
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  }
}

function updateJob(job, patch) {
  if (job.status === 'canceled') return
  Object.assign(job, patch, { updatedAt: new Date().toISOString() })
}

function assertJobActive(job) {
  if (job.status === 'canceled') {
    throw new AppError('生成任务已取消', 409)
  }
}

async function processJob(job) {
  try {
    updateJob(job, { status: 'generating', progress: 12, stage: 'analyzing' })
    await new Promise((resolve) => setTimeout(resolve, 250))
    assertJobActive(job)

    const seenImageReferences = new Set()
    const imageReferences = job.input.dishes
      .map((dish) => ({ id: dish.imageId, imageUrl: dish.imageUrl }))
      .filter((item) => item.id || item.imageUrl)
      .filter((item) => {
        const key = item.id || item.imageUrl
        if (seenImageReferences.has(key)) return false
        seenImageReferences.add(key)
        return true
      })
    const minimumSourceCount = job.input.mode === 'menu' ? 3 : 1
    if (imageReferences.length < minimumSourceCount) {
      throw new AppError(
        `${MODE_LABELS[job.input.mode]}至少需要 ${minimumSourceCount} 张不同的菜品图片`,
      )
    }
    updateJob(job, { progress: 34, stage: 'layout' })
    const sourceImages = []
    for (const reference of imageReferences) {
      sourceImages.push(
        await resolveUploadedImage(reference, job.input.publicBaseUrl),
      )
    }
    if (!sourceImages.length) {
      throw new AppError('没有可用于生成的菜品图片')
    }

    assertJobActive(job)

    updateJob(job, { progress: 72, stage: 'rendering' })
    const filename = `${job.jobId}.png`
    const outputPath = path.join(generatedDirectory, filename)
    const size = await renderArtwork({
      sources: sourceImages.map((item) => item.filePath),
      outputPath,
      mode: job.input.mode,
      dishes: job.input.dishes,
      brief: job.input.brief,
      template: job.input.template,
      outputSize: job.input.outputSize,
      variant: job.variant,
    })
    assertJobActive(job)

    updateJob(job, {
      status: 'completed',
      progress: 100,
      stage: 'completed',
      resultUrl: publicFileUrl(
        job.input.publicBaseUrl,
        'generated',
        filename,
      ),
      resultType: 'rendered',
      width: size.width,
      height: size.height,
    })
  } catch (error) {
    if (job.status === 'canceled') return
    console.error(error)
    updateJob(job, {
      status: 'failed',
      stage: 'failed',
      error: error.message || '生成失败，请稍后重试',
    })
  }
}

app.get('/api/health', (_request, response) => {
  response.json({
    ok: true,
    aiRecognitionConfigured: Boolean(
      (process.env.AI_API_KEY && process.env.AI_VISION_MODEL) ||
        process.env.DASHSCOPE_API_KEY,
    ),
    aiImageConfigured: Boolean(
      process.env.AI_API_KEY && process.env.AI_IMAGE_MODEL,
    ),
    localFallback:
      String(process.env.AI_LOCAL_FALLBACK || 'true').toLowerCase() === 'true',
    unverifiedImagesAllowed:
      String(process.env.AI_ALLOW_UNVERIFIED_IMAGES || 'false').toLowerCase() ===
      'true',
  })
})

app.post('/api/uploads', upload.single('file'), async (request, response) => {
  if (!request.file) throw new AppError('请选择图片文件')

  const filename = `${crypto.randomUUID()}.jpg`
  const outputPath = path.join(uploadDirectory, filename)
  try {
    await sharp(request.file.path)
      .rotate()
      .resize(1600, 1600, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .jpeg({ quality: 88, mozjpeg: true })
      .toFile(outputPath)
  } finally {
    await fsPromises.rm(request.file.path, { force: true })
  }

  response.status(201).json({
    file: {
      id: filename,
      url: publicFileUrl(publicBaseUrl(request), 'uploads', filename),
    },
  })
})

app.post('/api/recognize', async (request, response) => {
  const mode = String(request.body?.mode || '')
  const references = Array.isArray(request.body?.images)
    ? request.body.images
    : []
  if (!MODE_LABELS[mode]) {
    throw new AppError('创作模式无效')
  }
  const imageLimits = MODE_IMAGE_LIMITS[mode]
  const min = request.body?.incremental === true ? 1 : imageLimits.min
  if (references.length < min || references.length > imageLimits.max) {
    throw new AppError(
      request.body?.incremental === true
        ? `一次请添加 1–${imageLimits.max} 张图片`
        : `${MODE_LABELS[mode]}需上传 ${imageLimits.min}–${imageLimits.max} 张图片`,
    )
  }

  const images = []
  for (const reference of references) {
    images.push(await resolveUploadedImage(reference, publicBaseUrl(request)))
  }
  response.json(await recognizeDishes({ mode, images }))
})

app.post('/api/jobs', async (request, response) => {
  const input = request.body || {}
  if (!MODE_LABELS[input.mode]) {
    throw new AppError('创作模式无效')
  }
  if (!Array.isArray(input.dishes) || !input.dishes.length) {
    throw new AppError('请至少提供一道菜品')
  }
  const sourceLimits = MODE_IMAGE_LIMITS[input.mode]
  if (
    input.dishes.length < sourceLimits.min ||
    input.dishes.length > sourceLimits.max
  ) {
    throw new AppError(
      `${MODE_LABELS[input.mode]}需上传 ${sourceLimits.min}–${sourceLimits.max} 张菜品图片`,
    )
  }
  if (input.dishes.some((dish) => dish.imageValidated !== true)) {
    throw new AppError('请先通过菜品照片检测后再生成')
  }

  const outputSize = sanitizeOutputSize(input.outputSize)
  const brief = sanitizeBrief(input.mode, input.brief)
  const now = new Date().toISOString()
  const job = {
    jobId: `job-${crypto.randomUUID()}`,
    status: 'queued',
    progress: 4,
    stage: 'queued',
    variant: Number(input.variant || 0),
    createdAt: now,
    updatedAt: now,
    input: {
      mode: input.mode,
      dishes: input.dishes.slice(0, 20),
      brief,
      template: String(input.template || ''),
      outputSize,
      publicBaseUrl: publicBaseUrl(request),
    },
  }
  jobs.set(job.jobId, job)
  void processJob(job)
  response.status(202).json({ job: serializeJob(job) })
})

app.get('/api/jobs/:jobId', (request, response) => {
  const job = jobs.get(request.params.jobId)
  if (!job) throw new AppError('生成任务不存在或已过期', 404)
  response.json({ job: serializeJob(job) })
})

app.delete('/api/jobs/:jobId', (request, response) => {
  const job = jobs.get(request.params.jobId)
  if (!job) throw new AppError('生成任务不存在或已过期', 404)
  updateJob(job, {
    status: 'canceled',
    stage: 'canceled',
    error: '用户已取消生成',
  })
  response.status(204).send()
})

app.use((request, response) => {
  response.status(404).json({
    error: {
      message: `接口不存在：${request.method} ${request.path}`,
    },
  })
})

app.use((error, _request, response, _next) => {
  const status =
    error instanceof multer.MulterError
      ? 400
      : Number(error.status || error.statusCode || 500)
  if (status >= 500) console.error(error)
  response.status(status).json({
    error: {
      message: error.message || '服务暂时不可用',
      code: error.code || 'API_ERROR',
      details: error.details || {},
    },
  })
})

app.listen(port, '0.0.0.0', () => {
  console.log(`AI Menu Master API running at http://localhost:${port}`)
})
