---
title: 第 8 章 路由與負載均衡
description: 同一個模型掛著三家供應商，流量該先給誰？這是一本交通排程手冊。
---

# 第 8 章 路由與負載均衡

假設同一個模型接了三家供應商：A 最便宜但偶爾排隊，B 最穩但貴，C 是新籤的備用渠道。現在來了一個請求，閘道器得在幾毫秒內決定：用哪個模型、走哪條渠道、拿哪把 Key？

這就是路由。它不玄乎，本質上是給每個請求找一個“儘量便宜、儘量快、儘量不出錯”的落點。

<DemoFrame src="/demos/routing.html" title="互動示範 · 第 8 章" height="620px" />

## 先對齊名字

客戶嘴裡說 `my-chat`，背後可能是 OpenAI 的某個模型，也可能是 Anthropic 的另一個。對外暴露穩定的模型別名，內部維護對映表：

```json
{
  "my-chat": [
    { "provider": "openai", "model": "gpt-4.1-mini", "channel_group": "default" },
    { "provider": "anthropic", "model": "claude-sonnet-4-5", "channel_group": "backup" }
  ]
}
```

好處很實際：客戶端不用感知供應商變更，你想換預設模型、做灰度或者降級，改表就行。

## 先選優先順序，再在層內抽籤

New API 的 Ability 模型是個很經典的實現：每個 `(分組, 模型)` 對應多個渠道，每個渠道有 `priority` 和 `weight`。先只在最高優先順序層裡挑；這一層全掛了或被停用了，才掉到下一層。同一層內部，按權重隨機：

```go
func pickWeighted(channels []Channel) Channel {
  total := 0
  for _, c := range channels { total += c.Weight }
  roll := rand.Intn(total)
  for _, c := range channels {
    roll -= c.Weight
    if roll < 0 { return c }
  }
  return channels[len(channels)-1]
}
```

優先順序決定“主備關係”，權重決定“同一層裡流量怎麼分”。理解這兩件事，路由表就不難看了。

## 有些請求不能隨便換人

多輪對話、工具呼叫、帶 Prompt 快取的請求，最好固定落在同一個渠道或 Key 上。原因很樸素：頻繁換號，上游的快取命中不了，上下文也可能丟。

常見做法是從 `session_id` 請求頭或使用者標識裡抽一個親和鍵，在 Redis 裡記“這個會話 → 哪個渠道”，帶 TTL，成功後重新整理。New API 做了渠道親和；Sub2API 做的是粘性會話，還特意提到 Nginx 預設會丟掉帶下劃線的頭（比如 `session_id`），要開 `underscores_in_headers on`。

還有個坑：粘住的那把 Key 或渠道突然掛了，親和對映必須馬上刪掉並重選，不能一直把流量往壞路上送。

## 自動分組和跨組回退

如果令牌屬於 `auto` 分組，閘道器可以按授權順序逐個分組嘗試：先把第一個分組所有優先順序耗盡，再切到下一個。適合套餐降級、跨團隊共享池位、主備容量。

## 按價格、延遲和能力選

- 便宜優先：簡單請求給便宜模型，失敗或複雜度高再升級。
- 延遲優先：根據最近一段時間的 p95 和 TTFT，給快的渠道更高權重。
- 能力優先：帶圖片的只去支援視覺的模型，要工具呼叫或長上下文的同理。
- 語義路由：先用分類或向量判斷問題難易，再決定大小模型。這個思路很好聽，但誤判不少，先離線評估、灰度放量。

## 失敗了怎麼退

錯誤要分類處理：401/403 停用 Key，429 冷卻，5xx/超時降級渠道，400/422 直接返給客戶端不重試。重試還要有總次數和總超時預算，別把一次故障放大成流量風暴。連續失敗的渠道自動摘除，過段時間用少量流量探測，好了再放回去。

## 三家專案的做法，放在一起看

New API 靠能力表加優先順序分層、權重隨機、多 Key 輪詢/隨機、渠道親和、失敗重試和自動停用。Sub2API 更像賬號排程器：粘性會話，按使用者和賬號限制併發，401 暫時移出排程，403 當權限失敗，429 冷卻。壬遠 AI 閘道器把排程放進 EPP 和控制面配置，支援多叢集、多 API-Key 加權路由、模型定價/RMB 配額和路由 fallback。

## 深挖 HiRoute：從“選渠道”走到“選模型階段”

前面幾節都在回答同一個模型下的問題：走哪條渠道、拿哪把 Key、掛了怎麼退。HiRoute 把問題又往上推了一層：**同一個長任務裡，不同階段值不值得用更貴的主力模型？**

HiRoute 是 [higress-group/HiRoute](https://github.com/higress-group/HiRoute) 開源的本地智慧路由引擎（Apache-2.0，Rust 實現）。它夾在你的 Agent（Codex、Claude Code、Qoder、Pi、OpenCode 等）和模型服務之間，不改變你熟悉的工作方式，只決定當前這一段工作交給“常規/經濟模型組”還是“主力模型組”。下面結合它的官方指南和原始碼，拆開看它的實現原理、邊界和可借鑑的細節。

### 1. 先把問題換掉：傳統路由 vs 階段選模

傳統閘道器路由的輸入是“渠道健康、優先順序、權重、價格、延遲”，輸出是“這次請求走哪個渠道/Key”。HiRoute 的輸入是“任務時間線”，輸出是“這一段工作用哪個模型組”。

它最典型的分工是：**大量資料整理交給經濟模型，少數關鍵判斷交給主力模型**。官方公開的 Astra × Qwen 案例裡，同一驗收標準下，整單 API 等價成本從 $1.95–$1.99 降到 $0.15–$0.16（約 90% 的下降；這是單個案例的估算，不是普遍承諾）。另一個長任務案例中，Qwen 做到一半被判定不勝任，自動交給 Astra 完成上下文交接與實現，最終通過 343 項驗收。

這給閘道器設計者的啟發是：**路由不一定是“把同一個模型分給不同供應商”，也可以是“把一個任務的不同階段分給不同能力的模型”。** 兩者不是替代關係：HiRoute 負責選模型組，模型組內部仍然可以接傳統閘道器去做渠道、Key、限流、計費和故障切換。

### 2. 四種路由模式，先分清產品語義

原始碼用 `MaterializedRouteV1` 把路由拆成四種模式（[`crates/gateway/src/planning/types.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/types.rs)）：

| 模式 | 怎麼選 | 適合什麼 |
|---|---|---|
| 固定模型（Fixed / Custom） | 按配置的候選順序嘗試，跳過能力不滿足或暫時不可用的候選 | 需要可預測的固定順序，或同一個模型不同訂閱/API 來源 |
| 按難度分流（SmartSaving / Difficulty routing） | 用決策模型或本地啟發式規則判斷當前任務難度，選常規組或主力組 | 大量簡單工作 + 少量複雜判斷 |
| 自定義分支（Custom branches） | 先按任務條件判斷類別（如寫作/審閱），再在該分支內選常規/主力 | 不同任務型別需要不同模型組合 |
| 免費優先（FreeFirst） | 先按固定順序嘗試免費候選，耗盡後可停或回退到主力組 | 想盡量白嫖免費額度，又不想徹底失去兜底 |

這些模式只決定“候選組怎麼選”；組內具體先試哪個模型，由下面會講的 `GroupPolicyV1` 和確定性 Planner 決定。

### 3. 三問決策：把“難不難”拆成任務時間線

按難度分流（以及自定義分支）可以接決策模型。每條新使用者訊息到來時，決策模型在**一次請求裡獨立回答三個問題**：

1. **上一步做得怎麼樣？（competence score）**：對上一條實際執行階段打分，預設用 0 / 0.5 / 1 三個錨點；同時進入模型表現報告和信任度建議。
2. **這一步有多難？（simple probability）**：判斷當前使用者任務需要多少推理和不確定性；它是“任務簡單機率”，不是“模型答對的機率”。
3. **上一步的問題會帶進下一步嗎？（earlier problem relevance）**：如果上一步低於勝任下限、且問題仍與接下來的工作相關，就觸發“低分保護”讓主力接手；問題不再相關就解除保護。

第一輪沒有上一步，只看難度。決策模型**只負責回答三個問題**，閾值、選組、執行都在 HiRoute 裡，所以你可以調路由策略而不用改提示詞。

決策模型看到一個經過約束的請求上下文：當前使用者內容 + 允許的執行歷史（使用者內容、已接受的助手文本、有序工具名和粗粒度結果）；**不包含 system/developer 提示詞、工具引數、工具結果正文和執行模型的憑據**。連線測試只發固定合成輸入來檢查協議欄位和連通性，不能證明它在你真實任務上的判斷準確率。

### 4. 選組公式：邊界比“看起來差不多”重要

真正執行選組的程式碼在 [`crates/gateway/src/core_runtime/classification/group_policy.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy.rs)。把它壓成虛擬碼，核心邏輯大概是這樣：

```text
如果分支只有一個組:
    直接選 Regular（SingleGroup）
如果本輪簡單機率缺失/非法:
    選 Primary（DegreeUnavailable）
base = 簡單機率 >= 閾值 ? Regular(SimpleTask) : Primary(ComplexTask)

如果上一步評分滿足“新鮮、完整、可歸屬、同類別/同版本/同評分標準”，
且 score < 勝任下限:
    如果之前問題的相關機率 < 0.5:
        解除歷史約束，返回 base            // Suppressed
    如果相關機率不可用:
        保守保留保護，返回 Primary         // RetainedUnavailable
    返回 Primary（LowCompetence）
返回 base
```

原始碼裡真正做比較的幾行很樸素（簡化註釋）：

```rust
if probability < f64::from(judgment.degree.simple_threshold_millis) / 1000.0 {
    outcome.decision.execution_group = ExecutionGroupV1::Primary;
    outcome.decision.selection_reason = ModelGroupReasonV1::ComplexTask;
} else {
    outcome.decision.execution_group = ExecutionGroupV1::Regular;
    outcome.decision.selection_reason = ModelGroupReasonV1::SimpleTask;
}
```

然後才進入低分保護：它要求評分屬於上一實際執行階段、與當前類別/釋出版本/評分標準一致、非 partial，且 `score < floor`。滿足後如果問題仍相關，才把組改成 `Primary` 並記錄 `LowCompetence`。

這些邊界在 [`group_policy_tests.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy_tests.rs) 裡被釘得很死：

- 簡單機率 `0.8`、勝任分 `0.5` → Regular；`0.799` → Primary；`0.8` 配 `0.499` → Primary 低分保護；機率缺失 → Primary。
- 閾值設為 `0` 時，`0` 仍然算 Simple，但低分保護獨立生效。
- 部分評分、跨任務類別、改過版本或評分標準不匹配的評分，不能觸發保護。
- 每條新使用者訊息重新判斷，不保留“上一輪升到主力就永遠主力”的游標；單組分支直接 Regular。
- 相關機率 `< 0.5` 只解除歷史約束，仍按本輪難度選組；複雜任務繼續 Primary；相關機率不可用時保守保留保護。

“未評分不等於零分，舊的低分不會反覆生效，主力階段也可以觸發下一次保護，但不會造出第三組。”這幾句話基本概括了它的狀態機。

### 5. 純演算法路徑：不接決策模型也能路由

HiRoute 並不是“沒有大模型就不能工作”。在按難度分流裡，可以切換到**本地啟發式規則（Heuristic rules）**；它不呼叫任何決策模型，沒有額外網路延遲，也不會生成勝任分。

對應原始碼在 [`crates/gateway/src/planning/complexity.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/complexity.rs) 的 `ComplexityV1::decide`。它先做使用者文本投影，把程式碼塊/diff 後設資料等結構訊號抽出來，再按規則打分：

| 訊號 | 加分 | 理由碼 |
|---|---:|---|
| 命中使用者自定義的複雜短語 | 直接判複雜 | `UserComplexPhrase` |
| 深度推理詞（架構設計、系統設計、併發/死鎖、效能最佳化、安全審計、根因分析、多目標權衡等） | +2 | `DeepReasoning` |
| 提到多個檔案/模組，或出現“整個倉庫/整個專案/跨模組”等廣域詞 | +2 | `MultiFileScope` |
| 至少 2 條編號/列表要求 | +1 | `MultiConstraint` |
| 實現類動作詞（實現/編寫/修復/除錯/重構/測試/審查…） | +1 | `ImplementationAction` |
| 出現 diff 或堆疊/診斷資訊 | +1 | `FailureOrDiffStructure` |
| 人類語義文本長度 500–1499（去空白字元） | +1 | `HumanLengthMedium` |
| 長度 ≥ 1500 | +2 | `HumanLengthLarge` |

閾值固定為 `3`（`COMPLEXITY_THRESHOLD`）：總分 `>= 3` 選 Primary，否則 Regular。結果裡會帶上 `complexity_score`、`threshold` 和 `reason_codes`，所以哪怕沒有決策模型，你仍然能解釋“為什麼走了主力”。

幾個容易忽略的細節：

- 純續接（如“繼續”“按上面做”）會被標成 `Unresolved` 並保守走主力/兜底，而不是假裝自己知道上下文；如果原生證據能證明是同一任務裡的工具續接，則繼承已有決策。
- 它是本地、確定性、零外部呼叫的，適合先跑通或作為決策模型超時/不可用時的回退；但關鍵詞和結構特徵很粗，語言變化、表達方式改變都會影響命中，也**不會產生勝任度評分/低分保護/信任報告**。
- 原始碼裡還有完整的結構特徵提取（如多模組引用、程式碼塊、diff、編號要求、非空白字元數），並用 `payload_digest` 把規則版本和關鍵詞列表凍結進發布配置，避免“改了規則但歷史決策無法追溯”。

### 6. 候選排序不是“隨機抽籤”，而是確定性 Planner

選完組之後，HiRoute 不是直接在候選列表裡 `rand()`，而是用確定性 Planner 生成一份**凍結的候選賬本（Frozen Candidate Ledger）**。Planner 的模組註釋寫得很直白：它沒有埠，不能讀憑證、執行時狀態、網路、時鐘、冷卻或 observation；執行時只能消費它凍結出來的順序（[`crates/gateway/src/planner.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planner.rs)）。

組內排序策略有三種（`GroupPolicyV1`，見 [`crates/gateway/src/planning/ranking.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/ranking.rs)）：

| 組內策略 | 排序/排除規則 |
|---|---|
| `Manual` | 完全按配置宣告的候選順序，不做質量或價格重排 |
| `QualityFirst` | 必須有整體評分（`overall_score_tenths`），評分高優先；評分相同再看成本、親和、成本型別（Free < Subscription < Paid < Unknown）、計算範圍、宣告順序、穩定 binding |
| `CheapestWithRatingGuard` | 必須有一個帶評分的質量錨點；低於“錨點分 - 允許差距”的候選直接排除，未評分也排除；通過後在合格候選裡按有效成本從低到高排序，再按評分、親和等打破平局 |

排序之前還有一層**資格過濾**：請求需要圖片、工具、特定 tool choice、上下文視窗、最大輸出、流式能力、特定 reasoning profile，或者候選的協議/路徑/不透明狀態不可移植，都會被標成不同的 `ExclusionReasonCodeV1` 排除掉。這樣“選路”和“選能力”在同一份確定性賬本里就完成了。

還有一個和路由很像的細節：**ContextHold（上下文保持偏好）**。如果上一輪成功的候選仍在當前首選組裡，且 profile digest、reasoning profile 和當前請求資格都匹配，Planner 會把它插到候選賬本最前面（`ContextModelHold`），並給有確認快取或親和關係的候選打上 `ConfirmedCacheHold` / `UnconfirmedAffinityTieBreak` 理由。它的目的和傳統粘性會話一樣：儘量複用模型上下文和提示詞快取。

### 7. 故障接力：按凍結順序嘗試，失敗為什麼退

候選賬本凍結後，執行層只做一個有邊界的游標遍歷。結合 [`selection.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/runtime/driver/selection.rs) 和 [`attempt_outcome/mod.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/attempt_outcome/mod.rs)，規則可以記成四條：

1. **組內按序嘗試**：當前候選失敗，先看是否還能換同一候選上的下一把 Key；否則推進到下一個凍結候選。
2. **常規組 → 主力組**：常規候選耗盡後，可以接力到同一任務分支的主力組；直接選中主力組時只試主力，**不降級回常規**；單組分支耗盡就失敗。
3. **草稿/失敗不產生勝任分**：候選呼叫失敗不是“模型不勝任”，不會生成 0 分，也不會觸發下一次低分保護。
4. **提交後不換模型**：一旦開始向客戶端交付回答（body commit 之後），就不再悄悄切換模型；只有 pre-commit 失敗才允許接力。

`attempt_outcome` 還把失敗分得很細：憑據或額度失敗可以停留在同一 binding 換 Key；繫結過載/臨時錯誤/超時可以推進下一個候選；協議錯誤、永久客戶端錯誤、已提交後的失敗不能亂換。這和傳統閘道器裡“401 停用、429 冷卻、5xx 降級、400 不重試”是同一套直覺，只是物件從 Key/渠道變成了“凍結候選 + 憑證”。

### 8. 切換邊界：省下的錢，不會被快取損失吃掉

HiRoute 的另一個關鍵取捨是**只在明確邊界切換模型**：

- 同一輪裡的連續工具呼叫，通常沿用本輪已經凍結的決策，不每步換模型；
- 使用者發來新訊息時重新判斷；
- 上下文壓縮/重建時，根據歷史連續性決定是否重新判斷；
- 上一輪使用的模型如果仍在新選中的同一組裡可用，優先沿用，幫助複用上下文和 Prompt Cache。

官方快取分析給出了一個直觀結論：模型切換隻在切換後的第一次請求丟快取，之後的呼叫會重新命中；一次 40 次請求的編碼任務裡有 35 次沿用了已有選擇。往更便宜的模型切，舊上下文重新處理一次往往仍比貴模型讀快取便宜；往更貴的模型切，是在為能力付費。不要為了“每步都最優”而在工具呼叫之間來回換模型。

### 9. 信任、觀測和公開實驗

**信任檔位（Trust）**只改變路由，不改變 Agent 許可權、工具審批或沙箱。原始碼裡的 `contracts/routing/trust-levels.v1.json` 當前有四個命名檔位：

| 檔位 | simple probability 閾值 |
|---|---:|
| Trial（試用） | 0.9 |
| Familiar（熟悉，預設） | 0.8 |
| Trusted（信任） | 0.65 |
| Hands-off（放手） | 0.5 |

官方產品文件還列出 `Entrusted = 0`（把所有無低分保護的任務都儘量交給常規組），也支援填精確值；無論選哪檔，適用的低分保護仍然獨立生效。預設勝任下限是 0.5，所有閾值都以 0–1000 的整數千分位儲存，避免浮點漂移。

觀測記錄會把“這次為什麼選這個組”拆成可核對的事實：任務類別、簡單機率、當次閾值、選中的組、原因、實際執行的候選和位置、後續評分及其覆蓋範圍/完整性。模型表現報告彙總階段評分、常規組承擔比例和費用估算；有足夠證據時給上調/下調建議，並支援在最近 7 天活躍版本上回放。**已釋出的計劃、連線版本和評分標準是凍結的，草稿或後來的評分不會改寫歷史選組記錄。**

公開實驗的結果也很有參考價值：三問組合比“完整策略單問”更符合既定路由策略——工程場景 Jev 1.14 從 67.31% 提升到 96.15%，OpenAI Decisions 從 50.00% 到 91.35%；數學依賴場景 Jev 從 54.86% 到 100%，OpenAI Decisions 從 65.97% 到 88.89%。但要注意它的口徑：這是**事後複核子集**的“選組準確率”，不是任務完成率或實際節省；Jev 和 OpenAI 的呼叫也不是同一時間；OpenAI 結果來自研究介面卡，不代表內建連線的表現。讀任何路由 benchmark 都要先看“測的到底是什麼”。

### 10. 讀原始碼的路線

想自己繼續挖，可以按這個順序看：

| 檔案 | 看什麼 |
|---|---|
| [`docs/code-map/decision-foundation.md`](https://github.com/higress-group/HiRoute/blob/main/docs/code-map/decision-foundation.md) | 官方程式碼地圖：決策、路由、觀察分別歸誰管 |
| [`apps/website/content/guides/model-routing.zh.md`](https://github.com/higress-group/HiRoute/blob/main/apps/website/content/guides/model-routing.zh.md) | 產品行為、客戶端限制、低分保護、失敗接力的完整說明 |
| [`crates/gateway/src/core_runtime/classification/group_policy.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy.rs) | 選組、邊界、低分保護、相關性、觀察欄位 |
| [`crates/gateway/src/core_runtime/classification/group_policy_tests.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy_tests.rs) | 最值錢的邊界測試 |
| [`crates/gateway/src/planner.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planner.rs) | 確定性 Planner、`select_groups`、`apply_context_hold`、原因賬本 |
| [`crates/gateway/src/planning/ranking.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/ranking.rs) | Manual / QualityFirst / CheapestWithRatingGuard 排序 |
| [`crates/gateway/src/planning/complexity.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/complexity.rs) | 純本地啟發式規則、詞表、結構特徵、閾值 3 |
| [`crates/gateway/src/runtime/driver/selection.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/runtime/driver/selection.rs)、[`attempt_outcome/mod.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/attempt_outcome/mod.rs) | 候選游標、失敗分類、pre-commit 接力、換 Key |
| [`contracts/routing/trust-levels.v1.json`](https://github.com/higress-group/HiRoute/blob/main/contracts/routing/trust-levels.v1.json) | 信任檔位閾值 |
| [`news/2026-10-04-astra-qwen.zh-CN.md`](https://github.com/higress-group/HiRoute/blob/main/news/2026-10-04-astra-qwen.zh-CN.md)、[`news/2026-10-14-routing-cache-cost.zh-CN.md`](https://github.com/higress-group/HiRoute/blob/main/news/2026-10-14-routing-cache-cost.zh-CN.md) | 真實成本案例與快取分析 |

### 11. 什麼時候別用它

- **任務很短、每輪只有一兩次呼叫**：切模型帶來的收益有限，直接用固定模型更簡單；快取也來不及攤薄。
- **決策模型本身不可靠**：誤判“簡單/複雜”會讓你在需要強推理時省錯錢，或在不必要的地方升級；先用自己任務做離線評測。
- **把啟發式規則當質量評估**：它只判斷“文本像不像複雜任務”，不是勝任度；它沒有低分保護和信任報告。
- **所有模型都在一個供應商、只是做渠道容災**：傳統閘道器的優先順序、權重和 Key 池就夠了。
- **涉及嚴格許可權/審計**：HiRoute 的 Trust 不改許可權、審批和沙箱，許可權仍要由 Agent 和工具層自己管。

### 12. 動手實驗：本地復現三問選組與純演算法規則

倉庫裡新增了 [`labs/model-routing/`](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/model-routing)，不接任何模型 API，直接把 HiRoute 的關鍵規則做成可執行測試：

```bash
node labs/model-routing/test.mjs
```

實驗包含四個函式：`decideGroup`（閾值、低分保護、相關性、不可用）、`heuristicDecision`（本地詞表 + 結構特徵 + 閾值 3 + 續接回退）、`groupOrder`（常規→主力接力、主力不降級）、`nextRelayStep`（pre-commit 才允許接力、憑據/額度先換 Key）。測試覆蓋了原始碼 `group_policy_tests.rs` 裡的 0.8/0.5 邊界、0.799/0.499、閾值 0、部分評分、跨類別、舊版本、相關機率 <0.5 與不可用、單組、以及純啟發式規則。

建議按這個順序動手：

1. 先跑測試，再讀 [`labs/model-routing/policy.mjs`](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/model-routing)，對照 `group_policy.rs` 和 `complexity.rs` 看差異。
2. 給 `decideGroup` 加上 `Trial / Familiar / Trusted / Hands-off` 檔位，補一組邊界測試。
3. 把 `heuristicDecision` 的規則改成可配置，並寫一個測試證明“改了規則會改變分數，但不會改寫歷史決策”。
4. 把 `nextRelayStep` 擴成多候選迴圈，記錄每次嘗試的 reason，模擬一次“常規組耗盡 → 主力組”的完整接力。

## 兩個問題

1. 同一個模型接兩家供應商，優先順序相同、權重 3:1，這意味著什麼？
2. 為什麼多輪對話適合粘性會話？如果粘住的 Key 掛了，客戶端該收到什麼？

::: details 想再往下挖一層：路由和號池的分界線

路由層負責“選渠道”，號池層負責“在渠道里選 Key 並管理 Key 的狀態”。分開寫，邏輯會清楚很多。親和對映要有失效策略：TTL、失敗主動刪、模型變更清空。健康檢查別隻測 TCP 握手，要發最小真實請求，只是別忘了探活本身也花錢。還有一個好習慣：把路由決策寫進請求日誌，不然以後查“為什麼這單走了這家”會非常痛苦。
:::
