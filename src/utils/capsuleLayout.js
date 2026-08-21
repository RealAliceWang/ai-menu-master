// Keep custom navbar actions clear of the WeChat capsule button.
export const getCapsuleSafeInset = () => {
  try {
    const menuButton = uni.getMenuButtonBoundingClientRect?.()
    if (!menuButton?.width || !menuButton.left) {
      return { rightPx: 0 }
    }

    const windowInfo = uni.getWindowInfo?.() || uni.getSystemInfoSync()
    const windowWidth = Number(windowInfo.windowWidth || 0)
    if (!windowWidth) {
      return { rightPx: 0 }
    }

    const pagePaddingPx = (32 * windowWidth) / 750
    const capsuleReservePx = windowWidth - menuButton.left + 8
    return {
      rightPx: Math.max(0, Math.round(capsuleReservePx - pagePaddingPx)),
    }
  } catch {
    return { rightPx: 0 }
  }
}

export const getCapsuleSafeNavbarStyle = () => {
  const { rightPx } = getCapsuleSafeInset()
  return rightPx ? { paddingRight: `${rightPx}px` } : {}
}
