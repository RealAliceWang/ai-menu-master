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
} = require('../cloudfunctions/ai-menu-api/layouts.cjs')
const { composeQrBadge } = require('./qrBadge.cjs')

const MAX_INPUT_PIXELS = 4096 * 4096

const TONE_COLORS = {
  minimal: { accent: '#B85C3A', deep: '#4A2E24', soft: '#FFF9F2' },
  oriental: { accent: '#9C3C32', deep: '#3F251F', soft: '#FFF5E8' },
  sage: { accent: '#668251', deep: '#30422A', soft: '#F5F8EC' },
  peach: { accent: '#D85A3B', deep: '#5A3027', soft: '#FFF3ED' },
  cocoa: { accent: '#8A5A42', deep: '#402B22', soft: '#FFF7EF' },
  sunny: { accent: '#D97923', deep: '#51331F', soft: '#FFF8DE' },
  default: { accent: '#D95A31', deep: '#3F261E', soft: '#FFF8F0' },
}

const TEMPLATE_TONES = {
  'garden-lunch': 'sage',
  'peach-bistro': 'peach',
  'handmade-market': 'cocoa',
  'takeaway-impact': 'default',
  'takeaway-clean': 'minimal',
  'takeaway-premium': 'oriental',
  'brunch-energy': 'sunny',
  'fresh-light-meal': 'sage',
  'hot-ranking': 'peach',
  'poster-festival': 'default',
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

function escapeXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

function shorten(value, maxLength) {
  const text = String(value || '')
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text
}

function getShopBrandName(brief, maxLength = 12) {
  return escapeXml(shorten(String(brief?.shopName || '').trim() || 'AI菜单大师', maxLength))
}

function getTone(template) {
  const templateKey = String(template || '')
  const key =
    TEMPLATE_TONES[templateKey] ||
    Object.keys(TONE_COLORS).find((tone) => templateKey.includes(tone))
  return TONE_COLORS[key] || TONE_COLORS.default
}

function svgDocument(width, height, content) {
  return Buffer.from(`
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="lightFade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#FFF9F2" stop-opacity="0.99"/>
          <stop offset="55%" stop-color="#FFF9F2" stop-opacity="0.88"/>
          <stop offset="100%" stop-color="#FFF9F2" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="leftFade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#FFF9F2" stop-opacity="1"/>
          <stop offset="68%" stop-color="#FFF9F2" stop-opacity="0.9"/>
          <stop offset="100%" stop-color="#FFF9F2" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="topFade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFF9F2" stop-opacity="1"/>
          <stop offset="60%" stop-color="#FFF9F2" stop-opacity="0.9"/>
          <stop offset="100%" stop-color="#FFF9F2" stop-opacity="0"/>
        </linearGradient>
        <filter id="shadow" x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow dx="0" dy="12" stdDeviation="18" flood-color="#5F321F" flood-opacity="0.16"/>
        </filter>
      </defs>
      <style>
        text { font-family: "PingFang SC", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif; }
      </style>
      ${content}
    </svg>
  `)
}

function toOverlayColors(tone) {
  return {
    accent: tone.accent,
    deep: tone.deep,
    secondary: '#8D6B5C',
    surface: tone.soft || '#FFF8F0',
  }
}

function buildMenuOverlay({ width, height, dishes, brief, template }) {
  const colors = toOverlayColors(getTone(template))
  return svgDocument(
    width,
    height,
    buildMenuOverlayBody({
      width,
      height,
      colors,
      shopName: getShopBrandName(brief),
      headline: escapeXml(shorten(brief?.headline || '一席好味', 12)),
      subtitle: escapeXml(shorten(brief?.subtitle || '围坐一桌 · 热气上桌', 16)),
      dishes: dishes.slice(0, 20).map((dish) => ({
        name: escapeXml(shorten(dish.name, 12)),
        price: escapeXml(dish.price),
      })),
      layout: template,
    }),
  )
}

function buildTakeawayOverlay({ width, height, dishes, brief, template }) {
  const colors = toOverlayColors(getTone(template))
  const dish = dishes[0] || {}
  return svgDocument(
    width,
    height,
    buildTakeawayOverlayBody({
      width,
      height,
      colors,
      shopName: getShopBrandName(brief),
      headline: escapeXml(shorten(brief?.headline || '今日必点', 9)),
      subtitle: escapeXml(
        shorten(brief?.subtitle || dish.description || '现点现做 · 暖心送达', 12),
      ),
      dishName: escapeXml(shorten(dish.name, 10)),
      price: escapeXml(dish.price || 0),
      layout: template,
    }),
  )
}

function buildPosterOverlay({ width, height, dishes, brief, template }) {
  const colors = toOverlayColors(getTone(template))
  const dish = dishes[0] || {}
  return svgDocument(
    width,
    height,
    buildPosterOverlayBody({
      width,
      height,
      colors,
      shopName: getShopBrandName(brief),
      headline: escapeXml(shorten(brief?.headline || '限时钜惠', 8)),
      subtitle: escapeXml(
        shorten(brief?.subtitle || '限定美味 · 欢迎到店', 14),
      ),
      dishName: escapeXml(shorten(dish.name || '主推菜品', 10)),
      price: escapeXml(dish.price || 0),
      layout: template,
    }),
  )
}


async function renderArtwork({
  source,
  sources,
  outputPath,
  mode,
  dishes,
  brief,
  template,
  outputSize,
  variant = 0,
  qrBuffer,
}) {
  const width = clamp(Math.round(Number(outputSize?.width) || 1242), 300, 4096)
  const height = clamp(Math.round(Number(outputSize?.height) || 1656), 300, 4096)
  const overlayBuilders = {
    menu: buildMenuOverlay,
    takeaway: buildTakeawayOverlay,
    poster: buildPosterOverlay,
  }
  const buildOverlay = overlayBuilders[mode] || buildMenuOverlay
  const overlay = buildOverlay({
    width,
    height,
    dishes,
    brief,
    template,
  })
  const background = await composeSourceBackground(
    sources?.length ? sources : [source],
    { mode, width, height, variant, template },
  )
  const look = [
    { saturation: 0.96, brightness: 1.04 },
    { saturation: 1.06, brightness: 1.07 },
    { saturation: 0.9, brightness: 1.02 },
  ][Math.abs(Math.round(Number(variant) || 0)) % 3]

  const qrBadge = await composeQrBadge({
    width,
    height,
    qrBuffer,
    placement: getQrBadgePlacement({ width, height, mode, template }),
  })

  await sharp(background)
    .modulate(look)
    .composite([
      { input: overlay, top: 0, left: 0 },
      qrBadge,
    ])
    .png({ compressionLevel: 9 })
    .toFile(outputPath)

  return { width, height }
}

module.exports = {
  renderArtwork,
  __test: {
    composeSourceBackground,
    getMenuGridLayout,
    getMinimalLayoutGeometry,
    getSourceTileLayout,
    buildPosterOverlay,
  },
}
