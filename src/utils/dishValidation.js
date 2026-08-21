export const formatInvalidDishImageMessage = (
  error,
  { startNumber = 1, fallbackIndex = 0 } = {},
) => {
  const rawIndexes = Array.isArray(error?.details?.invalidImageIndexes)
    ? error.details.invalidImageIndexes
    : [fallbackIndex]
  const numbers = [...new Set(rawIndexes)]
    .map((index) => startNumber + Number(index))
    .filter((value) => Number.isFinite(value) && value > 0)
    .join('、')

  if (!numbers) {
    return '未识别到清晰菜品，请换一张菜品照片。'
  }

  return `第 ${numbers} 张照片未识别到清晰菜品，请换一张菜品照片。`
}
