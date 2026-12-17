---
title: 第 5 章 統一アクセスとプロトコル変換
seoTitle: "OpenAI・Anthropic・Gemini の API 変換"
description: "メッセージ、ツール呼び出し、ストリーミングイベントの表現を比べ、共通 API への変換で失われやすい情報を確認します。"
---

# 第 5 章 統一アクセスとプロトコル変換

こんな会話をしたことはないだろうか。

「モデルを A から B に変えよう。半額になるよ。」
「了解、修正します……待って、フィールド名が違う、システム指示の位置も違う、ストリーミングイベントも違う、ツール呼び出しの構造も別物だ。2 日ください。」

これがプロトコル差異の実コストだ。AI ゲートウェイの大きな役割は、この差異を 1 か所に閉じ込め、アプリケーションコードがプロバイダー変更に引きずられないようにすることだ。

<DemoFrame src="/demos/protocol-adapter.html" title="インタラクティブデモ · 第 5 章" height="620px" />

## プロバイダーごとに翻訳者を置く

ゲートウェイは独自の統一リクエスト形式を持ち、プロバイダーごとにアダプターを書く。

```go
type Adapter interface {
  Name() string
  BuildRequest(ctx context.Context, req UnifiedRequest, key Credential) (*http.Request, error)
  ParseResponse(resp *http.Response, emit func(Chunk) error) (*Usage, error)
  NormalizeError(status int, body []byte) *GatewayError
}
```

アプリは統一形式を渡すだけ。実行時にチャネルの Provider を見て対応アダプターを選び、上流の形に翻訳する。新プロバイダーを足すときはアダプターを 1 つ書くだけで、何十個もの `if` を探さなくていい。

## 何を翻訳するのか

| 概念 | OpenAI Chat | OpenAI Responses | Anthropic Messages | Gemini |
|---|---|---|---|---|
| システム指示 | `messages[system]` | `instructions` | `system` | `systemInstruction` |
| 会話 | `messages` | `input` | `messages` | `contents[].parts` |
| 最大出力 | `max_tokens` | `max_output_tokens` | `max_tokens` | `generationConfig.maxOutputTokens` |
| ストリーミング | `stream: true` | `stream: true` | `stream: true` | `:streamGenerateContent` |
| ツール | `tools[].function` | `tools` | `tools`（input_schema） | `tools`（functionDeclarations） |

原則は単純だ。対応できるものは対応させ、できないものは縮退して記録し、本当に無理なら明確にエラーを返す。一番悪いのは、未対応の画像フィールドを黙って消して送り、ユーザーが意味不明な失敗を見るケースだ。

## ストリーミング変換が本番

非ストリーミングの JSON 変換はまだ楽だ。難しいのはストリーミング。上流の SSE を読み、行と空行でフレーム化し、1 イベントが複数パケットに分かれる場合を処理し、`text_delta`、`reasoning_delta`、`tool_call_delta`、`usage`、`finish` を正規化して、クライアントのプロトコルに合わせて再エンコードする。

見落としやすい点が 2 つ。ツール呼び出しの引数は JSON 文字列の断片で、3〜4 イベントにまたがるので連結してから解析する。クライアントが切断したら上流呼び出しをキャンセルして無駄な課金を止める（ただし切断後も課金する上流には注意）。

第 2 章の「同じ一文を複数プロトコルで」デモを思い出してほしい。プロンプトを変えると変換前後を比較でき、アダプター実装時の早見表になる。

## エラーを統一する理由

上流のエラー形式はバラバラだ。`{ error: { type, code, message, upstream_status } }` に統一し、リトライ可否も決める。

| 上流ステータス | 分類 | リトライ |
|---|---|---|
| 401 / 403 | 資格情報・権限 | チャネルやキーを変えてリトライ、キーに印を付ける |
| 429 | レート制限 | キーをクールダウンし別キーへ |
| 400 / 422 | リクエスト不正 | リトライしない。そのまま返す |
| 404 | モデル・パスなし | チャネルにモデルがなければ切替、モデル自体がなければ停止 |
| 408 / 504 / 5xx | 上流障害 | 別チャネルへフォールバック |
| ストリーム中断 | ストリーミングエラー | 出力済みなら慎重に |

## 新モデル追加チェックリスト

- ストリーミング対応か。コンテキスト長、最大出力はどれくらいか。
- ツール呼び出し、画像/音声、推論フィールドに対応するか。
- usage とキャッシュトークンのフィールドはあるか。
- エラーコードとレート制限ヘッダーの形は。
- 変換・破棄・縮退が必要なフィールドは。
- 同時実行とリトライで変な挙動がないか。

## 考えてみよう

1. テキスト、画像、ツール呼び出しを表現できる `UnifiedRequest` を設計してみよう。
2. クライアントが `temperature` を送ったが上流が未対応のとき、エラーにするか無視するか。場面ごとに考えよう。

::: details もう一歩深く：変換は魔法ではない

プロバイダーの能力は対称ではない。Responses の `previous_response_id` や推論項目、Anthropic の `cache_control`、Gemini の `safetySettings` は 1 対 1 に訳せない。曖昧な「ベストエフォート」変換を並べるより、そのまま渡す・変換する・縮退する・エラーにするの 4 区分を能力マトリクスに明記し、各ルールをテストする。ストリーミングは全体をバッファしてから書き換えるのではなく、増分を即座に転送しつつ usage を非同期に集計しないと TTFT が悪化する。
:::

## ハンズオン：4 つのプロトコルに変換する

コードは labs/protocol-adapter。テストを実行し、4 つすべてに maxTokens を追加、上流レスポンスを { text, usage } に正規化する関数を実装します。

~~~bash
node labs/protocol-adapter/test.mjs
~~~

ヒント：先にテストを変え、次に実装を変える。一度失敗するテストを見る方が理解が早い。

コード：[labs/protocol-adapter](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/protocol-adapter)
