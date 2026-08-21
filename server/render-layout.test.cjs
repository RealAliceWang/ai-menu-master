const assert = require('node:assert/strict')
const test = require('node:test')
const sharp = require('sharp')
const cloudRenderer = require('../cloudfunctions/ai-menu-api/render.cjs')
const localRenderer = require('./render.cjs')
const {
  buildMenuOverlayBody,
  buildTakeawayOverlayBody,
} = require('../cloudfunctions/ai-menu-api/layouts.cjs')

const POSTER_TEMPLATES = [
  'poster-festival',
  'poster-oriental',
  'poster-minimal',
  'weekend-tipsy',
  'spring-launch',
  'afternoon-dessert',
]

const renderers = [
  [
    'cloud',
    cloudRenderer.__test,
    (height) => ({
      listTop: Math.round(height * 0.6),
      listBottom: Math.round(height * 0.94),
    }),
  ],
  [
    'local',
    localRenderer.__test,
    (height) => ({
      listTop:
        Math.round(height * 0.47) +
        Math.round(height * 0.045) +
        Math.round(height * 0.07),
      listBottom: height - Math.round(height * 0.06),
    }),
  ],
]

function rectanglesOverlap(first, second) {
  return !(
    first.x + first.width <= second.x ||
    second.x + second.width <= first.x ||
    first.y + first.height <= second.y ||
    second.y + second.height <= first.y
  )
}

async function createSolidImage(color) {
  return sharp({
    create: {
      width: 80,
      height: 80,
      channels: 3,
      background: color,
    },
  })
    .png()
    .toBuffer()
}

async function readPixel(buffer, x, y) {
  const { data } = await sharp(buffer)
    .extract({ left: x, top: y, width: 1, height: 1 })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  return Array.from(data)
}

for (const [name, helpers, getMenuBounds] of renderers) {
  test(`${name} menu layout keeps 20 dishes inside preset canvases`, () => {
    for (const [width, height] of [
      [1920, 1080],
      [1242, 1656],
    ]) {
      const { listTop, listBottom } = getMenuBounds(height)
      const margin = Math.round(width * 0.055)
      const layout = helpers.getMenuGridLayout({
        width,
        height,
        margin,
        listTop,
        listBottom,
        dishCount: 20,
        maxFontSize: 40,
      })

      assert.ok(layout.columns >= 2)
      assert.ok(
        listTop + layout.rowsPerColumn * layout.rowHeight <= listBottom,
      )
      assert.ok(layout.fontSize >= 14)
    }
  })

  test(`${name} minimal landscape layout keeps QR inside the copy column`, () => {
    const width = 1920
    const height = 1080
    const margin = Math.round(width * 0.07)
    const geometry = helpers.getMinimalLayoutGeometry({
      width,
      height,
      margin,
      isLandscape: true,
    })
    const panel = {
      x: 0,
      y: geometry.panelY,
      width: geometry.panelWidth,
      height: geometry.panelHeight,
    }
    const cta = {
      x: geometry.ctaX,
      y: geometry.ctaY,
      width: geometry.ctaWidth,
      height: geometry.ctaHeight,
    }

    assert.ok(cta.x >= panel.x)
    assert.ok(cta.x + cta.width <= panel.x + panel.width)
    assert.ok(cta.y + cta.height <= panel.y + panel.height)
    assert.ok(panel.width < width * 0.5)
  })

  test(`${name} source layout keeps every uploaded photo inside one canvas`, () => {
    for (const [mode, count] of [
      ['menu', 3],
      ['menu', 20],
      ['takeaway', 3],
      ['poster', 3],
    ]) {
      const tiles = helpers.getSourceTileLayout({
        mode,
        width: 1200,
        height: 900,
        count,
      })

      assert.equal(tiles.length, count)
      for (const tile of tiles) {
        assert.ok(tile.width > 0)
        assert.ok(tile.height > 0)
        assert.ok(tile.left >= 0)
        assert.ok(tile.top >= 0)
        assert.ok(tile.left + tile.width <= 1200)
        assert.ok(tile.top + tile.height <= 900)
      }
    }
  })

  test(`${name} source composer preserves all three uploaded photos`, async () => {
    const sources = await Promise.all([
      createSolidImage('#ff0000'),
      createSolidImage('#00ff00'),
      createSolidImage('#0000ff'),
    ])
    const width = 600
    const height = 450

    for (const mode of ['menu', 'takeaway', 'poster']) {
      let loaderCalls = 0
      const sourceInputs =
        mode === 'poster'
          ? sources.map((source) => async () => {
              loaderCalls += 1
              return source
            })
          : sources
      const tiles = helpers.getSourceTileLayout({
        mode,
        width,
        height,
        count: sources.length,
      })
      const background = await helpers.composeSourceBackground(sourceInputs, {
        mode,
        width,
        height,
        variant: 0,
      })
      const pixels = await Promise.all(
        tiles.map((tile) =>
          readPixel(
            background,
            tile.left + Math.floor(tile.width / 2),
            tile.top + Math.floor(tile.height / 2),
          ),
        ),
      )

      assert.deepEqual(pixels, [
        [255, 0, 0],
        [0, 255, 0],
        [0, 0, 255],
      ])
      if (mode === 'poster') assert.equal(loaderCalls, sources.length)
    }
  })

  test(`${name} poster layouts always print the shop name`, () => {
    const shopName = '巷口小馆'
    const brief = {
      shopName,
      headline: '限时钜惠',
      subtitle: '主推菜品限时优惠',
    }
    const dishes = [{ name: '招牌菜', price: 42 }]

    for (const template of POSTER_TEMPLATES) {
      const svg =
        name === 'cloud'
          ? helpers.posterOverlay(1920, 1080, { brief, dishes, template })
          : helpers.buildPosterOverlay({
              width: 1920,
              height: 1080,
              dishes,
              brief,
              template,
            })

      assert.match(String(svg), new RegExp(shopName))
      assert.doesNotMatch(String(svg), /CREAM SELECTION|东方雅宴|周末微醺|春日上新/)
      if (template === 'afternoon-dessert') {
        assert.doesNotMatch(
          String(svg),
          /<circle[^/]*\/>\s*<text[^>]*>巷口小馆/,
        )
      }
    }
  })
}

test('dessert photo tiles leave most of the canvas for dishes', () => {
  const tiles = require('../cloudfunctions/ai-menu-api/layouts.cjs').getSourceTileLayout({
    mode: 'poster',
    width: 1242,
    height: 1656,
    count: 2,
    template: 'afternoon-dessert',
  })
  const area = tiles.reduce((sum, tile) => sum + tile.width * tile.height, 0)
  assert.ok(area / (1242 * 1656) >= 0.5)
})

test('menu and takeaway layouts always print the shop name', () => {
  const shopName = '巷口小馆'
  const colors = {
    accent: '#C45C26',
    deep: '#3D2B22',
    secondary: '#8D6B5C',
    surface: '#FFF8F0',
  }

  const menuSvg = buildMenuOverlayBody({
    width: 1242,
    height: 1656,
    colors,
    shopName,
    headline: '一席好味',
    subtitle: '围坐一桌',
    dishes: [{ name: '招牌菜', price: 42 }],
    layout: 'handmade-market',
  })
  const takeawaySvg = buildTakeawayOverlayBody({
    width: 1242,
    height: 1242,
    colors,
    shopName,
    headline: '今日必点',
    subtitle: '现点现做',
    dishName: '招牌菜',
    price: 42,
    layout: 'hot-ranking',
  })

  assert.match(menuSvg, new RegExp(shopName))
  assert.match(takeawaySvg, new RegExp(shopName))
  assert.doesNotMatch(takeawaySvg, /热卖红榜/)
})

test('QR badge sits inside the artwork canvas', async () => {
  const { composeQrBadge } = require('./qrBadge.cjs')
  const width = 1242
  const height = 1656
  const badge = await composeQrBadge({ width, height })
  const meta = await sharp(badge.input).metadata()
  assert.ok(meta.width > 100)
  assert.ok(meta.height > 100)
  assert.ok(badge.left >= 0)
  assert.ok(badge.top >= 0)
  assert.ok(badge.left + meta.width <= width)
  assert.ok(badge.top + meta.height <= height)
})
