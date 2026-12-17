---
title: 付録
description: 用語集、プロトコル/エラー早見表、設定テンプレート、プロジェクト一覧、学習ガイド。
---

# 付録

## 付録 A 用語集

| 用語 | 説明 |
|---|---|
| チャネル / Channel | 上流設定。URL、認証、モデル、グループ、優先度 |
| 上流キー | プロバイダーが発行する資格情報 |
| キープール | 状態付きの複数キー/アカウント集合 |
| アビリティ / Ability | `(グループ, モデル)` からチャネルへのマッピング |
| クライアントトークン | ゲートウェイが呼び出し側に配る仮想キー |
| クォータ | 利用枠（トークン、金額、回数） |
| 倍率 / Ratio | 課金の乗数 |
| 事前引当 / Pre-consume | 実行前に枠を凍結・差し引く |
| 精算 / Settle | 実使用量で差額を精算 |
| フォールバック | 失敗時に予備へ切替 |
| アフィニティ | 同じチャネル/キーに固定するスティッキー経路 |
| RPM / TPM | 毎分リクエスト数 / トークン数 |
| TTFT | 最初のトークンまでの時間 |
| MCP | モデルがツールやデータを呼ぶためのプロトコル |

## 付録 B プロトコル早見表

| 概念 | OpenAI Chat | OpenAI Responses | Anthropic Messages | Gemini |
|---|---|---|---|---|
| パス | `/v1/chat/completions` | `/v1/responses` | `/v1/messages` | `/v1beta/models/{model}:generateContent` |
| システム指示 | `messages[system]` | `instructions` | `system` | `systemInstruction` |
| 会話 | `messages` | `input` | `messages` | `contents[].parts` |
| 最大出力 | `max_tokens` | `max_output_tokens` | `max_tokens` | `generationConfig.maxOutputTokens` |
| ストリーミング | `stream: true` | `stream: true` | `stream: true` | `:streamGenerateContent` / `alt=sse` |
| ツール | `tools[].function` | `tools` | `tools` + `input_schema` | `tools.functionDeclarations` |

## 付録 C エラーコード早見表

| 状態 | 意味 | ゲートウェイの扱い |
|---|---|---|
| 400 / 422 | 不正なリクエスト | そのまま返す。リトライしない |
| 401 | トークン/資格情報が無効 | クライアントは 401、上流は 502 にしてキー無効化 |
| 402 | 残高不足 | チャージ案内または拒否 |
| 403 | 権限不足 | モデル許可リスト、グループ、上流権限を確認 |
| 404 | モデル/パスなし | モデルマッピングやチャネル設定を確認 |
| 408 / 504 | タイムアウト | 別チャネルで再試行（出力済みは慎重に） |
| 429 | レート制限 | 429 + `Retry-After`、上流ならキーをクールダウン |
| 5xx | 上流エラー | チャネル降格と再試行 |

## 付録 D 設定テンプレート

```yaml
channels:
  - name: openai-primary
    provider: openai
    base_url: https://api.example.com
    group: default
    priority: 10
    weight: 3
    keys: [${OPENAI_KEY_1}, ${OPENAI_KEY_2}]
    models: [gpt-4.1-mini, gpt-4.1]
```

```json
{
  "name": "team-chat",
  "group": "default",
  "quota_limit": 500000,
  "allowed_models": ["gpt-4.1-mini"],
  "rpm_limit": 60,
  "tpm_limit": 100000
}
```

Docker Compose と Nginx の具体例は第 18 章を参照。

## 付録 E プロジェクト一覧

LiteLLM、Bifrost、Portkey Gateway、Agent Router（旧 Envoy AI Gateway）、Apache APISIX AI Gateway、Kong AI Gateway、Higress、AISIX、One API、New API、Sub2API、Rainway AI Gateway、VoAPI、Cloudflare AI Gateway、Vercel AI Gateway。詳細なプロパティは中国語/英語版の付録 E を参照。導入前に公式リポジトリでライセンスと最新機能を確認すること。

## 付録 F おすすめ資料

各プロジェクトの公式ドキュメントと Releases、OpenTelemetry GenAI 規約、MCP 仕様、New API/Sub2API/Rainway の DeepWiki やソース資料、業界レポートと買収ニュース。

## 付録 G 練習のヒント

第 1 章は統一入口・トークン課金・集中ガバナンス。第 2 章はトークンは文字数ではない、ストリーム中のエラーに注意。第 5 章は変換不能を明示し、ツール引数をイベント横断で連結。第 6 章はクライアントトークンと上流キーの分離、キャッシュ/制限/ログ/アフィニティにテナントを。第 9 章はクールダウン/無効キーを飛ばし、失敗時はアフィニティを消す。第 11 章は最大出力で事前引当、実使用量で精算、冪等性。第 13 章は SSRF とログの秘密情報。第 25 章は上流 401 を 502 にしてキー無効化。第 26 章は合法な自社キー輪番と共有/盗用の違い。

- **第 3 章**：設定配信とリクエストを分けて図示。設定は有効なスナップショットを使い、予算確認ができなければ有料処理を停止。
- **第 4 章**：チャネルは接続先、キーは認証情報、機能は対応タスクを表す。
- **第 7 章**：入力だけなら 100,000 ÷ 20,000 = 5。6回目は 60 RPM より先に TPM に達する。
- **第 8 章**：重み 3:1 は独立抽選で 75% と 25%。4回ごとの割当ではない。
- **第 10 章**：温度はサンプリングを変える。意味の比較前にテナント、モデル版、生成設定を照合する。
- **第 12 章**：同じ時間帯の P99、初回トークン時間、待ち時間をチャネル別に比較し、遅い要求を ID で追う。
- **第 14 章**：ツールは別に認可し、申請者、ツール、引数概要、承認者、時刻、結果を残す。
- **第 15 章**：接続、初回トークン、無通信、全体の期限を分け、初動遅延と不規則な配信を再現する。
- **第 16 章**：JSON もバイト転送できる。受信量が 1 MiB を超えたら停止して 413 を返す。
- **第 17 章**：各ノードが読み込んだ版とダイジェストを確認する。通知だけでは反映を証明できない。
- **第 18 章**：バッファリングは初回表示を遅らせる。列を追加し、移行と読み書きの切替後に旧列を削除する。
- **第 19 章**：文字と行の分割、複数行データ、コメントの心拍、終了イベント欠落を試す。中断は成功ではない。
- **第 20 章**：入口、処理、変換、計量を追う。制御面の分離で設定配信を転送経路から外せる。
- **第 21 章**：必須条件で絞り、費用、運用、制御の重みを変えて順位の安定性を確認する。
- **第 22 章**：入力長、応答形式、同時実行数を組み合わせ、処理量、P99、エラー率を記録する。
- **第 23 章**：注文と決済イベントの ID を別々に重複排除。返金は注文に紐付け、重複通知で二重入金しない。
- **第 24 章**：初期値では月 100,000 × (0.003 × 0.85 + 0.0032) = 575 米ドル。時間帯、価格版、使用量区分を合わせる。
- **第 27 章**：予測を仮説にし、版、標本、費用、遅延を記録。翌四半期に再測定する。

## 付録 H 実験環境

リポジトリ直下で Node.js 22 を使い、6つの実験を実行できます。モデルの API キーは不要で、第16章はモックを使います。

```bash
npm run test:labs
```

- [第 5 章 · protocol-adapter](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/protocol-adapter) · `node labs/protocol-adapter/test.mjs`
- [第 7 章 · rate-limit](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/rate-limit) · `node labs/rate-limit/test.mjs`
- [第 8 章 · model-routing](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/model-routing) · `node labs/model-routing/test.mjs`
- [第 9 章 · key-pool](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/key-pool) · `node labs/key-pool/test.mjs`
- [第 11 章 · billing](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/billing) · `node labs/billing/test.mjs`
- [第 16 章 · minimal-gateway](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/minimal-gateway) · `node labs/minimal-gateway/test.mjs`

Node.js 20+、Docker + Docker Compose、curl。サイトはリポジトリルートで `npm install`、`npm run dev`。最小ゲートウェイは第 16 章の `server.mjs`。実プロジェクトは公式 Compose で起動し curl/SDK で確認。

## 付録 I 教学ガイド

| 回 | 内容 | 課題 |
|---|---|---|
| 1-2 | 第 1-2 章 + デモ | ゲートウェイの価値を説明、SSE とプロトコルを観察 |
| 3-4 | 第 3-4 章 | アーキテクチャ図とエコシステム地図 |
| 5-8 | 第 5-6 章 | アダプターとトークン表の設計 |
| 9-12 | 第 7-9 章 | Redis 制限とキープールスケジューラ |
| 13-15 | 第 10-12 章 | キャッシュ、課金、ログダッシュボード |
| 16-18 | 第 13-15 章 | セキュリティ、負荷、障害訓練 |
| 19-20 | 第 16-17 章 | 最小ゲートウェイの構築と本番化 |
| 21-24 | 第 18-21 章 | デプロイ、テスト、選定レポート |
| 25-26 | 第 22-27 章 + 付録 | ケース振り返りとコンプライアンス設計 |
