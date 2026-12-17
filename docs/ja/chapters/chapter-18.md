---
title: 第 18 章 デプロイ・運用・アップグレード
seoTitle: "AI ゲートウェイの配備、更新とロールバック"
description: "リバースプロキシで応答が滞っていないかを確認し、設定変更や更新を元に戻す手順を考えます。"
---

# 第 18 章 デプロイ・運用・アップグレード

ローカルでは問題なかったのに、ステージングに出すと文字が 1 つずつ出てこない。10 秒回ってから全文がドサッと出る。コードを見ても問題ない。Nginx がレスポンスをバッファしていた。

AI ゲートウェイのデプロイは、業務コードよりプロキシ、タイムアウト、アップグレードのような「運用の小物」で転ぶことが多い。

<DemoFrame src="/demos/streaming-lab.html" title="インタラクティブデモ · 第 18 章" height="620px" />

## 最小の Docker Compose

gateway、postgres、redis の 3 サービス。gateway は固定タグのイメージ、`DATABASE_URL`、`REDIS_URL`、`SESSION_SECRET` を環境変数で渡し、`depends_on` と `restart: unless-stopped`。postgres は `./data/pg` をマウント、redis は `./data/redis` をマウント。本番では `latest` を避け、ボリュームを永続化し、秘密は `.env` か secret manager へ。

## リバースプロキシとストリーミング

Nginx の要点：

```nginx
location / {
  proxy_pass http://gateway:3000;
  proxy_http_version 1.1;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_buffering off;        # SSE に必須
  proxy_cache off;
  proxy_read_timeout 3600s;
  proxy_send_timeout 3600s;
  client_max_body_size 50m;
}
```

`underscores_in_headers on;` も入れて `session_id` のようなヘッダーを保持する。TLS はプロキシでもゲートウェイでも終端できる。どちらでも信頼するプロキシ CIDR を設定し、`X-Forwarded-For` を無条件に信用しない。

## Kubernetes のポイント

最低 2 レプリカ、readiness/liveness。`terminationGracePeriodSeconds` を最長ストリーム以上にし、先にトラフィックを外してから接続を閉じる。PodDisruptionBudget でアップグレード時に全レプリカを一斉退去させない。設定は ConfigMap/Secret だが、ホット更新はバージョン付き制御プレーンから配る。自動スケールはアクティブ接続数や CPU/メモリ指標で見る。

## DB とログストア

小規模なら SQLite でよいが、複数ノード・本番は PostgreSQL か MySQL。マイグレーション前にバックアップし、冪等かつバージョン管理されたスクリプトにする。ログが増えたら ClickHouse など分析用ストアへ分離し、主 DB を圧迫しない。

## バックアップ、復旧、秘密情報

毎日フルバックアップと定期復元訓練。復元しないバックアップは存在しないのと同じ。Redis が制限やセッションを持つなら永続化方針と障害時の縮退も決める。キーと設定を DB バックアップと同じ場所に置かない。`.env` は Git に入れず `.env.example` を置く。HTTPS 管理画面ではセキュアクッキーと信頼オリジンを設定する。

## アップグレードの順序

タグを固定し release notes を読む。バックアップ → ステージング → カナリア → 全展開。DB マイグレーションは旧版と互換にしてから旧フィールドを削除する。大きなプロトコルや課金変更では互換スイッチを残す。

## Runbook は事故の前に書く

起動・停止・再起動・ログ確認。チャネル追加とテスト手順。Redis 停止時、DB 接続枯渇時の対応。直近の設定やイメージのロールバック方法。漏洩キーの失効手順。当番が深夜に誰かを起こさず済むように書き残す。

## 考えてみよう

1. なぜ `proxy_buffering off` がストリーミング API に重要か。
2. DB schema を旧バージョンを壊さず移行するには。

::: details もう一歩深く：アップグレード互換の定番

Expand–Migrate–Contract。まず新フィールドを追加して新旧コードが両方読み書きできるようにし、データ移行を実行し、最後に旧フィールドを削除する。設定とプロトコル変更は feature flag でカナリアする。マイグレーションは任意の中間状態から安全に再実行できるようにする。イメージは tag より digest 固定が堅い。
:::
