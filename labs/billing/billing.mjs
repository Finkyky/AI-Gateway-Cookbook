export class BillingSession {
  constructor({
    requestId = 'req-demo',
    balanceMicros = 1_000_000,
    priceInPerToken = 2,
    priceOutPerToken = 8,
  } = {}) {
    this.requestId = requestId
    this.balanceMicros = balanceMicros
    this.priceInPerToken = priceInPerToken
    this.priceOutPerToken = priceOutPerToken
    this.reservedMicros = 0
    this.settledMicros = 0
    this.refundedMicros = 0
    this.status = 'open'
  }

  maxCost(inputTokens, maxOutputTokens) {
    return inputTokens * this.priceInPerToken + maxOutputTokens * this.priceOutPerToken
  }

  reserve(inputTokens, maxOutputTokens) {
    if (this.status !== 'open') throw new Error(`cannot reserve in state ${this.status}`)
    const amount = this.maxCost(inputTokens, maxOutputTokens)
    if (amount > this.balanceMicros) throw new Error('insufficient_balance')
    this.balanceMicros -= amount
    this.reservedMicros = amount
    this.status = 'reserved'
    return amount
  }

  settle(inputTokens, outputTokens) {
    if (this.status !== 'reserved') throw new Error(`cannot settle in state ${this.status}`)
    const actual = inputTokens * this.priceInPerToken + outputTokens * this.priceOutPerToken
    if (actual > this.reservedMicros) throw new Error('actual_exceeds_reservation')
    const refund = this.reservedMicros - actual
    this.balanceMicros += refund
    this.settledMicros = actual
    this.refundedMicros = refund
    this.reservedMicros = 0
    this.status = 'settled'
    return { actual, refund }
  }

  refund() {
    if (this.status !== 'reserved') return 0
    const amount = this.reservedMicros
    this.balanceMicros += amount
    this.refundedMicros = amount
    this.reservedMicros = 0
    this.status = 'refunded'
    return amount
  }
}
