const sharp = require('sharp')
const {
  getMenuGridLayout,
  getMinimalLayoutGeometry,
  getSourceTileLayout,
  getPosterLayoutKind,
  getQrBadgePlacement,
  buildMenuOverlayBody,
  buildTakeawayOverlayBody,
  buildPosterOverlayBody,
} = require('./layouts.cjs')
const { composeQrBadge } = require('./qrBadge.cjs')

sharp.cache(false)
sharp.concurrency(1)

const MAX_INPUT_PIXELS = 4096 * 4096

const TONE_COLORS = {
  'warm-feast': {
    accent: '#D95A31',
    deep: '#3F261E',
    secondary: '#8D6B5C',
    surface: '#FFF8F0',
  },
  minimal: {
    accent: '#B85C3A',
    deep: '#4A2E24',
    secondary: '#8F7468',
    surface: '#FFF9F2',
  },
  oriental: {
    accent: '#9C3C32',
    deep: '#3F251F',
    secondary: '#84685D',
    surface: '#FFF5E8',
  },
  sage: {
    accent: '#668251',
    deep: '#30422A',
    secondary: '#71806B',
    surface: '#F5F8EC',
  },
  peach: {
    accent: '#D85A3B',
    deep: '#5A3027',
    secondary: '#9A7166',
    surface: '#FFF3ED',
  },
  cocoa: {
    accent: '#8A5A42',
    deep: '#402B22',
    secondary: '#826E64',
    surface: '#FFF7EF',
  },
  sunny: {
    accent: '#D97923',
    deep: '#51331F',
    secondary: '#92715A',
    surface: '#FFF8DE',
  },
}

const TEMPLATE_TONES = {
  'garden-lunch': 'sage',
  'peach-bistro': 'peach',
  'handmade-market': 'cocoa',
  'takeaway-impact': 'warm-feast',
  'takeaway-clean': 'minimal',
  'takeaway-premium': 'oriental',
  'brunch-energy': 'sunny',
  'fresh-light-meal': 'sage',
  'hot-ranking': 'peach',
  'poster-festival': 'warm-feast',
  'poster-oriental': 'oriental',
  'poster-minimal': 'minimal',
  'weekend-tipsy': 'peach',
  'spring-launch': 'sage',
  'afternoon-dessert': 'cocoa',
}

const POSTER_LAYOUTS = {
  'poster-festival': 'festival',
  'poster-oriental': 'oriental',
  'poster-minimal': 'minimal',
  'weekend-tipsy': 'tipsy',
  'spring-launch': 'spring',
  'afternoon-dessert': 'dessert',
}

function getColors(template) {
  const templateKey = String(template || '')
  const tone =
    TEMPLATE_TONES[templateKey] ||
    Object.keys(TONE_COLORS).find((key) => templateKey.includes(key)) ||
    'warm-feast'
  return TONE_COLORS[tone]
}

function escapeXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

function shorten(value, length) {
  const text = String(value || '')
  return text.length > length ? `${text.slice(0, length - 1)}…` : text
}

function getShopBrandName(brief, maxLength = 12) {
  return escapeXml(
    shorten(String(brief?.shopName || '').trim() || 'AI菜单大师', maxLength),
  )
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}


async function composeSourceBackground(
  sources,
  { mode, width, height, variant = 0, template },
) {
  const maxCount = mode === 'menu' ? 20 : 3
  const shift = Math.abs(Math.round(Number(variant) || 0))
  const usableSources = (Array.isArray(sources) ? sources : [sources])
    .filter(Boolean)
    .slice(0, maxCount)
  if (usableSources.length > 1) {
    const offset = shift % usableSources.length
    usableSources.push(...usableSources.splice(0, offset))
  }
  if (!usableSources.length) {
    throw new Error('没有可用于生成的菜品图片')
  }

  const tiles = getSourceTileLayout({
    mode,
    width,
    height,
    count: usableSources.length,
    template,
  })
  const positions = ['centre', 'attention', 'entropy']
  const composites = []
  for (let index = 0; index < usableSources.length; index += 1) {
    const sourceEntry = usableSources[index]
    const source =
      typeof sourceEntry === 'function' ? await sourceEntry() : sourceEntry
    composites.push({
      input: await sharp(source, { limitInputPixels: MAX_INPUT_PIXELS })
        .rotate()
        .resize(tiles[index].width, tiles[index].height, {
          fit: 'cover',
          position: positions[(Math.abs(variant) + index) % positions.length],
        })
        .png()
        .toBuffer(),
      left: tiles[index].left,
      top: tiles[index].top,
    })
  }

  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: '#f8f1ea',
    },
  })
    .composite(composites)
    .png()
    .toBuffer()
}

function svg(width, height, body) {
  return Buffer.from(`
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="leftFade"><stop offset="0%" stop-color="#FFF9F2" stop-opacity="1"/><stop offset="68%" stop-color="#FFF9F2" stop-opacity="0.9"/><stop offset="100%" stop-color="#FFF9F2" stop-opacity="0"/></linearGradient>
        <linearGradient id="topFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FFF9F2" stop-opacity="1"/><stop offset="72%" stop-color="#FFF9F2" stop-opacity="0.88"/><stop offset="100%" stop-color="#FFF9F2" stop-opacity="0"/></linearGradient>
        <filter id="shadow" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="10" stdDeviation="14" flood-color="#5F321F" flood-opacity="0.15"/></filter>
      </defs>
      <style>text{font-family:"PingFang SC","Noto Sans CJK SC","Microsoft YaHei",sans-serif}</style>
      ${body}
    </svg>
  `)
}

function menuOverlay(width, height, input) {
  const colors = getColors(input.template)
  const dishes = input.dishes.slice(0, 20).map((dish) => ({
    name: escapeXml(shorten(dish.name, 12)),
    price: escapeXml(dish.price),
  }))
  return svg(
    width,
    height,
    buildMenuOverlayBody({
      width,
      height,
      colors,
      shopName: getShopBrandName(input.brief),
      headline: escapeXml(shorten(input.brief?.headline || '一席好味', 12)),
      subtitle: escapeXml(
        shorten(input.brief?.subtitle || '围坐一桌 · 热气上桌', 16),
      ),
      dishes,
      layout: input.template,
    }),
  )
}

function takeawayOverlay(width, height, input) {
  const colors = getColors(input.template)
  const dish = input.dishes[0] || {}
  return svg(
    width,
    height,
    buildTakeawayOverlayBody({
      width,
      height,
      colors,
      shopName: getShopBrandName(input.brief),
      headline: escapeXml(
        shorten(input.brief?.headline || dish.name || '今日必点', 10),
      ),
      subtitle: escapeXml(
        shorten(input.brief?.subtitle || dish.description || '现点现做', 12),
      ),
      dishName: escapeXml(shorten(dish.name, 10)),
      price: escapeXml(dish.price || 0),
      layout: input.template,
    }),
  )
}

function posterOverlay(width, height, input) {
  const colors = getColors(input.template)
  const dish = input.dishes[0] || {}
  return svg(
    width,
    height,
    buildPosterOverlayBody({
      width,
      height,
      colors,
      shopName: getShopBrandName(input.brief),
      headline: escapeXml(shorten(input.brief?.headline || '限时钜惠', 8)),
      subtitle: escapeXml(
        shorten(input.brief?.subtitle || '限定美味 · 欢迎到店', 14),
      ),
      dishName: escapeXml(shorten(dish.name || '主推菜品', 10)),
      price: escapeXml(dish.price || 0),
      layout: input.template,
    }),
  )
}

async function renderArtwork(sources, input) {
  const width = Math.round(Number(input.outputSize?.width) || 1242)
  const height = Math.round(Number(input.outputSize?.height) || 1656)
  if (width < 300 || height < 300 || width > 2048 || height > 2048) {
    throw new Error('低成本云函数模式支持 300–2048 px 输出')
  }

  const builders = {
    menu: menuOverlay,
    takeaway: takeawayOverlay,
    poster: posterOverlay,
  }
  const variant = Math.abs(Math.round(Number(input.variant || 0))) % 3
  const looks = [
    { saturation: 0.96, brightness: 1.04 },
    { saturation: 1.06, brightness: 1.07 },
    { saturation: 0.9, brightness: 1.02 },
  ]
  const overlay = (builders[input.mode] || menuOverlay)(width, height, input)
  const background = await composeSourceBackground(sources, {
    mode: input.mode,
    width,
    height,
    variant,
    template: input.template,
  })
  const qrBadge = await composeQrBadge({
    width,
    height,
    qrBuffer: input.qrBuffer,
    placement: getQrBadgePlacement({
      width,
      height,
      mode: input.mode,
      template: input.template,
    }),
  })
  const buffer = await sharp(background, {
    limitInputPixels: MAX_INPUT_PIXELS,
  })
    .modulate(looks[variant])
    .composite([
      { input: overlay, top: 0, left: 0 },
      qrBadge,
    ])
    .png({ compressionLevel: 9 })
    .toBuffer()

  return { buffer, width, height }
}

module.exports = {
  renderArtwork,
  __test: {
    composeSourceBackground,
    getMenuGridLayout,
    getMinimalLayoutGeometry,
    getSourceTileLayout,
    posterOverlay,
  },
}
