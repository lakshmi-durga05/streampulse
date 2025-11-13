let client = null
let enabled = false

async function initRedis() {
  if (client || enabled) return client
  try {
    const { createClient } = await import('redis')
    const url = process.env.REDIS_URL || 'redis://localhost:6379'
    client = createClient({ url })
    client.on('error', () => {})
    await client.connect()
    enabled = true
  } catch (e) {
    client = null
    enabled = false
  }
  return client
}

async function getCache(key) {
  try {
    if (!enabled) return null
    if (!client) await initRedis()
    const v = await client.get(key)
    if (!v) return null
    return JSON.parse(v)
  } catch {
    return null
  }
}

async function setCache(key, value, ttlSec = 60) {
  try {
    if (!enabled) return false
    if (!client) await initRedis()
    await client.set(key, JSON.stringify(value), { EX: ttlSec })
    return true
  } catch {
    return false
  }
}

export { initRedis, getCache, setCache }
