---
title: 第 8 章 ルーティングとロードバランシング
description: 同じモデルに 3 社のプロバイダー。トラフィックを誰に先に渡すか。交通整理の手引き。
---

# 第 8 章 ルーティングとロードバランシング

同じモデルに 3 社のプロバイダーがいるとする。A は最安だが時々待たされる、B は安定しているが高い、C は予備。リクエストが来たら、ゲートウェイは数ミリ秒で「どのモデル、どのチャネル、どのキー」を決める。

ルーティングは魔法ではない。各リクエストに「できるだけ安く、速く、失敗しにくい」着地点を探す作業だ。

<DemoFrame src="/demos/routing.html" title="インタラクティブデモ · 第 8 章" height="620px" />

## 名前を揃える

クライアントは `my-chat` と言うが、裏では OpenAI のあるモデルだったり Anthropic の別モデルだったりする。外には安定した別名を出し、中にマッピング表を持つ。利点は明確で、プロバイダー変更やデフォルト切替、カナリア、フォールバックが表の編集だけで済む。

## 優先度で層を分け、層内でくじを引く

New API の Ability モデルは古典的だ。`(グループ, モデル)` から複数チャネルへ対応し、各チャネルに `priority` と `weight` がある。まず最高優先度の層だけから選び、その層が全部失敗・無効になったら次の層へ落ちる。同じ層の中は重み付きランダム。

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

優先度は主系/予備の関係、重みは同層内の配分を表す。この 2 つが分かればルーティング表は怖くない。

## 頻繁に切り替えてはいけないリクエスト

マルチターン会話、ツール呼び出し、プロンプトキャッシュを使うリクエストは、同じチャネル/キーに固定したい。頻繁にキーを変えると上流キャッシュに当たらず、文脈も失われうる。

`session_id` ヘッダーやユーザー ID からアフィニティキーを作り、Redis に「セッション → チャネル」を TTL 付きで保存し、成功時に更新する。New API はチャネルアフィニティ、Sub2API はスティッキーセッションを実装している。Nginx がアンダースコア入りヘッダー（`session_id`）を落とすため `underscores_in_headers on` が必要な点も有名だ。

固定先のキーやチャネルが落ちたら、アフィニティをすぐ削除して選び直す。壊れた道に流し続けてはいけない。

## 自動グループとグループ横断フォールバック

トークンが `auto` グループなら、許可されたグループを順に試す。最初のグループの優先度をすべて使い切ってから次へ移る。プラン降格、チーム共有、予備容量に向く。

## コスト、レイテンシ、能力、セマンティック

- コスト優先：簡単な依頼は安いモデルへ、失敗や複雑さで格上げ。
- レイテンシ優先：直近の p95 と TTFT で速いチャネルの重みを上げる。
- 能力優先：画像はビジョン対応モデルのみ、ツール呼び出しや長文脈も同様。
- セマンティックルーティング：分類や埋め込みで難易度を判断し大小モデルを選ぶ。誤判定が起きやすいのでオフライン評価とカナリアから。

## 失敗時の引き方

エラーを分類する。401/403 はキー無効、429 はクールダウン、5xx/タイムアウトはチャネル降格、400/422 はリトライせず返す。リトライには回数と総タイムアウト予算を設け、1 回の障害をトラフィックの嵐にしない。連続失敗のチャネルは自動除外し、しばらく後に少量のプローブで復帰させる。

## 3 プロジェクトの比較

New API は Ability 表、優先度層、重み付きランダム、複数キー、アフィニティ、リトライ、自動無効化。Sub2API はよりアカウントスケジューラ寄りで、スティッキーセッション、ユーザー/アカウント単位の同時実行、401 の一時除外、403 を権限失敗、429 をクールダウンとして扱う。Rainway AI Gateway は EPP と制御プレーン設定にスケジューリングを寄せ、マルチクラスタ、複数 API キー加重ルーティング、モデル価格/RMB クォータ、ルートフォールバックを備える。

## HiRoute 深掘り：チャネル選択から「段階ごとのモデル選択」へ

ここまでの節は同じモデルの中で「どのチャネル・どのキーへ流すか、失敗時にどう戻るか」を見てきました。HiRoute は問いをもう一段上げます。**1 つの長いタスクの中で、この段階に高い主力モデルを使う価値はあるか？**

HiRoute は [higress-group/HiRoute](https://github.com/higress-group/HiRoute) が Apache-2.0 で公開しているローカルスマートルーティングエンジン（Rust 実装）です。Codex、Claude Code、Qoder、Pi、OpenCode などの Agent とモデルサービスの間に立ち、いつもの作業環境を変えずに「この段階を通常/経済モデルグループに渡すか、主力グループに渡すか」を判断します。以下は公式ガイドとソースコードをもとに、仕組み・境界・実装の細部を整理したものです。

### 1. 問いの変化：従来ルーティング vs 段階別モデル選択

従来のゲートウェイルーティングは「チャネル健康・優先度・重み・価格・遅延」から「どのチャネル/キーか」を決めます。HiRoute は「タスクのタイムライン」から「この段階をどのモデルグループで実行するか」を決めます。

代表的な分担は「大量の資料整理は安いモデル、少数の重要な判断は主力モデル」です。公開されている Astra × Qwen のケースでは、同じ受入基準でタスク全体の API 等価コストが $1.95–$1.99 から $0.15–$0.16 へ下がりました（約 90% 削減。1 ケースの試算であり普遍の保証ではありません）。別の長タスクでは、途中で Qwen が不適切と評価されると Astra へ自動で引き継ぎ、343 項目の受入チェックを通過しました。

設計への示唆は、**ルーティングは「同じモデルを複数プロバイダーへ配る」だけでなく、「1 タスクの異なる段階を異なる能力のモデルへ割り当てる」ことにもなる**という点です。両者は代替ではなく補完です。HiRoute がモデルグループを選び、グループ内部は従来型ゲートウェイがチャネル・キー・制限・課金・フェイルオーバーを担当できます。

### 2. 4 つのルーティングモード

ソースの `MaterializedRouteV1`（[`crates/gateway/src/planning/types.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/types.rs)）は 4 種類に分かれます。

| モード | 選択方法 | 向いているケース |
|---|---|---|
| 固定モデル（Fixed / Custom） | 設定した候補順に試し、能力不足・一時利用不可をスキップ | 順序を固定したい、同じモデルの別サブスク/API を切り替えたい |
| 難易度ルーティング（SmartSaving） | 判断モデルまたはローカルヒューリスティックで難易度を判定し Regular/Primary を選ぶ | 定常作業が多く、一部だけ複雑な判断 |
| カスタム分岐（Branches） | まずタスク種別（執筆/レビューなど）を判定し、その分岐内で Regular/Primary を選ぶ | タスク種別ごとに別のモデル構成が必要 |
| 無料優先（FreeFirst） | 無料候補を固定順に試し、尽きたら停止または主力へフォールバック | 無料枠を優先しつつ最低限の保険を残したい |

これらは「グループ選択」のモードです。グループ内の候補順は、後述する決定論的 Planner と `GroupPolicyV1` が担当します。

### 3. 3 つの質問：難易度をタスクの時間軸で分解する

難易度ルーティング（とカスタム分岐）では判断モデルを使えます。新しいユーザーメッセージごとに、判断モデルは **1 回のリクエストで独立した 3 つの質問**に答えます。

1. **前の段階：うまくいったか？（competence score）** 直前の実際の実行段階を 0 / 0.5 / 1 の基準で採点。モデル性能レポートと信頼度提案にも使われます。
2. **今回：この段階はどれだけ難しいか？（simple probability）** 現在のタスクに必要な推論と不確実性の度合い。モデルが正解する確率ではありません。
3. **次：前の段階の問題は次へ持ち越されるか？（earlier problem relevance）** 前段が基準未満で、かつ問題がこの先も関係するなら「低スコア保護」で主力へ引き継ぎ、関係なくなれば解除します。

最初のターンには前段がないため、難易度だけを使います。判断モデルは**答えるだけ**で、しきい値・グループ選択・実行は HiRoute が持ちます。プロンプトを書き換えずにルーティング方針を調整できます。

判断モデルへ渡すコンテキストは制限付きです。現在のユーザー内容と許可された実行履歴（ユーザー内容、受理済みアシスタントテキスト、順序付きツール名、粗い結果）を含みますが、**system/developer プロンプト、ツール引数、ツール結果本文、実行モデルの資格情報は含みません**。接続テストは合成入力で転送と必須フィールドを確認するだけで、実タスクでの判断精度を保証しません。

### 4. グループ選択の式：境界が大事

実装は [`group_policy.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy.rs)。擬似コードにすると：

```text
分岐が 1 グループだけなら Regular（SingleGroup）
simple probability が欠落・不正なら Primary（DegreeUnavailable）
base = simple probability >= しきい値 ? Regular(SimpleTask) : Primary(ComplexTask)

前段のスコアが「新しい・完全・帰属可能・同カテゴリ/同版/同採点基準」で、
そのスコア < competence floor のとき:
    問題の related probability < 0.5 → 履歴制約だけ解除して base を返す
    related probability が利用不可 → 保守的に保護を残し Primary
    Primary（LowCompetence）を返す
base を返す
```

実際の比較部分は単純です。

```rust
if probability < f64::from(judgment.degree.simple_threshold_millis) / 1000.0 {
    outcome.decision.execution_group = ExecutionGroupV1::Primary;
    outcome.decision.selection_reason = ModelGroupReasonV1::ComplexTask;
} else {
    outcome.decision.execution_group = ExecutionGroupV1::Regular;
    outcome.decision.selection_reason = ModelGroupReasonV1::SimpleTask;
}
```

その後に低スコア保護が入ります。直前の実段階に紐づき、カテゴリ・公開版・採点基準が一致し、partial でない評価だけが対象です。[`group_policy_tests.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy_tests.rs) では次の境界が固定されています。

- 確率 `0.8`・スコア `0.5` → Regular、`0.799` → Primary、`0.8` で `0.499` → Primary（LowCompetence）、確率なし → Primary。
- しきい値 `0` でも低スコア保護は独立して動く。
- partial、別カテゴリ、版や基準が違うスコアは保護を発火させない。
- 新しいユーザーメッセージごとに再判断。「一度主力になるとずっと主力」というカーソルは持たない。単一グループ分岐は常に Regular。
- earlier problem relevance `< 0.5` は履歴制約だけ解除し、難易度による選択は残る。利用不可なら保護を保守的に維持する。

「未採点はゼロではない。古い低スコアは繰り返し効かない。前段が主力でも次の保護は発火するが第三のグループは作らない」——これが状態機械の要点です。

### 5. 純アルゴリズム経路：判断モデルなしでも動く

HiRoute は判断モデルがなくても止まりません。難易度ルーティングでは **ローカルヒューリスティック規則** に切り替えられます。外部呼び出しも追加のネットワーク遅延もなく、competence score も生成しません。

実装は [`crates/gateway/src/planning/complexity.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/complexity.rs) の `ComplexityV1::decide`。人間のテキストを投影し、構造シグナルと語句で採点します。

| シグナル | 加点 | 理由コード |
|---|---:|---|
| ユーザー設定の複雑フレーズに一致 | 即複雑 | `UserComplexPhrase` |
| 深い推論語（アーキテクチャ設計、分散一貫性、デッドロック、性能最適化、セキュリティ監査、根本原因分析など） | +2 | `DeepReasoning` |
| 複数ファイル/モジュール参照、または「リポジトリ全体/プロジェクト全体/モジュール横断」など | +2 | `MultiFileScope` |
| 番号付き/箇条書き要件が 2 個以上 | +1 | `MultiConstraint` |
| 実装系の動詞（実装、修正、デバッグ、リファクタ、テスト、レビューなど） | +1 | `ImplementationAction` |
| diff またはスタックトレース/診断情報 | +1 | `FailureOrDiffStructure` |
| 空白を除く長さ 500–1499 | +1 | `HumanLengthMedium` |
| 長さ 1500 以上 | +2 | `HumanLengthLarge` |

しきい値は固定の `3`（`COMPLEXITY_THRESHOLD`）。合計 `>= 3` で Primary、それ以外は Regular です。結果に `complexity_score`・`threshold`・`reason_codes` が残るため、判断モデルなしでも理由を説明できます。

注意点：

- 「続けて」「continue」などの純粋な継続は `Unresolved` として保守的に処理します。同じタスクのツール継続だとネイティブ証拠で示せる場合は既存判断を継承します。
- ローカルで決定論的、外部コストゼロなので、まず試す用途や判断モデルのタイムアウト/利用不可時のフォールバックに便利です。ただし語句や言語の変化に弱く、**competence score・低スコア保護・信頼レポートは生成しません**。
- ルール版や語句リストは `payload_digest` で公開設定に凍結され、後からルールを変えても過去判断の解釈は変わりません。

### 6. 候補順は乱数ではなく決定論的 Planner

グループを選んだ後、HiRoute は `rand()` で候補を選びません。決定論的 Planner が **Frozen Candidate Ledger** を作ります。Planner のモジュールコメントは明快で、「ポートを持たず、資格情報、実行状態、ネットワーク、時計、クールダウン、観測、リプレイ状態を読めない。後段の実行は凍結された順序だけを消費する」とあります（[`planner.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planner.rs)）。

グループ内ポリシーは 3 種（`GroupPolicyV1`、[`ranking.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/ranking.rs)）：

| ポリシー | 並び替え・除外 |
|---|---|
| `Manual` | 宣言された候補順をそのまま使用 |
| `QualityFirst` | 総合スコア必須。スコア降順、次にコスト、アフィニティ、コスト種別（Free < Subscription < Paid < Unknown）、計算範囲、宣言順、安定 binding |
| `CheapestWithRatingGuard` | スコア付き品質アンカー必須。未評価や「アンカー - 許容差」未満を除外し、合格候補を実効コスト昇順、次にスコア、アフィニティなどで整列 |

並び替え前に能力面の資格フィルタがあります。画像/ビジョン、ツール、tool choice、コンテキスト長、最大出力、ストリーミング、reasoning profile、プロトコル/経路、不透明状態の移植性、有料予算などが `ExclusionReasonCodeV1` として除外されます。ルーティングと能力判定が同じ凍結台帳で行われるわけです。

**ContextHold** はスティッキーセッションに相当します。前回成功した候補が現在の先頭グループに残り、profile digest・reasoning profile・リクエスト資格が合えば、Planner は `ContextModelHold` 理由付きで先頭へ挿入します。確認済みキャッシュやアフィニティには `ConfirmedCacheHold` / `UnconfirmedAffinityTieBreak` が付きます。モデルの文脈とプロンプトキャッシュを再利用するためです。

### 7. 失敗時のリレー：凍結順をたどり、分類で戻る

凍結後、実行層は有限のカーソルを進めるだけです。 [`selection.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/runtime/driver/selection.rs) と [`attempt_outcome/mod.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/attempt_outcome/mod.rs) から 4 点にまとめられます。

1. **グループ内は順番に試す**：候補が失敗したら、同じ候補の次のキーが許されるならまずそれを試し、その後で次の凍結候補へ。
2. **Regular → Primary**：Regular 候補が尽きたら同じ分岐の Primary へリレー可能。直接 Primary を選んだ場合は Primary だけを試し、**Regular へ降格しない**。単一グループは尽きたら失敗。
3. **試行失敗は competence 判断ではない**：候補呼び出しの失敗を 0 点にしたり、次の低スコア保護を発火させたりしません。
4. **body commit 後は切り替えない**：クライアントへ応答を出し始めたら、途中で黙って別モデルへ切り替えません。pre-commit の失敗だけがリレー可能です。

失敗分類も細かいです。資格情報/クォータ失敗は同じ binding で次キーを試せます。binding 過負荷、一時エラー、タイムアウトは次候補へ。プロトコルエラー、恒久的なクライアントエラー、commit 後の失敗は無闇にリレーしません。対象がチャネル/キーから「凍結候補 + 資格情報」に変わっただけで、401/429/5xx/400 の整理と同じ考え方です。

### 8. 切り替えの境界：節約をキャッシュ損失で消さない

HiRoute は明確な境界でだけモデルを切り替えます。

- 同一ターン内の連続ツール呼び出しは通常、既に凍結した判断を継承し、毎回は切り替えない。
- 新ユーザーメッセージで再判断。
- コンテキスト圧縮/再構築時は履歴の連続性に応じて再判断。
- 新しく選んだグループ内に前回モデルが残っているなら、文脈と Prompt Cache を再利用するため優先。

公式のキャッシュ分析では、切り替えによるミスは切り替え直後の 1 回だけで、その後は再びヒットします。40 リクエストのコーディングタスクでは 35 回が既存判断を再利用しました。安いモデルへの切り替えは旧プレフィックスを一度処理し直しても安いことが多く、高いモデルへの切り替えは能力への支払いです。ツール呼び出しの合間に毎回切り替えて「各ステップ最適」を狙わないこと。

### 9. 信頼度・観測・公開実験

**Trust** はルーティングだけを変え、Agent の権限、ツール承認、サンドボックスは変えません。[`contracts/routing/trust-levels.v1.json`](https://github.com/higress-group/HiRoute/blob/main/contracts/routing/trust-levels.v1.json) のプリセットは次の通りです（ドキュメントには `Entrusted = 0` と任意の正確値もあります。低スコア保護はどの档位でも独立して働きます）。

| プリセット | simple probability しきい値 |
|---|---:|
| Trial | 0.9 |
| Familiar（既定） | 0.8 |
| Trusted | 0.65 |
| Hands-off | 0.5 |

competence floor の既定は 0.5。しきい値は 0–1000 の整数ミリ単位で保持され、浮動小数の揺れを避けます。

観測では「なぜこのグループを選んだか」を検証可能な事実に分けます。タスク種別、simple probability、その時のしきい値、選択グループ、理由、実際に実行した候補と位置、後続評価の coverage/completeness。モデル性能レポートは段階スコア、Regular の割合、コスト概算を集計し、証拠が足りれば信頼度の上げ下げを提案します。直近 7 日のアクティブ公開版でリプレイも可能です。**公開済みプラン、接続リビジョン、採点基準は凍結され、下書きや後からのスコアが過去の選択理由を書き換えません。**

公開実験では三問方式が単一質問方式より方針遵守率で優れました。Engineering の Jev 1.14 は 67.31% → 96.15%、OpenAI Decisions は 50.00% → 91.35%、数学依存状態では Jev 54.86% → 100%、OpenAI Decisions 65.97% → 88.89%。ただしこれは**事後レビュー済みサブセット**の「グループ選択一致率」で、タスク完了率や実節約ではありません。Jev と OpenAI の呼び出しは別日、OpenAI は研究用アダプター経由であり、組み込み接続の性能を意味しません。

### 10. ソース読解マップ

| ファイル | 読むべき内容 |
|---|---|
| [`docs/code-map/decision-foundation.md`](https://github.com/higress-group/HiRoute/blob/main/docs/code-map/decision-foundation.md) | 公式コードマップ |
| [`apps/website/content/guides/model-routing.en.md`](https://github.com/higress-group/HiRoute/blob/main/apps/website/content/guides/model-routing.en.md) | 製品挙動、クライアント制限、保護、リレー |
| [`group_policy.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy.rs) / [`group_policy_tests.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy_tests.rs) | 選択、境界、低スコア保護、テスト |
| [`planner.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planner.rs) / [`ranking.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/ranking.rs) | 決定論的計画、グループ内順序、ContextHold |
| [`complexity.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/complexity.rs) | 純ローカルヒューリスティックと閾値 3 |
| [`selection.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/runtime/driver/selection.rs) / [`attempt_outcome/mod.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/attempt_outcome/mod.rs) | 候補カーソル、失敗分類、pre-commit リレー |
| [`trust-levels.v1.json`](https://github.com/higress-group/HiRoute/blob/main/contracts/routing/trust-levels.v1.json) | 信頼度プリセット |
| [`news/2026-10-04-astra-qwen.en.md`](https://github.com/higress-group/HiRoute/blob/main/news/2026-10-04-astra-qwen.en.md) / [`2026-10-14-routing-cache-cost.en.md`](https://github.com/higress-group/HiRoute/blob/main/news/2026-10-14-routing-cache-cost.en.md) | コストケースとキャッシュ分析 |

### 11. 使わないほうがよいとき

- 1 ターンに 1〜2 回しか呼ばない短いタスクでは、切り替えの効き目が小さくキャッシュ損失も薄まらない。固定モデルが簡単。
- 判断モデル自体が不安定なら、誤判定で逆に高くつく。まず自分のタスクでオフライン評価する。
- ヒューリスティックは「文面が複雑そうか」を見るだけで、品質評価ではない。competence 保護や信頼レポートは出ない。
- 1 プロバイダー内のチャネル冗長だけなら、従来の優先度・重み・キープールで十分。
- 厳格な権限/監査要件では、Trust は権限・承認・サンドボックスを変えない。Agent とツール層で管理する。

### 12. ハンズオン：三問グループ選択と純アルゴリズムをローカルで再現

[`labs/model-routing/`](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/model-routing) はモデル API なしで HiRoute の主要ルールを実行できます。

```bash
node labs/model-routing/test.mjs
```

`decideGroup`（しきい値、低スコア保護、関連性、利用不可）、`heuristicDecision`（語句リスト + 構造特徴 + 閾値 3 + 継続フォールバック）、`groupOrder`（Regular→Primary リレー、Primary は降格禁止）、`nextRelayStep`（pre-commit のみリレー、資格情報/クォータは次キー優先）を実装し、`group_policy_tests.rs` の 0.8/0.5、0.799/0.499、閾値 0、partial、別カテゴリ、旧版、関連性 `< 0.5` と利用不可、単一グループ、純ヒューリスティック規則をテストしています。

1. まずテストを実行し、`policy.mjs` を `group_policy.rs` / `complexity.rs` と照合する。
2. `decideGroup` に `Trial / Familiar / Trusted / Hands-off` を追加し境界テストを書く。
3. `heuristicDecision` を設定可能にし、ルール変更でスコアが変わるが履歴は書き換えないことをテストする。
4. `nextRelayStep` を候補ループに拡張し、Regular 枯渇→Primary の完全なリレーと reason ledger を記録する。

## 考えてみよう

1. 同じモデルの 2 プロバイダーが同じ優先度で重み 3:1 のとき、どういう意味か。
2. マルチターン会話になぜスティッキーセッションが適するか。固定キーが落ちたらクライアントは何を受け取るべきか。

::: details もう一歩深く：ルーティングとキープールの境界

ルーティング層は「チャネル選び」、キープール層は「チャネル内でキーを選び、キーの状態を管理する」担当。分けるとロジックがすっきりする。アフィニティは TTL、失敗時の削除、モデル変更時の無効化という失効戦略を持つ。ヘルスチェックは TCP だけでなく最小の実リクエストを送るが、プローブ自体もコストがかかることを忘れない。ルーティング判断はリクエストログに残すと、後の調査が楽になる。
:::
