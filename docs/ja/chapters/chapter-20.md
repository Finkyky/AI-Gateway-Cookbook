---
title: 第 20 章 ソースコード読解ガイド
seoTitle: "オープンソースの AI ゲートウェイを読み解く"
description: "一つのリクエストを追いながら、ルーティング、形式変換、課金の実装をプロジェクト間で比べます。"
---

# 第 20 章 ソースコード読解ガイド

New API や LiteLLM のリポジトリを初めて開くと、数千のファイルが押し寄せて閉じたくなる。

最初のファイルから順に読まない。まず動かしてリクエストを 1 本送りログを見る。HTTP ルート入口からミドルウェア、コントローラー、service、上流アダプターへ呼び出し鎖をたどる。次にテーブルを開き、チャネル、キー、トークン、ログの置き場所を見る。最後に 429 や残高不足をわざと起こして状態変化を見る。この 4 步で半分は見えてくる。

<DemoFrame src="/demos/source-map.html" title="インタラクティブデモ · 第 20 章" height="620px" />

## One API：最小の見本

Go 単一バイナリ、フロント同梱。`router/`、`controller/`、`middleware/`、`model/`、`relay/` と小さく素直。チャネル、トークン、グループ倍率、リトライが中心。リリースは v0.6.10 で止まっているので、進化形は New API を見る。

## New API：リレーと課金を完成形まで

Go + Gin バックエンド、React 19 フロントエンド。見どころは `middleware/distributor.go`（分配、トークン/モデル/グループ抽出）、`service/channel_select.go` と `model/channel_cache.go` / `model/channel_constraint.go`（チャネル選択、優先度、重み、複数キー、アフィニティ、制約）、`relay/` と `relaykit/`（4 プロトコル変換）、`service/billing_session.go` / `tiered_settle.go` / `pkg/billingexpr`（事前引当、精算、段階式）、`plugins/tasks/`（JS タスクプラグイン）、`service/channel_affinity.go`。

データ層は Ability 表で `(group, model)` をチャネルへ索引化し、メモリキャッシュで加速する。SQLite/MySQL/PostgreSQL + Redis + 任意の ClickHouse ログで運用できる。

## Sub2API：アカウントプールと同時実行

Go + Gin + Ent、Vue 3、PostgreSQL 15+、Redis 7+、LGPL-3.0。`backend/internal/{config,model,service,handler,gateway}` を見る。`gateway/` で転送とアカウント選択、`service/` で認証、課金キャッシュ、スケジューリング、同時実行、OAuth、使用量記録。スケジューリングはスティッキーセッションと負荷感知、`ConcurrencyService` はユーザー/アカウント単位のスロット。Claude、OpenAI、Gemini、Antigravity、Grok に対応し、OAuth と API キーの両アカウントがある。`RunModeStandard`（課金あり）と `RunModeSimple`（社内向け簡易）もある。

アカウントプール、スティッキーセッション、同時実行スロットの学習に最適。README が技術学習向けで上流 ToS リスクを明記している点も忘れない。

## Rainway AI Gateway：制御プレーンとデータプレーンの分離

コンポーネントがきれいに分かれ、企業アーキテクチャの学習に向く。

| コンポーネント | 役割 |
|---|---|
| AI Gateway API | 制御プレーン。ポリシー/設定の変更、保存、配布、Dashboard 同梱 |
| BFE | データプレーン。転送とアクセス制御 |
| Conf Agent | 設定取得とホットリロード |
| EPP | スケジューラ（llm-d-router ベース）、マルチクラスタ endpoint 選択 |
| Log Reader | BFE アクセスログを Kafka へ |
| 可観測スタック | Kafka + Doris + Grafana（Compose 任意 profile） |

流れは Dashboard 設定 → 制御 API → Conf Agent → BFE ホットリロード。複数 API キー加重ルーティング、モデル価格/RMB クォータ、ルートフォールバックを備える。

## その他をざっと

**LiteLLM** は Python プロキシ。proxy 入口 → router がモデルグループの deployment を選ぶ → provider adapter。幅広いプロバイダー対応と `config.yaml` の書き方が勉強になる。高並列性能は自分で計測する。

**Bifrost** は Go。低遅延と MCP が売り。provider adapter、fallback、MCP gateway、usage streamを見る。

**APISIX AI** は Lua プラグイン。`ai-proxy`、`ai-proxy-multi`、制限/審査プラグインの付け方を見る。**Higress** は Envoy + Istio で Wasm プラグインと K8s ネイティブのモデルルーティング。

**VoAPI** は Go + MySQL/Redis。JS ルールエンジン、RPM/TPM、サーキットブレーカー、プロキシ設定、ログ分割、運営モジュール。「ゲートウェイ＋運営画面」の一体型の例。

## 横並び比較

| プロジェクト | 言語 | アーキテクチャ | スケジューリング/プール | 課金 | プロトコル/プラグイン |
|---|---|---|---|---|---|
| One API | Go | 単一バイナリ | チャネルグループ、リトライ | 倍率、引換コード | OpenAI 互換 |
| New API | Go+React | Gin + RelayKit | 優先度、重み、アフィニティ、複数キー | プラン、段階、キャッシュ | 4 プロトコル |
| Sub2API | Go+Vue | Gin + Ent | アカウントプール、スティッキー、スロット | トークン課金、決済 | Claude/OpenAI/Gemini/Grok |
| Rainway | Go+BFE | 制御/データ分離 | EPP マルチクラスタ、複数キー重み | 価格、RMB クォータ | 多プロバイダールーティング |
| LiteLLM | Python | Proxy + SDK | ルーティング、fallback | 予算、spend | 100+ プロバイダー |
| VoAPI | Go | モノリス＋運営 | RPM/TPM、ブレーカー | 多通貨、段階 | ルールエンジン |

## 考えてみよう

1. New API で 429 のあと、どのファイルと状態を通るか。
2. Sub2API のスティッキーセッションと New API のチャネルアフィニティの共通点と相違点は。
3. Rainway の制御/データ分離は何を解決するか。
