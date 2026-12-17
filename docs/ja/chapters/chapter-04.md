---
title: 第 4 章 用語集とエコシステムマップ
seoTitle: "AI ゲートウェイの用語と主要なサービスの違い"
description: "プロバイダー、モデル、チャネルの違いを確認し、公開ソフトウェアとマネージドサービスの運用範囲を比べます。"
---

# 第 4 章 用語集とエコシステムマップ

オープンソースのゲートウェイ README を初めて開くと、channel、key、ability、token、quota、fallback、affinity などの英単語が押し寄せてくる。単語は分かっても、組み合わさると分からなくなる。

まずよく出会う言葉を翻訳しよう。

| 用語 | 意味 |
|---|---|
| Provider / プロバイダー | モデル API を提供する企業（OpenAI、Anthropic、Gemini、DeepSeek など） |
| Channel / チャネル | ゲートウェイ内の上流設定。URL、認証、モデル、グループ、重み |
| Upstream Key / キー | プロバイダーが発行する資格情報。API キーや OAuth アカウント |
| Key Pool / キープール | ローテーション可能なキー・アカウントの集合。状態、制限、停止、復旧を管理 |
| Model Alias / モデル別名 | 外に出す統一モデル名。内部で各社の実モデルにマッピング |
| Ability / アビリティ | `(グループ, モデル)` からチャネルへのマッピング |
| Client Token / トークン | ゲートウェイが呼び出し側に配る仮想キー。`sk-` で始まることが多い |
| Quota / クォータ | トークン、金額、回数で表す利用枠 |
| RPM / TPM | 毎分リクエスト数 / 毎分トークン数 |
| Fallback / フォールバック | 失敗時に予備チャネルや別モデルへ自動切替 |
| Affinity / アフィニティ | 特定ユーザーやセッションを同じチャネル/キーに固定（スティッキーセッション） |
| MCP | モデルが外部ツールやデータを呼ぶためのプロトコル |

<DemoFrame src="/demos/ecosystem-map.html" title="インタラクティブデモ · 第 4 章" height="620px" />

## プロジェクトはいくつかの陣営に分かれる

名前を並べて比べると余計に混乱する。実際には種類が違う。

**第 1 陣営：多プロバイダープロキシ。** 1 つの API で多数のモデルを扱う。Python の LiteLLM（仮想キー、予算、コスト追跡）、Go の Bifrost（低レイテンシと MCP）、TypeScript の Portkey Gateway。自分で制御を取り戻したい技術チーム向け。

**第 2 陣営：従来の API ゲートウェイから進化したもの。** Apache APISIX、Kong、Higress、Envoy 系の Agent Router。元々あるトラフィック管理の上に AI 機能をプラグインとして載せる。既にこれらを使っているチームは導入しやすい。

**第 3 陣営：企業向けトラフィックゲートウェイ。** AISIX（API7 の Rust 製、セマンティックルーティング/キャッシュ、ガードレール、MCP）、Rainway AI Gateway（BFE ベース、制御プレーン/データプレーン分離、EPP でマルチクラスタ、Log Reader から Kafka へ）。転送だけでなく大規模運用とガバナンスを考える。

**第 4 陣営：中国系のリレー・キープール基盤。**

- **One API**：Go 製の古典的な軽量リレー。MIT。チャネル、トークン、引換コード、グループ倍率、単一バイナリ。現在は v0.6.10 で停止しており、ベースラインとして読む。
- **New API**：One API を発展させた Go + Gin + React 19。RelayKit の 4 プロトコル変換、チャネル優先度/重み、複数キー、アフィニティ、サブスク/段階課金、ClickHouse ログ。AGPLv3 と表示義務あり。
- **Sub2API**：Go + Gin + Ent、Vue 3、PostgreSQL、Redis。Claude/OpenAI/Gemini/Grok のサブスクリプションアカウントを API 化する。アカウントプール、スティッキーセッション、ユーザー/アカウント単位の同時実行制御。README で上流の利用規約違反リスクを明記している。
- **VoAPI**：Go + MySQL/Redis。JS ルールエンジン、多通貨、チャネル/キー単位の RPM/TPM、サーキットブレーカー、ログ分割。
- **Rainway**：Rainway AI Gateway。Go + BFE で制御プレーン/データプレーンを分離し、モデル価格/RMB クォータ、マルチキー加重ルーティング、ルートフォールバック。

この 5 つが本書の軸になる。One API は最小サンプル、New API はリレーと課金、Sub2API はアカウントプール、Rainway はアーキテクチャ分離、VoAPI は運営拡張を学ぶ。

**第 5 陣営：SaaS とルーター。** Cloudflare AI Gateway（エッジキャッシュ、制限、分析）、Vercel AI Gateway（予算、BYOK）、OpenRouter（数百モデル）、Requesty（レイテンシルーティング、EU 居住）、TrueFoundry（企業ガバナンス）。便利だがトラフィックは相手のネットワークを通る。

## 2026 年のメモ

Portkey は Palo Alto Networks に買収され、Helicone は Mintlify 買収後にメンテナンスモード、TensorZero は停止、archgw は DigitalOcean 買収後 Plano に改名、OpenRouter も Stripe 買収と報じられた。スター数だけで選ばず、ライセンス、メンテナンス状況、資金源を確認し、機能は最新の公式リポジトリで裏取りしよう。

## リポジトリの読み方

古いファイルから順に読まない。まず Docker Compose で動かしてリクエストを 1 本送る。HTTP ルートからミドルウェア、コントローラー、service、上流アダプターへ呼び出し鎖をたどる。次にテーブルを見て、チャネル、キー、トークン、ログがどこにあるか確認する。最後に 429 や残高不足をわざと起こして状態変化を観察する。この 4 ステップで全体の半分は見えてくる。

## 考えてみよう

1. チャネル、キー、モデルアビリティの違いを新人に説明できるか。
2. New API、Sub2API、Rainway の最大の違いは何か。
3. 1 つだけソースを読むならどれを選び、何を学びたいか。
