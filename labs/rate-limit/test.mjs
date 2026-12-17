import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SlidingWindowLimiter, TokenBucketLimiter } from './limiter.mjs'

test('sliding window allows only the configured number', () => {
  let current = 1_000
  const limiter = new SlidingWindowLimiter({ limit: 2, windowMs: 1_000, now: () => current })
  assert.equal(limiter.tryAcquire('tenant-a'), true)
  assert.equal(limiter.tryAcquire('tenant-a'), true)
  assert.equal(limiter.tryAcquire('tenant-a'), false)
  current += 1_001
  assert.equal(limiter.tryAcquire('tenant-a'), true)
})

test('sliding window is isolated by key', () => {
  const limiter = new SlidingWindowLimiter({ limit: 1, windowMs: 1_000, now: () => 5_000 })
  assert.equal(limiter.tryAcquire('tenant-a'), true)
  assert.equal(limiter.tryAcquire('tenant-a'), false)
  assert.equal(limiter.tryAcquire('tenant-b'), true)
})

test('token bucket allows an initial burst and refills over time', () => {
  let current = 0
  const limiter = new TokenBucketLimiter({ capacity: 2, refillPerSecond: 1, now: () => current })
  assert.equal(limiter.tryAcquire('k'), true)
  assert.equal(limiter.tryAcquire('k'), true)
  assert.equal(limiter.tryAcquire('k'), false)
  current = 1_000
  assert.equal(limiter.tryAcquire('k'), true)
})
