import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BillingSession } from './billing.mjs'

test('reserve, settle, and refund the difference', () => {
  const session = new BillingSession()
  const reserved = session.reserve(1_000, 2_000)
  assert.equal(reserved, 18_000)
  assert.equal(session.balanceMicros, 982_000)

  const result = session.settle(1_000, 800)
  assert.equal(result.actual, 8_400)
  assert.equal(result.refund, 9_600)
  assert.equal(session.balanceMicros, 991_600)
  assert.equal(session.status, 'settled')
  assert.equal(session.refund(), 0)
})

test('upstream failure refunds the full reservation', () => {
  const session = new BillingSession({ balanceMicros: 100_000 })
  session.reserve(1_000, 2_000)
  assert.equal(session.refund(), 18_000)
  assert.equal(session.balanceMicros, 100_000)
  assert.equal(session.status, 'refunded')
})

test('insufficient balance never reserves', () => {
  const session = new BillingSession({ balanceMicros: 10 })
  assert.throws(() => session.reserve(1_000, 2_000), /insufficient_balance/)
  assert.equal(session.status, 'open')
  assert.equal(session.balanceMicros, 10)
})

test('wrong state transitions are rejected', () => {
  const session = new BillingSession()
  assert.throws(() => session.settle(1, 1), /cannot settle/)
  session.reserve(10, 10)
  assert.throws(() => session.reserve(10, 10), /cannot reserve/)
})
