---
title: 제18장 배포, 운영, 업그레이드
seoTitle: "AI 게이트웨이 배포와 업그레이드, 롤백"
description: "리버스 프록시가 스트리밍 응답을 지연시키는지 확인하고 설정 변경과 버전 업그레이드에 대비해 복구 계획을 세웁니다."
---

# 제18장 배포, 운영, 업그레이드

로컬에서는 잘 돌았다. 스테이징에 올리자 글자가 하나씩 나오지 않고 10초 동안 돌다가 전부 쏟아진다. 코드를 봐도 문제없다. Nginx가 응답을 버퍼링한 것이다.

AI 게이트웨이 배포는 업무 코드보다 프록시, 타임아웃, 업그레이드 같은 ‘운영 잔손질’에서 넘어지는 경우가 많다.

<DemoFrame src="/demos/streaming-lab.html" title="인터랙티브 데모 · 제18장" height="620px" />

## 가장 간단한 Docker Compose

gateway, postgres, redis 세 서비스. gateway는 고정 태그 이미지, `DATABASE_URL`, `REDIS_URL`, `SESSION_SECRET` 환경 변수, `depends_on`과 `restart: unless-stopped`. postgres는 `./data/pg`, redis는 `./data/redis`를 마운트. 운영에서는 `latest`를 피하고 볼륨을 영속화하며 비밀은 `.env`나 secret manager로.

## 리버스 프록시와 스트리밍

Nginx 핵심:

```nginx
location / {
  proxy_pass http://gateway:3000;
  proxy_http_version 1.1;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_buffering off;        # SSE 필수
  proxy_cache off;
  proxy_read_timeout 3600s;
  proxy_send_timeout 3600s;
  client_max_body_size 50m;
}
```

`underscores_in_headers on;`도 넣어 `session_id` 같은 헤더를 보존한다. TLS는 프록시나 게이트웨이에서 종료할 수 있다. 어느 쪽이든 신뢰 프록시 CIDR을 설정하고 `X-Forwarded-For`를 무조건 믿지 않는다.

## Kubernetes 포인트

최소 두 레플리카, readiness/liveness. `terminationGracePeriodSeconds`를 최장 스트림 이상으로 두고 먼저 트래픽을 빼고 연결을 닫는다. PodDisruptionBudget으로 업그레이드 때 모든 레플리카가 한꺼번에 빠지지 않게. 설정은 ConfigMap/Secret이지만 핫 갱신은 버전 있는 제어 평면에서 내려보낸다. 오토스케일은 활성 연결 수나 CPU/메모리 지표로 본다.

## DB와 로그 저장소

소규모는 SQLite로 충분하지만 멀티노드·운영은 PostgreSQL이나 MySQL. 마이그레이션 전 백업, 스크립트는 멱등하고 버전 관리. 로그가 커지면 ClickHouse 같은 분석 저장소로 분리해 주 DB를 압박하지 않는다.

## 백업, 복구, 비밀 정보

매일 전체 백업과 정기 복원 훈련. 복원해 보지 않은 백업은 없는 것과 같다. Redis가 제한이나 세션을 들고 있으면 영속화 정책과 장애 축소안도 정한다. 키와 설정을 DB 백업과 같은 곳에 두지 않는다. `.env`는 Git에 넣지 말고 `.env.example`을 둔다. HTTPS 콘솔에서는 보안 쿠키와 신뢰 출처를 설정한다.

## 업그레이드 순서

태그를 고정하고 release notes를 읽는다. 백업 → 스테이징 → 카나리아 → 전체. DB 마이그레이션은 구버전과 호환되게 먼저 맞춘 뒤 옛 필드를 제거한다. 큰 프로토콜·과금 변경에는 호환 스위치를 남긴다.

## Runbook은 사고 전에 쓴다

시작·중지·재시작·로그 보기. 채널 추가와 테스트 절차. Redis 정지, DB 연결 고갈 시 대응. 최근 설정·이미지 롤백 방법. 유출 키 폐기 절차. 당직자가 새벽에 사람을 깨우지 않도록 적어 둔다.

## 생각해 볼 것

1. `proxy_buffering off`가 스트리밍 API에 왜 중요한가?
2. DB schema를 구버전을 깨지 않고 마이그레이션하려면?

::: details 한 겹 더: 업그레이드 호환의 정석

Expand–Migrate–Contract. 먼저 새 필드를 추가해 신·구 코드가 모두 읽고 쓸 수 있게 하고, 데이터 마이그레이션을 돌린 뒤 마지막에 옛 필드를 제거한다. 설정과 프로토콜 변경은 feature flag로 카나리아한다. 마이그레이션은 어떤 중간 상태에서도 안전하게 재실행할 수 있어야 한다. 이미지는 tag보다 digest 고정이 견고하다.
:::
