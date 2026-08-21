// Fall back to home when the page stack has no previous page.
export const safeNavigateBack = (fallbackUrl = '/pages/index/index') => {
  uni.navigateBack({
    fail: () => {
      uni.reLaunch({
        url: fallbackUrl,
      })
    },
  })
}
