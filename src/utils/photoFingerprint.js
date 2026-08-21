const getImageInfo = (src) =>
  new Promise((resolve) => {
    uni.getImageInfo({
      src,
      success: resolve,
      fail: () => resolve(null),
    })
  })

const getFileInfo = (filePath) =>
  new Promise((resolve) => {
    if (typeof uni.getFileInfo !== 'function') {
      resolve(null)
      return
    }
    uni.getFileInfo({
      filePath,
      success: resolve,
      fail: () => resolve(null),
    })
  })

export const getPhotoFingerprint = async (filePath) => {
  const [image, file] = await Promise.all([
    getImageInfo(filePath),
    getFileInfo(filePath),
  ])

  return {
    path: String(image?.path || filePath || ''),
    width: Number(image?.width) || 0,
    height: Number(image?.height) || 0,
    size: Number(file?.size) || 0,
    digest: String(file?.digest || ''),
  }
}

export const isSamePhoto = (left, right) => {
  if (!left || !right) return false
  if (left.path && right.path && left.path === right.path) return true
  if (left.digest && right.digest && left.digest === right.digest) return true
  return Boolean(
    left.size &&
      right.size &&
      left.width &&
      right.width &&
      left.size === right.size &&
      left.width === right.width &&
      left.height === right.height,
  )
}

export const normalizeDishName = (name) =>
  String(name || '')
    .replace(/\s+/g, '')
    .toLowerCase()

export const findDuplicateDishIndexes = (dishes = []) => {
  const firstIndexByName = new Map()
  const duplicateIndexes = []

  dishes.forEach((dish, index) => {
    const key = normalizeDishName(dish?.name)
    if (!key) return
    if (firstIndexByName.has(key)) {
      duplicateIndexes.push(index)
      return
    }
    firstIndexByName.set(key, index)
  })

  return duplicateIndexes
}
