const assert = require('node:assert/strict')
const test = require('node:test')
const { getInvalidDishImageIndexes } = require('./ai.cjs')

test('accepts confident dish photos', () => {
  assert.deepEqual(
    getInvalidDishImageIndexes([
      { isDishPhoto: true, confidence: 0.92 },
      { isDishPhoto: 'true', confidence: 88 },
    ]),
    [],
  )
})

test('rejects non-dish and uncertain photos', () => {
  assert.deepEqual(
    getInvalidDishImageIndexes([
      { isDishPhoto: false, confidence: 0.98 },
      { isDishPhoto: true, confidence: 0.42 },
      { confidence: 0.91 },
    ]),
    [0, 1, 2],
  )
})
