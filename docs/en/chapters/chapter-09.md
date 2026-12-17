---
title: "Chapter 9: Inside Key Pools"
seoTitle: "API key pools: scheduling and availability"
description: "Compare round-robin and weighted scheduling within a channel, and see how availability affects which key handles the next call."
---

# Chapter 9: Inside Key Pools

The phrase “key pool” sounds like insider jargon. Take it apart and it is plain: you hold a bunch of upstream keys or accounts, whoever grabs one first cannot win, so someone has to assign them by rules and swap to the next when one breaks.

Before writing algorithms, picture a normal morning. You have three keys: the first hit its rate limit last night, the second still has quota, the third was just topped up and needs verification. Ten people call the model at once. The gateway must pick a usable key within milliseconds—and not hand out the one cooling down.

The demo is a miniature of that logic. Switch between round robin, weighted random, and least used; then switch on “first key returns 429” and watch the bad key get skipped.

<DemoFrame src="/demos/key-pool.html" title="Demo: key-pool scheduler" height="680px" />

## First, sort the words out

| Concept | What it is |
| --- | --- |
| Channel | One upstream config: provider type, URL, models, group, priority |
| Key / credential | Upstream credential: API key, OAuth account, subscription account |
| Key pool | Multiple API keys under one channel |
| Account pool | Broader: accounts, subscription quotas, sessions, cookies/OAuth tokens |
| Ability | `(group, model)` → channel mapping |

## Why make it so complicated?

Pooling is forced by reality. One key has RPM, TPM, and concurrency caps and never carries a team. Keys expire, get banned, or run out of quota. Accounts differ in price, region, and model access. Without state management, you are stuck swapping keys by hand after an incident.

## The tables

Three tables carry the core:

```sql
CREATE TABLE channels (
  id BIGSERIAL PRIMARY KEY,
  name TEXT, provider TEXT, base_url TEXT,
  group_name TEXT, priority INT DEFAULT 0, weight INT DEFAULT 1,
  status TEXT DEFAULT 'enabled'
);

CREATE TABLE channel_keys (
  id BIGSERIAL PRIMARY KEY,
  channel_id BIGINT REFERENCES channels(id),
  key_cipher BYTEA NOT NULL,
  key_fingerprint TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active', -- active|cooling|disabled
  cooldown_until TIMESTAMPTZ,
  used_requests BIGINT DEFAULT 0,
  fail_count INT DEFAULT 0
);

CREATE TABLE abilities (
  group_name TEXT, model TEXT, channel_id BIGINT,
  enabled BOOLEAN DEFAULT true,
  priority INT, weight INT,
  PRIMARY KEY (group_name, model, channel_id)
);
```

Channels come from abilities; keys come from channel_keys. The encrypted key sits in `key_cipher`, the UI sees only a fingerprint, and state plus cooldown live in the table so a restart does not forget them.

## Ways to pick a key

Round robin is fairest—keep an index and walk it. Random is simple for identical keys. Weighted random fits different capacities. Least used picks the key with the lowest usage. In production you more often see a health score blending failure rate, latency, and remaining quota, plus priority tiers for primary/backup.

More important than the algorithm is **filtering**: skip anything not active, still cooling, out of quota, or at concurrency limit. Otherwise the prettiest algorithm will still route traffic to a cooling key.

## Per-key constraints

Beyond global limits, each key needs its own RPM/TPM, concurrency, and in-flight count. Put concurrency slots in Redis with lease expiry so crashed processes release automatically:

```lua
local key = KEYS[1]
local limit = tonumber(ARGV[1])
local lease = tonumber(ARGV[2])
local n = redis.call('INCR', key)
if n == 1 then redis.call('EXPIRE', key, lease) end
if n > limit then
  redis.call('DECR', key)
  return 0
end
return 1
```

Release when the request finishes, and make release idempotent so retries do not push counters negative.

## The life of a key

```text
import → encrypt → connectivity test → active
active --429/timeout--> cooling (until cooldown_until)
active --401/403/repeated failures--> disabled (manual or probe)
disabled --probe succeeds--> active
```

Prefer upstream `Retry-After` for cooldown; otherwise exponential backoff. On 401/403 do not delete the key forever—disable it first. When cooldown expires, enter a half-open state with a trickle of traffic and fully open on success. And remember 400/422 are request problems; they should not change key state.

## Why sticky sessions matter

Multi-turn chat, tool calls, and prompt-cached requests lose upstream cache and context when keys switch constantly. Use `session_id` or user ID as an affinity key in Redis with a TTL. If the pinned key fails, delete the affinity immediately, reselect, and tell the client it may retry.

One safety floor: affinity mappings must carry a tenant dimension. Never pin tenant A's session to tenant B's key.

## How real projects implement it

- **New API**: ability index + priority/weight + multi-key round robin or random + channel affinity + retries + auto-disable.
- **Sub2API**: OAuth/API-key account pool + sticky sessions + per-user/account concurrency slots + 401/403/429 classification + account tests.
- **Rainway AI Gateway**: control-plane config distributed to BFE/EPP, multi-cluster multi-key weighted routing, model pricing/RMB quotas, route fallback.

## The compliance line that must be said

Legitimate cases are a company load-balancing and failing over its own API keys, or distributing through officially authorized channels.

But if a pool comes from shared/resold subscription accounts, stolen credentials, or bypassing provider risk controls, it may violate terms of service or even law. Sub2API's README carries that warning itself. A textbook and a real product must draw this line clearly—do not turn the technical book into a grey-market manual.

## Questions to take away

1. Draw the `channel_keys` state machine and add a half-open probing state.
2. A pinned key for multi-turn chat returns 429—what should the client get, and what should the server remove?
3. A tiny team has three keys. Is round robin enough? When do you need weights or health scores?

::: details One layer deeper: scheduler pseudocode

```text
pick(channel, request):
  candidates = keys(channel).filter(k =>
    k.status == active and
    rpm_ok(k) and tpm_ok(k) and concurrency_ok(k))
  if empty: return None
  if affinity(request) exists and in candidates: return affinity key
  key = strategy(candidates)
  acquire_slot(key)
  return key
```

Write the error classification back into key/channel state on every failure so the next scheduling pass avoids it automatically; do not expect the business layer to clean up after you.
:::

## Hands-on lab: a key pool with cooldown and disable

The code is in labs/key-pool. Run the tests, add priority (pick the highest tier, then weight within it) and a half-open probe; finish with a test where all three keys return 429.

~~~bash
node labs/key-pool/test.mjs
~~~

Tip: the scheduler earns its keep through error classification; a 400/422 should not put a key into cooldown.

Code:[labs/key-pool](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/key-pool)
