-- Redis sliding-window rate limit.
-- KEYS[1] = limiter key, ARGV = limit, window_ms, now_ms, request_id
local key = KEYS[1]
local limit = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local now = tonumber(ARGV[3])
local request_id = ARGV[4]

redis.call('ZREMRANGEBYSCORE', key, 0, now - window)
local used = redis.call('ZCARD', key)
if used >= limit then
  return 0
end

redis.call('ZADD', key, now, request_id)
redis.call('PEXPIRE', key, window)
return 1
