import assert from 'node:assert/strict'
import { test } from 'node:test'
import { KeyPool } from './pool.mjs'

test('weighted selection respects the draw', () => {
  const pool = new KeyPool(
    [
      { id: 'key-a', weight: 3 },
      { id: 'key-b', weight: 1 },
    ],
    { random: () => 0 },
  )
  assert.equal(pool.pick().id, 'key-a')
  const pool2 = new KeyPool(
    [
      { id: 'key-a', weight: 3 },
      { id: 'key-b', weight: 1 },
    ],
    { random: () => 0.99 },
  )
  assert.equal(pool2.pick().id, 'key-b')
})

test('429 puts a key into cooldown and it recovers after the cooldown', () => {
  let current = 1_000
  const pool = new KeyPool([{ id: 'key-a' }, { id: 'key-b' }], { now: () => current })
  pool.markRateLimited('key-a', 5_000)
  assert.equal(pool.pick().id, 'key-b')
  current += 5_001
  assert.deepEqual(pool.available().map((key) => key.id).sort(), ['key-a', 'key-b'])
})

test('401 disables a key permanently', () => {
  const pool = new KeyPool([{ id: 'key-a' }, { id: 'key-b' }], { random: () => 0 })
  pool.markAuthFailed('key-a')
  assert.equal(pool.pick().id, 'key-b')
  assert.equal(pool.keys.find((key) => key.id === 'key-a').status, 'disabled')
})

test('used-up keys are excluded', () => {
  const pool = new KeyPool([{ id: 'key-a', limit: 1 }, { id: 'key-b', limit: 2 }], { random: () => 0 })
  pool.markSuccess('key-a')
  assert.equal(pool.pick().id, 'key-b')
})

test('no available key returns null', () => {
  const pool = new KeyPool([{ id: 'key-a' }])
  pool.markAuthFailed('key-a')
  assert.equal(pool.pick(), null)
})
