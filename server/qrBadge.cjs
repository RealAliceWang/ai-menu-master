const fs = require('node:fs')
const path = require('node:path')
const sharp = require('sharp')

sharp.cache(false)

const FALLBACK_QR_PATH = path.join(__dirname, 'assets', 'miniprogram-qr.png')

const loadFallbackQr = () => fs.readFileSync(FALLBACK_QR_PATH)

const composeQrBadge = async ({ width, height, qrBuffer, placement } = {}) => {
  const shortSide = Math.min(width, height)
  const card = Math.max(
    112,
    Number(placement?.card) || Math.round(shortSide * 0.145),
  )
  const pad = Math.round(card * 0.08)
  const label = Math.round(card * 0.16)
  const qrSize = card - pad * 2 - label
  const radius = Math.round(card * 0.08)
  const source = qrBuffer && qrBuffer.length ? qrBuffer : loadFallbackQr()
  const qr = await sharp(source, { failOn: 'none' })
    .resize(qrSize, qrSize, { fit: 'cover' })
    .png()
    .toBuffer()

  const cardSvg = Buffer.from(`
    <svg width="${card}" height="${card}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${card}" height="${card}" rx="${radius}" fill="#FFFDF8"/>
      <text x="${Math.round(card / 2)}" y="${card - Math.round(pad * 0.35)}" text-anchor="middle" font-size="${Math.max(12, Math.round(label * 0.52))}" font-weight="600" fill="#8A6A5C" font-family="PingFang SC, sans-serif">扫码打开</text>
    </svg>
  `)

  const input = await sharp(cardSvg)
    .composite([{ input: qr, top: pad, left: pad }])
    .png()
    .toBuffer()

  return {
    input,
    top:
      Number(placement?.top) ||
      height - card - Math.round(shortSide * 0.038),
    left:
      Number(placement?.left) ||
      width - card - Math.round(shortSide * 0.038),
  }
}

module.exports = {
  composeQrBadge,
  loadFallbackQr,
}
