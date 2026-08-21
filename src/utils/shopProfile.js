import { STORAGE_KEYS } from '@/utils/creationModes.js'

export const EMPTY_SHOP_PROFILE = Object.freeze({
  name: '',
  phone: '',
  logoUrl: '',
})

export const loadShopProfile = () => {
  const stored = uni.getStorageSync(STORAGE_KEYS.shop)
  if (!stored || typeof stored !== 'object') {
    return { ...EMPTY_SHOP_PROFILE }
  }

  return {
    name: String(stored.name || '').trim().slice(0, 16),
    phone: String(stored.phone || '').trim().slice(0, 20),
    logoUrl: String(stored.logoUrl || ''),
  }
}

export const saveShopProfile = (profile) => {
  const nextProfile = {
    name: String(profile?.name || '').trim().slice(0, 16),
    phone: String(profile?.phone || '').trim().slice(0, 20),
    logoUrl: String(profile?.logoUrl || ''),
  }
  uni.setStorageSync(STORAGE_KEYS.shop, nextProfile)
  return nextProfile
}

export const hasShopProfile = (profile = loadShopProfile()) =>
  Boolean(profile.name)

export const getShopDisplayName = (profile = loadShopProfile()) =>
  profile.name || '未设置店铺'

export const getArtworkBrandName = (profile = loadShopProfile()) =>
  profile.name || 'AI菜单大师'
