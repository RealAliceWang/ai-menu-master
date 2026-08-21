import assert from 'node:assert/strict'
import test from 'node:test'
import { formatInvalidDishImageMessage } from './dishValidation.js'

test('maps incremental add index to the list order', () => {
  const message = formatInvalidDishImageMessage(
    { details: { invalidImageIndexes: [0] } },
    { startNumber: 4 },
  )
  assert.equal(message, '第 4 张照片未识别到清晰菜品，请换一张菜品照片。')
})

test('maps multiple new photos to their list positions', () => {
  const message = formatInvalidDishImageMessage(
    { details: { invalidImageIndexes: [0, 2] } },
    { startNumber: 3 },
  )
  assert.equal(message, '第 3、5 张照片未识别到清晰菜品，请换一张菜品照片。')
})

test('replace uses the existing dish number', () => {
  const message = formatInvalidDishImageMessage(
    { details: { invalidImageIndexes: [0] } },
    { startNumber: 2 },
  )
  assert.equal(message, '第 2 张照片未识别到清晰菜品，请换一张菜品照片。')
})
