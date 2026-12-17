export class KeyPool {
  constructor(keys, { now = () => Date.now(), random = Math.random } = {}) {
    this.now = now
    this.random = random
    this.keys = keys.map((key) => ({
      weight: 1,
      limit: Number.POSITIVE_INFINITY,
      used: 0,
      status: 'active',
      cooldownUntil: 0,
      failures: 0,
      ...key,
    }))
  }

  tick() {
    const current = this.now()
    for (const key of this.keys) {
      if (key.status === 'cooling' && key.cooldownUntil <= current) {
        key.status = 'active'
        key.cooldownUntil = 0
      }
    }
  }

  available() {
    this.tick()
    return this.keys.filter((key) => key.status === 'active' && key.used < key.limit)
  }

  pick() {
    const pool = this.available()
    if (!pool.length) return null
    const totalWeight = pool.reduce((sum, key) => sum + key.weight, 0)
    let roll = this.random() * totalWeight
    for (const key of pool) {
      roll -= key.weight
      if (roll <= 0) return key
    }
    return pool[pool.length - 1]
  }

  markRateLimited(id, cooldownMs = 60_000) {
    const key = this.keys.find((item) => item.id === id)
    if (!key) return
    key.status = 'cooling'
    key.cooldownUntil = this.now() + cooldownMs
    key.failures += 1
  }

  markAuthFailed(id) {
    const key = this.keys.find((item) => item.id === id)
    if (!key) return
    key.status = 'disabled'
    key.failures += 1
  }

  markSuccess(id) {
    const key = this.keys.find((item) => item.id === id)
    if (!key) return
    key.used += 1
    key.failures = 0
    if (key.status === 'cooling') {
      key.status = 'active'
      key.cooldownUntil = 0
    }
  }
}
