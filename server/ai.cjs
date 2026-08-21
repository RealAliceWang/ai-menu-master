const fs = require('node:fs/promises')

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

function getAiConfig() {
  const dashscopeApiKey = process.env.DASHSCOPE_API_KEY || ''
  const defaultBaseUrl = dashscopeApiKey
    ? process.env.DASHSCOPE_BASE_URL ||
      'https://dashscope.aliyuncs.com/compatible-mode/v1'
    : 'https://api.openai.com/v1'
  return {
    baseUrl: (process.env.AI_API_BASE_URL || defaultBaseUrl).replace(/\/$/, ''),
    apiKey: process.env.AI_API_KEY || dashscopeApiKey,
    visionModel:
      process.env.AI_VISION_MODEL ||
      process.env.DASHSCOPE_VISION_MODEL ||
      (dashscopeApiKey ? 'qwen3-vl-flash' : ''),
    imageModel: process.env.AI_IMAGE_MODEL || '',
    imageSize: process.env.AI_IMAGE_SIZE || '1024x1024',
    allowLocalFallback:
      String(process.env.AI_LOCAL_FALLBACK || 'true').toLowerCase() === 'true',
    allowUnverifiedImages:
      String(process.env.AI_ALLOW_UNVERIFIED_IMAGES || 'false').toLowerCase() ===
      'true',
  }
}

async function fetchJson(url, options = {}, timeoutMs = 120000) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    })
    const payload = await response.json().catch(() => ({}))
    if (!response.ok) {
      const message =
        payload?.error?.message || payload?.message || `AI service error ${response.status}`
      throw new Error(message)
    }
    return payload
  } finally {
    clearTimeout(timeout)
  }
}

function parseJsonContent(content) {
  const normalized = String(content || '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim()
  return JSON.parse(normalized)
}

function normalizeDish(item, image, index) {
  const suggestedPrice = Number(item?.price ?? item?.suggestedPrice)
  return {
    id: `dish-${Date.now()}-${index}`,
    imageId: image.id,
    imageUrl: image.url,
    name: String(item?.name || `待确认菜品 ${index + 1}`).slice(0, 30),
    price: String(Number.isFinite(suggestedPrice) && suggestedPrice > 0 ? suggestedPrice : 38),
    description: String(
      item?.description || '请补充这道菜的口味与特色',
    ).slice(0, 80),
    category: String(item?.category || '菜品').slice(0, 20),
    imageValidated: true,
  }
}

function createLocalFallbackDishes(images) {
  return images.map((image, index) =>
    normalizeDish(
      {
        name: `待确认菜品 ${index + 1}`,
        price: 38,
        description: 'AI 服务未配置，请确认菜名、价格与卖点',
        category: '待确认',
      },
      image,
      index,
    ),
  )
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
  error.status = 422
  error.code = 'INVALID_DISH_IMAGE'
  error.details = { invalidImageIndexes }
  throw error
}

async function imageToDataUrl(image) {
  const buffer = await fs.readFile(image.filePath)
  return `data:${image.mimeType || 'image/jpeg'};base64,${buffer.toString('base64')}`
}

async function recognizeWithVision(mode, images, config) {
  const imageContent = []
  for (const [index, image] of images.entries()) {
    imageContent.push({
      type: 'text',
      text: `图片 ${index + 1}`,
    })
    imageContent.push({
      type: 'image_url',
      image_url: {
        url: await imageToDataUrl(image),
        detail: 'high',
      },
    })
  }

  const payload = await fetchJson(
    `${config.baseUrl}/chat/completions`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: config.visionModel,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              '你是严格的餐饮图片审核与识别助手。只有主体清晰展示可售卖的成品菜肴、饮品或甜品，才算菜品照片。电脑屏幕、人物、环境、菜单文字、包装、原材料或无法辨认的图片都必须判定为非菜品。只返回 JSON，不要输出 Markdown。',
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text:
                  `请按上传顺序审核并识别这些用于${MODE_LABELS[mode] || '餐饮设计'}的图片。` +
                  '返回 {"dishes":[{"isDishPhoto":true或false,"confidence":0到1,"reason":"简短原因","name":"菜名","suggestedPrice":数字,"description":"20字以内卖点","category":"分类"}]}。' +
                  `dishes 数量必须等于 ${images.length}；不确定时 isDishPhoto 必须为 false，禁止把非菜品猜成菜品。`,
              },
              ...imageContent,
            ],
          },
        ],
      }),
    },
    180000,
  )

  const content = payload?.choices?.[0]?.message?.content
  const parsed = parseJsonContent(content)
  const dishes = Array.isArray(parsed) ? parsed : parsed?.dishes
  if (!Array.isArray(dishes) || dishes.length !== images.length) {
    throw new Error('AI 返回的菜品数量与图片数量不一致')
  }
  assertDishPhotos(dishes)

  return dishes.map((item, index) => normalizeDish(item, images[index], index))
}

async function recognizeDishes({ mode, images }) {
  const config = getAiConfig()
  if (config.apiKey && config.visionModel) {
    return {
      dishes: await recognizeWithVision(mode, images, config),
      source: 'ai',
    }
  }

  if (!config.allowLocalFallback) {
    const error = new Error('AI 识别服务尚未配置')
    error.status = 503
    error.code = 'DISH_VALIDATION_UNAVAILABLE'
    throw error
  }

  if (!config.allowUnverifiedImages) {
    const error = new Error(
      '菜品图片检测服务尚未配置，无法验证照片，请先配置视觉模型',
    )
    error.status = 503
    error.code = 'DISH_VALIDATION_UNAVAILABLE'
    throw error
  }

  return {
    dishes: createLocalFallbackDishes(images),
    source: 'local-fallback',
  }
}

function buildScenePrompt({ mode, dishes, brief, variant }) {
  const names = dishes
    .slice(0, 5)
    .map((item) => item.name)
    .filter(Boolean)
    .join('、')
  const headline = brief?.headline || ''

  return [
    'Create a premium commercial food photography background.',
    'Light mode, warm natural window light, inviting restaurant atmosphere, a visual story, realistic food texture.',
    `Use case: ${MODE_LABELS[mode] || 'restaurant design'}.`,
    names ? `Featured dishes: ${names}.` : '',
    headline ? `Campaign mood: ${headline}.` : '',
    `Variation: ${Number(variant || 0) + 1}.`,
    'No text, no letters, no logo, no watermark, leave clean negative space for typography.',
  ]
    .filter(Boolean)
    .join(' ')
}

async function generateSceneImage(input) {
  const config = getAiConfig()
  if (!config.apiKey || !config.imageModel) return null

  const payload = await fetchJson(
    `${config.baseUrl}/images/generations`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: config.imageModel,
        prompt: buildScenePrompt(input),
        n: 1,
        size: config.imageSize,
        response_format: 'b64_json',
      }),
    },
    240000,
  )

  const result = payload?.data?.[0]
  if (result?.b64_json) {
    return Buffer.from(result.b64_json, 'base64')
  }
  if (result?.url) {
    const response = await fetch(result.url)
    if (!response.ok) throw new Error('AI 场景图片下载失败')
    return Buffer.from(await response.arrayBuffer())
  }
  throw new Error('AI 图片服务未返回可用图片')
}

module.exports = {
  MODE_IMAGE_LIMITS,
  MODE_LABELS,
  generateSceneImage,
  getInvalidDishImageIndexes,
  recognizeDishes,
}
