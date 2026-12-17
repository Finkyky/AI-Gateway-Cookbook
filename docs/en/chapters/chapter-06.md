---
title: "Chapter 6: Authentication, Authorization, and Multi-Tenancy"
seoTitle: "Authentication and tenant isolation in AI gateways"
description: "Follow identity checks and model permissions through a multi-tenant gateway, then see how to attribute usage to the right team."
---

# Chapter 6: Authentication, Authorization, and Multi-Tenancy

Three in the morning, a security alert fires: someone found an upstream key in a public repo and has been burning quota for hours.

By the time you investigate, the key turns out to be shared by three services, one of them an outsourced contractor's test script. Service logs cheerfully print the full `Authorization` header. And revoking the key means asking around who still depends on it.

A gateway makes this manageable by pulling all the keys into one place—provided authentication, authorization, and tenant isolation are designed separately.

**Authentication** is “who are you”, **authorization** is “what may you do”, and **multi-tenancy** is “you cannot see anyone else's data.”

<DemoFrame src="/demos/auth-rbac.html" title="Interactive demo · Chapter 6" height="620px" />

## The caller's key is not the upstream key

The credential a gateway gives to users is a client token like `sk-...`; the real upstream keys stay hidden inside the gateway. Never mix them up. For client tokens:

- Show plaintext only once when created; store a hash and a prefix;
- Bind to a user, group, expiry, quota, allowed models, and IPs;
- Allow disabling and rotation at any time;
- On verify, locate by prefix then compare the hash, with a short-lived cache on the hot path.

Upstream keys are stored encrypted. The UI shows at most a fingerprint like `sk-...abcd`; they never go back to callers.

## What hangs on a token

| Field | Purpose |
| --- | --- |
| `user_id` / `group` | Ownership and group; pricing and model access |
| `key_prefix` / `key_hash` | Lookup and verification |
| `expires_at` | Expiry |
| `quota_limit` / `used_quota` | Cap and consumption |
| `allowed_models` | Model allowlist, possibly wildcards |
| `allowed_ips` | IP/CIDR restrictions |
| `rpm_limit` / `tpm_limit` | Per-token rate limits |
| `status` | Active, disabled, expired |

In a table it looks roughly like this:

```sql
CREATE TABLE api_tokens (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL,
  key_prefix TEXT NOT NULL,
  key_hash TEXT NOT NULL UNIQUE,
  group_name TEXT NOT NULL DEFAULT 'default',
  status TEXT NOT NULL DEFAULT 'active',
  expires_at TIMESTAMPTZ,
  quota_limit BIGINT,
  used_quota BIGINT NOT NULL DEFAULT 0,
  allowed_models JSONB,
  allowed_ips JSONB,
  rpm_limit INT,
  tpm_limit INT
);
```

The rule: auth is lookup plus cache, not a pile of complex rules on every request.

## Roles, groups, and enterprise login

Do not make every admin a superuser. At least split “view logs”, “edit channels”, and “manage users”, so one mistake does not take the whole place down.

Groups are more business-facing: they decide which models and channels a user may touch and what multiplier applies. Enterprise customers will ask for OIDC, SAML SSO, SCIM provisioning, and 2FA/Passkey. Remember SCIM syncs members, it is not a login protocol; and multi-node deployments must share session and encryption keys, or cookies stop working when traffic switches nodes.

## What multi-tenancy always forgets

Multi-tenancy is more than adding `tenant_id` to tables. Miss any of these and data leaks:

- **Cache**: the cache key contains only the prompt, so tenant A hits tenant B's answer.
- **Rate limits**: one global counter lets a single tenant consume everyone's allowance.
- **Logs**: all tenants share a table and queries lack permission filters.
- **Affinity**: tenant A's session gets pinned to tenant B's key.
- **Tool permissions**: any token can call every MCP tool.
- **Config**: a tenant admin can edit global channels.

A dumb but effective habit: everywhere there is a key—cache key, rate-limit key, lock, log filter—ask “does this include the tenant?”

## Two questions

1. Why not store plaintext tokens in the database? If upstream keys must be decryptable, how should encryption be designed?
2. Design a token policy: only gpt models, 10k tokens per day, at most 10 IPs.

::: details One layer deeper: authentication details

Auth caching takes a lot of load off the database, but revoking a token must actively clear the cache or bump a version—otherwise a disabled token still works for a few minutes. Upstream credential failure (upstream 401) and invalid client token (gateway 401) are different things: the former should return 502 and mark the key disabled, so users do not think their own key broke. Multi-node setups must share encryption and session keys so TOTP, cookies, and encrypted credentials all work across nodes.
:::
