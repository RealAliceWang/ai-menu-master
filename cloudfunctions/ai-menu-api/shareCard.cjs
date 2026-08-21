const sharp = require('sharp')

sharp.cache(false)

const composeShareCard = async (artworkBuffer, qrBuffer) => {
  const artwork = sharp(artworkBuffer, { failOn: 'none' })
  const meta = await artwork.metadata()
  const width = Math.max(600, Number(meta.width) || 1242)
  const height = Math.max(600, Number(meta.height) || 1656)
  const resizedArtwork = await artwork
    .resize(width, height, { fit: 'fill' })
    .png()
    .toBuffer()

  const footer = Math.max(200, Math.round(width * 0.2))
  const qrSize = Math.round(footer * 0.7)
  const qrLeft = width - qrSize - Math.round(width * 0.045)
  const qrTop = height + Math.round((footer - qrSize) / 2)
  const qr = await sharp(qrBuffer).resize(qrSize, qrSize).png().toBuffer()
  const titleSize = Math.max(28, Math.round(width * 0.036))
  const hintSize = Math.max(22, Math.round(width * 0.026))

  const footerSvg = Buffer.from(`
    <svg width="${width}" height="${footer}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${width}" height="${footer}" fill="#FFF8F2"/>
      <text x="${Math.round(width * 0.055)}" y="${Math.round(footer * 0.42)}" font-size="${titleSize}" font-weight="800" fill="#3F261E" font-family="PingFang SC, sans-serif">扫码打开小程序</text>
      <text x="${Math.round(width * 0.055)}" y="${Math.round(footer * 0.68)}" font-size="${hintSize}" font-weight="600" fill="#8D6B5C" font-family="PingFang SC, sans-serif">AI菜单大师 · 长按识别后转发</text>
    </svg>
  `)

  return sharp({
    create: {
      width,
      height: height + footer,
      channels: 4,
      background: '#FFF8F2',
    },
  })
    .composite([
      { input: resizedArtwork, top: 0, left: 0 },
      { input: footerSvg, top: height, left: 0 },
      { input: qr, top: qrTop, left: qrLeft },
    ])
    .png()
    .toBuffer()
}

module.exports = { composeShareCard }
