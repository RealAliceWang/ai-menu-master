function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

const MENU_LAYOUTS = {
  'warm-feast': 'hero-top',
  oriental: 'split-left',
  minimal: 'strip-top',
  'garden-lunch': 'mosaic-top',
  'peach-bistro': 'hero-bottom',
  'handmade-market': 'full-grid',
}

const TAKEAWAY_LAYOUTS = {
  'takeaway-impact': 'right-stack',
  'takeaway-clean': 'top-hero',
  'takeaway-premium': 'full-bleed',
  'brunch-energy': 'left-hero',
  'fresh-light-meal': 'inset-center',
  'hot-ranking': 'full-bleed',
}

const POSTER_PHOTO_LAYOUTS = {
  'poster-festival': 'left-hero',
  'poster-oriental': 'bottom-band',
  'poster-minimal': 'right-panel',
  'weekend-tipsy': 'full-bleed',
  'spring-launch': 'triptych',
  'afternoon-dessert': 'inset-frame',
}

const POSTER_COPY_LAYOUTS = {
  'poster-festival': 'festival',
  'poster-oriental': 'oriental',
  'poster-minimal': 'minimal',
  'weekend-tipsy': 'tipsy',
  'spring-launch': 'spring',
  'afternoon-dessert': 'dessert',
}

function getMenuLayoutKind(template) {
  return MENU_LAYOUTS[String(template || '')] || 'hero-top'
}

function getTakeawayLayoutKind(template) {
  return TAKEAWAY_LAYOUTS[String(template || '')] || 'right-stack'
}

function getPosterPhotoKind(template) {
  return POSTER_PHOTO_LAYOUTS[String(template || '')] || 'left-hero'
}

function getPosterLayoutKind(template) {
  return POSTER_COPY_LAYOUTS[String(template || '')] || 'festival'
}

function getMenuGridLayout({
  width,
  height,
  margin,
  listTop,
  listBottom,
  dishCount,
  maxFontSize,
}) {
  const count = Math.max(1, dishCount)
  const base = Math.min(width, height)
  const availableHeight = Math.max(1, listBottom - listTop)
  const targetRowHeight = Math.max(34, Math.round(base * 0.034))
  const maxRowsPerColumn = Math.max(
    1,
    Math.floor(availableHeight / targetRowHeight),
  )
  const columns = clamp(Math.ceil(count / maxRowsPerColumn), 1, 3)
  const rowsPerColumn = Math.ceil(count / columns)
  const rowHeight = Math.max(1, Math.floor(availableHeight / rowsPerColumn))
  const columnGap = columns > 1 ? Math.round(width * 0.035) : 0
  const contentWidth = width - margin * 2
  const columnWidth = Math.floor(
    (contentWidth - columnGap * (columns - 1)) / columns,
  )
  const fontSize = clamp(
    Math.round(rowHeight * 0.42),
    14,
    Math.min(40, maxFontSize),
  )
  const nameMaxLength = clamp(
    Math.floor((columnWidth * 0.64) / fontSize),
    4,
    18,
  )

  return {
    columns,
    rowsPerColumn,
    rowHeight,
    columnGap,
    columnWidth,
    fontSize,
    nameMaxLength,
  }
}

function getMinimalLayoutGeometry({ width, height, margin, isLandscape }) {
  const columnWidth = Math.round(isLandscape ? width * 0.38 : width * 0.5)
  const panelWidth = columnWidth
  const panelHeight = height
  const panelY = 0
  const ctaWidth = Math.max(96, Math.round(Math.min(width, height) * 0.14))
  const ctaHeight = Math.round(ctaWidth * 1.16)
  const ctaX = Math.max(margin, Math.round(columnWidth * 0.14))
  const ctaY = height - ctaHeight - Math.round(height * 0.055)

  return {
    panelWidth,
    panelHeight,
    panelY,
    columnWidth,
    ctaWidth,
    ctaX,
    ctaY,
    ctaHeight,
  }
}

function getQrBadgePlacement({ width, height, mode, template }) {
  const shortSide = Math.min(width, height)
  const card = Math.max(112, Math.round(shortSide * 0.145))
  const inset = Math.round(shortSide * 0.038)
  const isPoster = mode === 'poster'
  const layout = isPoster ? getPosterLayoutKind(template) : ''

  if (layout === 'minimal') {
    const geometry = getMinimalLayoutGeometry({
      width,
      height,
      margin: Math.round(width * 0.07),
      isLandscape: width / height >= 1.2,
    })
    return {
      left: geometry.ctaX,
      top: geometry.ctaY,
      card: Math.min(card, geometry.ctaWidth),
    }
  }

  if (layout === 'oriental' || layout === 'dessert') {
    return {
      left: width - card - inset,
      top: height - card - Math.round(inset * 1.15),
      card,
    }
  }

  return {
    left: width - card - inset,
    top: height - card - inset,
    card,
  }
}

function buildGridTiles({ left, top, width, height, count, columns, gap }) {
  const rows = Math.ceil(count / columns)
  const rowHeight = Math.floor((height - gap * (rows - 1)) / rows)
  const tiles = []

  for (let row = 0; row < rows; row += 1) {
    const rowCount = Math.min(columns, count - row * columns)
    const columnWidth = Math.floor((width - gap * (rowCount - 1)) / rowCount)
    for (let column = 0; column < rowCount; column += 1) {
      const isLastColumn = column === rowCount - 1
      const isLastRow = row === rows - 1
      const tileLeft = left + column * (columnWidth + gap)
      const tileTop = top + row * (rowHeight + gap)
      tiles.push({
        left: tileLeft,
        top: tileTop,
        width: isLastColumn ? left + width - tileLeft : columnWidth,
        height: isLastRow ? top + height - tileTop : rowHeight,
      })
    }
  }

  return tiles
}

function getMenuPhotoColumns(count) {
  if (count <= 3) return count
  if (count <= 4) return 2
  if (count <= 9) return 3
  if (count <= 16) return 4
  return 5
}

function mosaicTiles({ left, top, width, height, count, gap }) {
  if (count <= 1) {
    return [{ left, top, width, height }]
  }
  if (count === 2) {
    const half = Math.floor((width - gap) / 2)
    return [
      { left, top, width: half, height },
      { left: left + half + gap, top, width: width - half - gap, height },
    ]
  }
  const primaryWidth = Math.round(width * 0.62)
  return [
    { left, top, width: primaryWidth, height },
    ...buildGridTiles({
      left: left + primaryWidth + gap,
      top,
      width: width - primaryWidth - gap,
      height,
      count: count - 1,
      columns: 1,
      gap,
    }),
  ]
}

function getSourceTileLayout({ mode, width, height, count, template }) {
  const maxCount = mode === 'menu' ? 20 : 3
  const safeCount = clamp(Math.floor(Number(count) || 0), 0, maxCount)
  if (!safeCount) return []

  const gap = Math.max(2, Math.round(Math.min(width, height) * 0.006))
  const kind =
    mode === 'menu'
      ? getMenuLayoutKind(template)
      : mode === 'takeaway'
        ? getTakeawayLayoutKind(template)
        : getPosterPhotoKind(template)

  if (mode === 'menu') {
    const columns = getMenuPhotoColumns(safeCount)
    if (kind === 'split-left') {
      return buildGridTiles({
        left: 0,
        top: 0,
        width: Math.round(width * 0.52),
        height,
        count: safeCount,
        columns: Math.min(2, columns),
        gap,
      })
    }
    if (kind === 'strip-top') {
      return buildGridTiles({
        left: 0,
        top: 0,
        width,
        height: Math.round(height * 0.3),
        count: safeCount,
        columns,
        gap,
      })
    }
    if (kind === 'mosaic-top') {
      return mosaicTiles({
        left: 0,
        top: 0,
        width,
        height: Math.round(height * 0.5),
        count: safeCount,
        gap,
      })
    }
    if (kind === 'hero-bottom') {
      return buildGridTiles({
        left: 0,
        top: Math.round(height * 0.58),
        width,
        height: Math.round(height * 0.42),
        count: safeCount,
        columns,
        gap,
      })
    }
    if (kind === 'full-grid') {
      return buildGridTiles({
        left: 0,
        top: 0,
        width,
        height: Math.round(height * 0.56),
        count: safeCount,
        columns,
        gap,
      })
    }
    return buildGridTiles({
      left: 0,
      top: 0,
      width,
      height: Math.round(height * 0.47),
      count: safeCount,
      columns,
      gap,
    })
  }

  if (mode === 'takeaway') {
    if (kind === 'top-hero') {
      return buildGridTiles({
        left: 0,
        top: 0,
        width,
        height: Math.round(height * 0.58),
        count: safeCount,
        columns: safeCount,
        gap,
      })
    }
    if (kind === 'full-bleed') {
      return mosaicTiles({
        left: 0,
        top: 0,
        width,
        height,
        count: safeCount,
        gap,
      })
    }
    if (kind === 'left-hero') {
      return mosaicTiles({
        left: 0,
        top: 0,
        width: Math.round(width * 0.56),
        height,
        count: safeCount,
        gap,
      })
    }
    if (kind === 'inset-center') {
      const inset = Math.round(Math.min(width, height) * 0.12)
      return mosaicTiles({
        left: inset,
        top: inset,
        width: width - inset * 2,
        height: height - inset * 2,
        count: safeCount,
        gap,
      })
    }
    const left = Math.round(width * 0.42)
    const photoWidth = width - left
    if (safeCount < 3) {
      return buildGridTiles({
        left,
        top: 0,
        width: photoWidth,
        height,
        count: safeCount,
        columns: 1,
        gap,
      })
    }
    const topHeight = Math.round(height * 0.62)
    return [
      { left, top: 0, width: photoWidth, height: topHeight },
      ...buildGridTiles({
        left,
        top: topHeight + gap,
        width: photoWidth,
        height: height - topHeight - gap,
        count: 2,
        columns: 2,
        gap,
      }),
    ]
  }

  if (kind === 'bottom-band') {
    return mosaicTiles({
      left: 0,
      top: Math.round(height * 0.38),
      width,
      height: Math.round(height * 0.62),
      count: safeCount,
      gap,
    })
  }
  if (kind === 'right-panel') {
    return mosaicTiles({
      left: Math.round(width * 0.5),
      top: 0,
      width: Math.round(width * 0.5),
      height,
      count: safeCount,
      gap,
    })
  }
  if (kind === 'full-bleed') {
    return mosaicTiles({
      left: 0,
      top: 0,
      width,
      height,
      count: safeCount,
      gap,
    })
  }
  if (kind === 'triptych') {
    return buildGridTiles({
      left: 0,
      top: 0,
      width,
      height,
      count: safeCount,
      columns: safeCount,
      gap: Math.max(gap, Math.round(width * 0.012)),
    })
  }
  if (kind === 'inset-frame') {
    const x = Math.round(width * 0.06)
    const y = Math.round(height * 0.05)
    return mosaicTiles({
      left: x,
      top: y,
      width: width - x * 2,
      height: Math.round(height * 0.68),
      count: safeCount,
      gap,
    })
  }
  if (safeCount < 3) {
    return buildGridTiles({
      left: 0,
      top: 0,
      width,
      height,
      count: safeCount,
      columns: safeCount,
      gap,
    })
  }
  const primaryWidth = Math.round(width * 0.62)
  return [
    { left: 0, top: 0, width: primaryWidth, height },
    ...buildGridTiles({
      left: primaryWidth + gap,
      top: 0,
      width: width - primaryWidth - gap,
      height,
      count: 2,
      columns: 1,
      gap,
    }),
  ]
}

function buildDishRows({
  dishes,
  grid,
  left,
  listTop,
  colors,
  nameAlign = 'start',
}) {
  return dishes
    .map((dish, index) => {
      const columnIndex = Math.floor(index / grid.rowsPerColumn)
      const rowIndex = index % grid.rowsPerColumn
      const x = left + columnIndex * (grid.columnWidth + grid.columnGap)
      const right = x + grid.columnWidth
      const top = listTop + rowIndex * grid.rowHeight
      const baseline = top + Math.round(grid.rowHeight * 0.62)
      const name =
        nameAlign === 'center'
          ? `<text x="${Math.round((x + right) / 2)}" y="${baseline}" text-anchor="middle" font-size="${grid.fontSize}" font-weight="700" fill="${colors.deep}">${dish.name}</text>`
          : `<text x="${x}" y="${baseline}" font-size="${grid.fontSize}" font-weight="700" fill="${colors.deep}">${dish.name}</text>
        <text x="${right}" y="${baseline}" text-anchor="end" font-size="${grid.fontSize}" font-weight="700" fill="${colors.accent}">¥${dish.price}</text>`
      return `
        <line x1="${x}" y1="${top + grid.rowHeight - 2}" x2="${right}" y2="${top + grid.rowHeight - 2}" stroke="#E8D9CF" stroke-width="2"/>
        ${name}
      `
    })
    .join('')
}

function buildMenuOverlayBody({
  width,
  height,
  colors,
  shopName,
  headline,
  subtitle,
  dishes,
  layout,
}) {
  const margin = Math.round(width * 0.055)
  const headlineSize = Math.max(48, Math.round(width * 0.078))
  const subtitleSize = Math.max(36, Math.round(width * 0.042))
  const bodySize = Math.max(26, Math.round(width * 0.028))
  const titleSize = Math.max(32, Math.round(width * 0.04))
  const brandSize = Math.max(22, Math.round(width * 0.024))
  const kind = getMenuLayoutKind(layout)
  const listBounds = {
    'hero-top': { top: Math.round(height * 0.6), bottom: Math.round(height * 0.94) },
    'split-left': { top: Math.round(height * 0.28), bottom: Math.round(height * 0.92) },
    'strip-top': { top: Math.round(height * 0.48), bottom: Math.round(height * 0.93) },
    'mosaic-top': { top: Math.round(height * 0.62), bottom: Math.round(height * 0.94) },
    'hero-bottom': { top: Math.round(height * 0.22), bottom: Math.round(height * 0.54) },
    'full-grid': { top: Math.round(height * 0.68), bottom: Math.round(height * 0.95) },
  }[kind] || { top: Math.round(height * 0.6), bottom: Math.round(height * 0.94) }
  const listLeft = kind === 'split-left' ? Math.round(width * 0.56) : margin
  const listWidth =
    kind === 'split-left' ? width - listLeft - margin : width - margin * 2
  const grid = getMenuGridLayout({
    width: listWidth + margin * 2,
    height,
    margin,
    listTop: listBounds.top,
    listBottom: listBounds.bottom,
    dishCount: dishes.length,
    maxFontSize: bodySize,
  })
  const rows = buildDishRows({
    dishes,
    grid,
    left: listLeft,
    listTop: listBounds.top,
    colors,
  })

  if (kind === 'split-left') {
    return `
      <rect x="${Math.round(width * 0.52)}" y="0" width="${Math.round(width * 0.48)}" height="${height}" fill="${colors.surface}"/>
      <text x="${listLeft}" y="${Math.round(height * 0.075)}" font-size="${brandSize}" font-weight="600" fill="${colors.accent}">${shopName}</text>
      <line x1="${listLeft}" y1="${Math.round(height * 0.095)}" x2="${listLeft + Math.round(width * 0.08)}" y2="${Math.round(height * 0.095)}" stroke="${colors.accent}" stroke-width="2"/>
      <text x="${listLeft}" y="${Math.round(height * 0.155)}" font-size="${headlineSize}" font-weight="700" fill="${colors.deep}">${headline}</text>
      <text x="${listLeft}" y="${Math.round(height * 0.21)}" font-size="${subtitleSize}" font-weight="500" fill="${colors.secondary}">${subtitle}</text>
      ${rows}
    `
  }
  if (kind === 'strip-top') {
    return `
      <rect x="0" y="${Math.round(height * 0.3)}" width="${width}" height="${Math.round(height * 0.7)}" fill="${colors.surface}"/>
      <text x="${margin}" y="${Math.round(height * 0.355)}" font-size="${brandSize}" font-weight="600" fill="${colors.secondary}">${shopName}</text>
      <text x="${margin}" y="${Math.round(height * 0.425)}" font-size="${headlineSize}" font-weight="700" fill="${colors.deep}">${headline}</text>
      ${rows}
    `
  }
  if (kind === 'hero-bottom') {
    return `
      <rect x="0" y="0" width="${width}" height="${Math.round(height * 0.58)}" fill="${colors.surface}"/>
      <text x="${margin}" y="${Math.round(height * 0.07)}" font-size="${brandSize}" font-weight="700" fill="${colors.accent}">${shopName}</text>
      <text x="${margin}" y="${Math.round(height * 0.15)}" font-size="${headlineSize}" font-weight="800" fill="${colors.deep}">${headline}</text>
      <text x="${margin}" y="${Math.round(height * 0.2)}" font-size="${subtitleSize}" font-weight="600" fill="${colors.secondary}">${subtitle}</text>
      ${rows}
    `
  }
  if (kind === 'full-grid') {
    return `
      <rect x="0" y="${Math.round(height * 0.56)}" width="${width}" height="${Math.round(height * 0.44)}" fill="${colors.deep}"/>
      <text x="${margin}" y="${Math.round(height * 0.605)}" font-size="${brandSize}" font-weight="700" fill="${colors.surface}">${shopName}</text>
      <text x="${margin}" y="${Math.round(height * 0.655)}" font-size="${titleSize}" font-weight="800" fill="${colors.surface}">${headline}</text>
      ${rows.replaceAll(colors.deep, colors.surface)}
    `
  }
  const hero = kind === 'mosaic-top' ? Math.round(height * 0.5) : Math.round(height * 0.46)
  return `
    <rect x="0" y="${hero}" width="${width}" height="${height - hero}" fill="${colors.surface}"/>
    <text x="${margin}" y="${Math.round(height * 0.045)}" font-size="${brandSize}" font-weight="600" fill="${colors.deep}">${shopName}</text>
    <text x="${margin}" y="${Math.round(hero - height * 0.055)}" font-size="${headlineSize}" font-weight="700" fill="#FFFFFF">${headline}</text>
    <text x="${margin}" y="${Math.round(hero - height * 0.018)}" font-size="${subtitleSize}" font-weight="500" fill="#FFF4EA">${subtitle}</text>
    <text x="${margin}" y="${Math.round(height * 0.555)}" font-size="${titleSize}" font-weight="700" fill="${colors.deep}">今日主厨推荐</text>
    ${rows}
  `
}

function buildTakeawayOverlayBody({
  width,
  height,
  colors,
  shopName,
  headline,
  subtitle,
  dishName,
  price,
  layout,
}) {
  const margin = Math.round(width * 0.065)
  const metaSize = Math.max(24, Math.round(width * 0.026))
  const headlineSize = Math.max(56, Math.round(width * 0.092))
  const bodySize = Math.max(36, Math.round(width * 0.04))
  const kind = getTakeawayLayoutKind(layout)

  if (kind === 'top-hero') {
    return `
      <rect x="0" y="${Math.round(height * 0.58)}" width="${width}" height="${Math.round(height * 0.42)}" fill="${colors.surface}"/>
      <text x="${margin}" y="${Math.round(height * 0.655)}" font-size="${metaSize}" font-weight="600" fill="${colors.accent}">${shopName}</text>
      <text x="${margin}" y="${Math.round(height * 0.75)}" font-size="${headlineSize}" font-weight="700" fill="${colors.deep}">${headline}</text>
      <text x="${margin}" y="${Math.round(height * 0.825)}" font-size="${bodySize}" font-weight="500" fill="${colors.secondary}">${subtitle}</text>
      <text x="${width - margin}" y="${Math.round(height * 0.93)}" text-anchor="end" font-size="${Math.round(width * 0.064)}" font-weight="700" fill="${colors.accent}">¥${price}</text>
    `
  }
  if (kind === 'full-bleed') {
    return `
      <text x="${margin}" y="${Math.round(height * 0.09)}" font-size="${metaSize}" font-weight="600" fill="#FFFFFF">${shopName}</text>
      <text x="${margin}" y="${Math.round(height * 0.2)}" font-size="${headlineSize}" font-weight="700" fill="#FFFFFF">${headline}</text>
      <rect x="0" y="${Math.round(height * 0.8)}" width="${width}" height="${Math.round(height * 0.2)}" fill="${colors.surface}"/>
      <text x="${margin}" y="${Math.round(height * 0.89)}" font-size="${bodySize}" font-weight="700" fill="${colors.deep}">${dishName}</text>
      <text x="${width - margin}" y="${Math.round(height * 0.89)}" text-anchor="end" font-size="${Math.round(width * 0.06)}" font-weight="700" fill="${colors.accent}">¥${price}</text>
    `
  }
  if (kind === 'left-hero') {
    return `
      <rect x="${Math.round(width * 0.56)}" y="0" width="${Math.round(width * 0.44)}" height="${height}" fill="${colors.surface}"/>
      <text x="${Math.round(width * 0.6)}" y="${Math.round(height * 0.12)}" font-size="${metaSize}" font-weight="700" fill="${colors.accent}">${shopName}</text>
      <text x="${Math.round(width * 0.6)}" y="${Math.round(height * 0.32)}" font-size="${headlineSize}" font-weight="800" fill="${colors.deep}">${headline}</text>
      <text x="${Math.round(width * 0.6)}" y="${Math.round(height * 0.42)}" font-size="${bodySize}" font-weight="600" fill="${colors.secondary}">${subtitle}</text>
      <text x="${Math.round(width * 0.6)}" y="${Math.round(height * 0.86)}" font-size="${Math.round(width * 0.07)}" font-weight="800" fill="${colors.accent}">¥${price}</text>
    `
  }
  if (kind === 'inset-center') {
    return `
      <text x="${Math.round(width / 2)}" y="${Math.round(height * 0.08)}" text-anchor="middle" font-size="${metaSize}" font-weight="700" fill="${colors.accent}">${shopName}</text>
      <text x="${Math.round(width / 2)}" y="${Math.round(height * 0.92)}" text-anchor="middle" font-size="${headlineSize}" font-weight="800" fill="${colors.deep}">${headline}</text>
      <text x="${width - Math.round(width * 0.08)}" y="${Math.round(height * 0.18)}" text-anchor="end" font-size="${Math.round(width * 0.06)}" font-weight="800" fill="${colors.accent}">¥${price}</text>
    `
  }
  return `
    <rect width="${Math.round(width * 0.7)}" height="${height}" fill="url(#leftFade)"/>
    <text x="${margin}" y="${Math.round(height * 0.09)}" font-size="${metaSize}" font-weight="600" fill="${colors.accent}">${shopName}</text>
    <text x="${margin}" y="${Math.round(height * 0.22)}" font-size="${Math.max(22, Math.round(width * 0.024))}" font-weight="600" fill="${colors.secondary}">人气推荐</text>
    <text x="${margin}" y="${Math.round(height * 0.38)}" font-size="${headlineSize}" font-weight="700" fill="${colors.deep}">${headline}</text>
    <text x="${margin}" y="${Math.round(height * 0.47)}" font-size="${bodySize}" font-weight="500" fill="${colors.secondary}">${subtitle}</text>
    <line x1="${margin}" y1="${Math.round(height * 0.78)}" x2="${Math.round(width * 0.42)}" y2="${Math.round(height * 0.78)}" stroke="${colors.accent}" stroke-width="2"/>
    <text x="${margin}" y="${Math.round(height * 0.86)}" font-size="${Math.max(30, Math.round(width * 0.032))}" font-weight="700" fill="${colors.deep}">${dishName}</text>
    <text x="${margin}" y="${Math.round(height * 0.93)}" font-size="${Math.round(width * 0.058)}" font-weight="700" fill="${colors.accent}">¥${price}</text>
  `
}

function buildPosterOverlayBody({
  width,
  height,
  colors,
  shopName,
  headline,
  subtitle,
  dishName,
  price,
  layout,
}) {
  const margin = Math.round(width * 0.07)
  const base = Math.min(width, height)
  const isLandscape = width / height >= 1.2
  const kind = getPosterLayoutKind(layout)
  const kicker = clamp(Math.round(base * 0.022), 16, 28)
  const title = clamp(Math.round(Math.min(width * 0.072, height * 0.075)), 36, 86)
  const body = clamp(Math.round(base * 0.028), 20, 36)
  const priceSize = clamp(Math.round(base * 0.07), 36, 92)
  const geometry = getMinimalLayoutGeometry({
    width,
    height,
    margin,
    isLandscape,
  })
  const column = geometry.columnWidth
  const copyX = Math.round(column * 0.14)
  const copyWidth = column - copyX * 2

  const festival = `
    <rect width="${width}" height="${Math.round(height * 0.42)}" fill="url(#topFade)"/>
    <rect x="0" y="${Math.round(height * 0.78)}" width="${width}" height="${Math.round(height * 0.22)}" fill="${colors.deep}" fill-opacity="0.82"/>
    <text x="${margin}" y="${Math.round(height * 0.1)}" font-size="${kicker}" font-weight="600" fill="${colors.accent}">${shopName}</text>
    <text x="${margin}" y="${Math.round(height * 0.2)}" font-size="${title}" font-weight="700" fill="${colors.deep}">${headline}</text>
    <text x="${margin}" y="${Math.round(height * 0.255)}" font-size="${body}" font-weight="500" fill="${colors.secondary}">${subtitle}</text>
    <text x="${margin}" y="${Math.round(height * 0.86)}" font-size="${body}" font-weight="500" fill="#F6E6D8">${dishName}</text>
    <text x="${margin}" y="${Math.round(height * 0.935)}" font-size="${priceSize}" font-weight="700" fill="#FFFFFF">¥${price}</text>
  `

  const oriental = `
    <rect x="0" y="0" width="${width}" height="${Math.round(height * 0.3)}" fill="${colors.surface}" fill-opacity="0.94"/>
    <line x1="${Math.round(width * 0.38)}" y1="${Math.round(height * 0.055)}" x2="${Math.round(width * 0.62)}" y2="${Math.round(height * 0.055)}" stroke="${colors.accent}" stroke-width="1.5"/>
    <text x="${Math.round(width / 2)}" y="${Math.round(height * 0.1)}" text-anchor="middle" font-size="${kicker}" font-weight="600" fill="${colors.accent}">${shopName}</text>
    <text x="${Math.round(width / 2)}" y="${Math.round(height * 0.175)}" text-anchor="middle" font-size="${title}" font-weight="700" fill="${colors.deep}">${headline}</text>
    <text x="${Math.round(width / 2)}" y="${Math.round(height * 0.23)}" text-anchor="middle" font-size="${body}" font-weight="500" fill="${colors.secondary}">${subtitle}</text>
    <rect x="0" y="${Math.round(height * 0.84)}" width="${width}" height="${Math.round(height * 0.16)}" fill="${colors.deep}"/>
    <text x="${margin}" y="${Math.round(height * 0.91)}" font-size="${body}" font-weight="500" fill="#F4E3D4">${dishName}</text>
    <text x="${margin}" y="${Math.round(height * 0.965)}" font-size="${Math.round(priceSize * 0.72)}" font-weight="700" fill="#FFFFFF">¥${price}</text>
  `

  const minimal = `
    <rect x="0" y="0" width="${column}" height="${height}" fill="${colors.surface}"/>
    <line x1="${column}" y1="0" x2="${column}" y2="${height}" stroke="#E7D8CC" stroke-width="1"/>
    <text x="${copyX}" y="${Math.round(height * 0.1)}" font-size="${kicker}" font-weight="600" fill="${colors.accent}">LIMITED OFFER</text>
    <text x="${copyX}" y="${Math.round(height * 0.145)}" font-size="${kicker}" font-weight="500" fill="${colors.secondary}">${shopName}</text>
    <line x1="${copyX}" y1="${Math.round(height * 0.175)}" x2="${copyX + Math.round(copyWidth * 0.28)}" y2="${Math.round(height * 0.175)}" stroke="${colors.accent}" stroke-width="2"/>
    <text x="${copyX}" y="${Math.round(height * 0.3)}" font-size="${title}" font-weight="700" fill="${colors.deep}">${headline}</text>
    <text x="${copyX}" y="${Math.round(height * 0.365)}" font-size="${body}" font-weight="500" fill="${colors.secondary}">${subtitle}</text>
    <text x="${copyX}" y="${Math.round(height * 0.48)}" font-size="${kicker}" font-weight="600" fill="${colors.secondary}">活动价</text>
    <text x="${copyX}" y="${Math.round(height * 0.555)}" font-size="${priceSize}" font-weight="700" fill="${colors.accent}">¥${price}</text>
    <text x="${copyX}" y="${Math.round(height * 0.63)}" font-size="${body}" font-weight="600" fill="${colors.deep}">${dishName}</text>
  `

  const tipsy = `
    <rect x="0" y="${Math.round(height * 0.68)}" width="${width}" height="${Math.round(height * 0.32)}" fill="${colors.surface}" fill-opacity="0.96"/>
    <text x="${margin}" y="${Math.round(height * 0.745)}" font-size="${kicker}" font-weight="600" fill="${colors.accent}">${shopName}</text>
    <text x="${margin}" y="${Math.round(height * 0.82)}" font-size="${title}" font-weight="700" fill="${colors.deep}">${headline}</text>
    <text x="${margin}" y="${Math.round(height * 0.875)}" font-size="${body}" font-weight="500" fill="${colors.secondary}">${subtitle}</text>
    <text x="${margin}" y="${Math.round(height * 0.945)}" font-size="${Math.round(priceSize * 0.78)}" font-weight="700" fill="${colors.accent}">¥${price}</text>
  `

  const spring = `
    <rect x="0" y="0" width="${width}" height="${Math.round(height * 0.32)}" fill="${colors.surface}" fill-opacity="0.95"/>
    <text x="${margin}" y="${Math.round(height * 0.09)}" font-size="${kicker}" font-weight="600" fill="${colors.accent}">${shopName}</text>
    <text x="${margin}" y="${Math.round(height * 0.175)}" font-size="${title}" font-weight="700" fill="${colors.deep}">${headline}</text>
    <text x="${margin}" y="${Math.round(height * 0.235)}" font-size="${body}" font-weight="500" fill="${colors.secondary}">${subtitle}</text>
    <text x="${margin}" y="${Math.round(height * 0.295)}" font-size="${Math.round(priceSize * 0.7)}" font-weight="700" fill="${colors.accent}">¥${price}</text>
  `

  const dessert = `
    <rect x="0" y="${Math.round(height * 0.74)}" width="${width}" height="${Math.round(height * 0.26)}" fill="${colors.surface}"/>
    <text x="${margin}" y="${Math.round(height * 0.8)}" font-size="${kicker}" font-weight="600" fill="${colors.accent}">${shopName}</text>
    <text x="${margin}" y="${Math.round(height * 0.87)}" font-size="${title}" font-weight="700" fill="${colors.deep}">${headline}</text>
    <text x="${margin}" y="${Math.round(height * 0.925)}" font-size="${body}" font-weight="500" fill="${colors.secondary}">${subtitle}  ·  ¥${price}</text>
  `

  return (
    {
      festival,
      oriental,
      minimal,
      tipsy,
      spring,
      dessert,
    }[kind] || festival
  )
}

module.exports = {
  clamp,
  getMenuLayoutKind,
  getTakeawayLayoutKind,
  getPosterPhotoKind,
  getPosterLayoutKind,
  getMenuGridLayout,
  getMinimalLayoutGeometry,
  getQrBadgePlacement,
  getSourceTileLayout,
  buildDishRows,
  buildMenuOverlayBody,
  buildTakeawayOverlayBody,
  buildPosterOverlayBody,
}
