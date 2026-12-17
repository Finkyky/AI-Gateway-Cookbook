export class SlidingWindowLimiter {
  constructor({ limit, windowMs, now = () => Date.now() }) {
    this.limit = limit
    this.windowMs = windowMs
    this.now = now
    this.buckets = new Map()
  }

  tryAcquire(key = 'default') {
    const current = this.now()
    const cutoff = current - this.windowMs
    const timestamps = (this.buckets.get(key) || []).filter((ts) => ts > cutoff)
    if (timestamps.length >= this.limit) {
      this.buckets.set(key, timestamps)
      return false
    }
    timestamps.push(current)
    this.buckets.set(key, timestamps)
    return true
  }

  remaining(key = 'default') {
    const cutoff = this.now() - this.windowMs
    const timestamps = (this.buckets.get(key) || []).filter((ts) => ts > cutoff)
    return Math.max(0, this.limit - timestamps.length)
  }
}

export class TokenBucketLimiter {
  constructor({ capacity, refillPerSecond, now = () => Date.now() }) {
    this.capacity = capacity
    this.refillPerSecond = refillPerSecond
    this.now = now
    this.buckets = new Map()
  }

  bucket(key) {
    if (!this.buckets.has(key)) {
      this.buckets.set(key, { tokens: this.capacity, last: this.now() })
    }
    return this.buckets.get(key)
  }

  tryAcquire(key = 'default', amount = 1) {
    const current = this.now()
    const bucket = this.bucket(key)
    const elapsed = Math.max(0, current - bucket.last) / 1000
    bucket.tokens = Math.min(this.capacity, bucket.tokens + elapsed * this.refillPerSecond)
    bucket.last = current
    if (bucket.tokens < amount) return false
    bucket.tokens -= amount
    return true
  }
}
