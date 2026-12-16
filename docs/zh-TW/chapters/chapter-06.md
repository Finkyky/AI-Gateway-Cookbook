---
title: 第 6 章 認證、授權與多租戶
description: 閘道器裡最值錢的東西其實不是程式碼，而是那些上游 Key。
---

# 第 6 章 認證、授權與多租戶

凌晨三點，安全告警響了：有人在一個公開倉庫裡翻到了一把上游 Key，已經刷了小半天的額度。

排查時才發現，這把 Key 被三個服務共用，其中一個還是外包同事的測試指令碼；服務日誌裡又坦坦蕩蕩地列印了完整的 `Authorization` 頭；想吊銷它，還得挨個問一遍誰在用它。

閘道器把 Key 收攏之後，這類事才好管。但前提是：認證、授權、多租戶隔離三件事得分開設計。

**認證**解決“你是誰”，**授權**解決“你能幹什麼”，**多租戶**解決“你別看到別人的東西”。

<DemoFrame src="/demos/auth-rbac.html" title="互動示範 · 第 6 章" height="620px" />

## 給呼叫方的 Key，不是給上游的 Key

閘道器發給使用者的叫客戶端令牌，比如 `sk-...`；閘道器自己藏著的是上游真 Key。兩者絕不能混用。客戶端令牌建議：

- 建立時只展示一次明文，庫裡存雜湊和字首；
- 繫結使用者、分組、過期時間、額度、允許的模型和 IP；
- 可以隨時停用、輪換；
- 校驗時先按字首找記錄，再比對雜湊，熱點路徑加一層短期快取。

上游 Key 則加密儲存，介面最多顯示 `sk-...abcd` 這樣的指紋，任何時候都不返給呼叫方。

## 令牌上該掛什麼

| 欄位 | 做什麼用 |
| --- | --- |
| `user_id` / `group` | 歸屬與分組，決定費率和可用模型 |
| `key_prefix` / `key_hash` | 定位與校驗 |
| `expires_at` | 過期時間 |
| `quota_limit` / `used_quota` | 額度上限與已用量 |
| `allowed_models` | 模型白名單，可以支援通配 |
| `allowed_ips` | IP/CIDR 限制 |
| `rpm_limit` / `tpm_limit` | 令牌級限流 |
| `status` | 啟用、停用、過期 |

如果落到表裡，大概長這樣：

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

原則是：鑑權只做查表和快取，別在每次請求裡跑一堆複雜規則。

## 角色、分組和企業登入

後臺不要把管理員全做成超級使用者。至少拆開“看日誌”“改渠道”“管使用者”三類許可權，免得出一次事故連帶一片。

分組比角色更偏業務：決定這個使用者能用哪些模型、走哪些渠道、按什麼倍率收費。企業客戶還會要 OIDC、SAML SSO、SCIM 同步、2FA/Passkey。記住 SCIM 是同步成員用的，不是登入協議；多節點部署時，會話和加密金鑰必須共享，不然換臺機器 Cookie 就失效。

## 多租戶最容易忘的地方

多租戶不只是“表裡加個 tenant_id”。下面這些地方，漏一個就可能串資料：

- **快取**：快取鍵只用 Prompt，不區分租戶——A 租戶的問題命中了 B 租戶的答案。
- **限流**：全站共用一個計數器，一個租戶把所有人的額度吃光。
- **日誌**：所有租戶混在一張表裡，後臺查詢不做許可權過濾。
- **親和**：一個租戶的會話粘到了另一個租戶的 Key 上。
- **工具許可權**：任何令牌都能呼叫所有 MCP 工具。
- **配置**：租戶管理員改到了全域性渠道。

做隔離時記住一個笨辦法：凡是有 key 的地方（快取鍵、限流鍵、鎖、日誌查詢條件），都問一句“這裡面帶租戶了嗎？”

## 留兩個問題

1. 為什麼資料庫裡不要直接存明文令牌？如果上游 Key 必須可逆讀取，加密應該怎麼設計？
2. 給一個令牌設計策略：只允許 gpt 系列模型、每天 1 萬 token、最多 10 個 IP。

::: details 想再往下挖一層：認證的幾個細節

認證快取能顯著降低資料庫壓力，但吊銷令牌時必須主動清快取或者遞增版本號，不然停用了還能用幾分鐘。上游憑據失效（上游返 401）和客戶端令牌無效（閘道器返 401）是兩回事，前者應該返回 502 並標記 Key 停用，別讓使用者以為自己的 Key 壞了。多節點還要統一加密金鑰和會話金鑰，TOTP、Cookie、加密憑據才能互通。
:::
