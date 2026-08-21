import assert from 'node:assert/strict'
import test from 'node:test'

const LIMITS = {
  menu: { min: 3, max: 20 },
  takeaway: { min: 1, max: 3 },
  poster: { min: 1, max: 3 },
}

const canRecognize = (mode, count, incremental = false) => {
  const limits = LIMITS[mode]
  const min = incremental ? 1 : limits.min
  return count >= min && count <= limits.max
}

test('step 1 still requires the mode minimum', () => {
  assert.equal(canRecognize('menu', 1, false), false)
  assert.equal(canRecognize('menu', 3, false), true)
})

test('step 2 incremental add can validate a single photo', () => {
  assert.equal(canRecognize('menu', 1, true), true)
  assert.equal(canRecognize('menu', 0, true), false)
})
