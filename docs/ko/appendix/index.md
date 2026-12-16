---
title: 부록
description: 용어집, 프로토콜/에러 치트시트, 설정 템플릿, 프로젝트 목록, 학습 가이드.
---

# 부록

## 부록 A 용어집

| 용어 | 설명 |
|---|---|
| 채널 / Channel | 업스트림 설정. URL, 인증, 모델, 그룹, 우선순위 |
| 업스트림 키 | 공급사가 발급한 자격 증명 |
| 키 풀 | 상태가 있는 다중 키/계정 묶음 |
| 어빌리티 / Ability | `(그룹, 모델)`에서 채널로 가는 매핑 |
| 클라이언트 토큰 | 게이트웨이가 호출자에게 발급하는 가상 키 |
| 할당량 / Quota | 사용 한도(토큰, 금액, 횟수) |
| 배율 / Ratio | 과금 승수 |
| 사전 차감 / Pre-consume | 실행 전에 한도를 묶거나 차감 |
| 정산 / Settle | 실제 사용량으로 차액 정산 |
| 폴백 | 실패 시 예비로 전환 |
| 어피니티 | 같은 채널/키에 고정하는 스티키 경로 |
| RPM / TPM | 분당 요청 수 / 토큰 수 |
| TTFT | 첫 토큰까지 걸린 시간 |
| MCP | 모델이 도구와 데이터를 호출하는 프로토콜 |

## 부록 B 프로토콜 치트시트

| 개념 | OpenAI Chat | OpenAI Responses | Anthropic Messages | Gemini |
|---|---|---|---|---|
| 경로 | `/v1/chat/completions` | `/v1/responses` | `/v1/messages` | `/v1beta/models/{model}:generateContent` |
| 시스템 지시 | `messages[system]` | `instructions` | `system` | `systemInstruction` |
| 대화 | `messages` | `input` | `messages` | `contents[].parts` |
| 최대 출력 | `max_tokens` | `max_output_tokens` | `max_tokens` | `generationConfig.maxOutputTokens` |
| 스트리밍 | `stream: true` | `stream: true` | `stream: true` | `:streamGenerateContent` / `alt=sse` |
| 도구 | `tools[].function` | `tools` | `tools` + `input_schema` | `tools.functionDeclarations` |

## 부록 C 에러 코드 치트시트

| 상태 | 의미 | 게이트웨이 처리 |
|---|---|---|
| 400 / 422 | 잘못된 요청 | 그대로 반환, 재시도 안 함 |
| 401 | 토큰/자격 증명 무효 | 클라이언트는 401, 업스트림은 502 후 키 비활성화 |
| 402 | 잔액 부족 | 충전 안내 또는 거절 |
| 403 | 권한 부족 | 모델 허용 목록, 그룹, 업스트림 권한 확인 |
| 404 | 모델/경로 없음 | 모델 매핑이나 채널 설정 확인 |
| 408 / 504 | 타임아웃 | 다른 채널로 재시도(출력 후엔 신중히) |
| 429 | 속도 제한 | 429 + `Retry-After`, 업스트림이면 키 쿨다운 |
| 5xx | 업스트림 에러 | 채널 강등 후 재시도 |

## 부록 D 설정 템플릿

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

Docker Compose와 Nginx 예시는 제18장을 참고.

## 부록 E 프로젝트 목록

LiteLLM, Bifrost, Portkey Gateway, Agent Router(구 Envoy AI Gateway), Apache APISIX AI Gateway, Kong AI Gateway, Higress, AISIX, One API, New API, Sub2API, Rainway AI Gateway, VoAPI, Cloudflare AI Gateway, Vercel AI Gateway. 자세한 속성은 중국어/영어판 부록 E 참고. 도입 전 공식 저장소에서 라이선스와 최신 기능 확인.

## 부록 F 추천 자료

각 프로젝트 공식 문서와 Releases, OpenTelemetry GenAI 규약, MCP 명세, New API/Sub2API/Rainway의 DeepWiki와 소스 문서, 업계 보고서와 인수 뉴스.

## 부록 G 연습 힌트

제1장은 통합 입구·토큰 과금·중앙 거버넌스. 제2장은 토큰은 글자 수가 아니며 스트림 중간 에러에 주의. 제5장은 변환 불가를 명시하고 도구 인자를 이벤트 넘어 연결. 제6장은 클라이언트 토큰과 업스트림 키 분리, 캐시/제한/로그/어피니티에 테넌트 포함. 제9장은 쿨다운/비활성 키를 건너뛰고 실패 시 어피니티 삭제. 제11장은 최대 출력으로 사전 차감, 실사용량 정산, 멱등성. 제13장은 SSRF와 로그 내 비밀 정보. 제25장은 업스트림 401을 502로 바꾸고 키 비활성화. 제26장은 합법적 자사 키 회전과 공유/도용의 차이.

## 부록 H 실험 환경

Node.js 20+, Docker + Docker Compose, curl. 사이트는 저장소 루트에서 `npm install`, `npm run dev`. 최소 게이트웨이는 제16장 `server.mjs`. 실제 프로젝트는 공식 Compose로 띄워 curl/SDK로 확인.

## 부록 I 교수 가이드

| 회차 | 내용 | 과제 |
|---|---|---|
| 1-2 | 제1-2장 + 데모 | 게이트웨이 가치 설명, SSE와 프로토콜 관찰 |
| 3-4 | 제3-4장 | 아키텍처 그림과 생태계 지도 |
| 5-8 | 제5-6장 | 어댑터와 토큰 테이블 설계 |
| 9-12 | 제7-9장 | Redis 제한과 키 풀 스케줄러 |
| 13-15 | 제10-12장 | 캐시, 과금, 로그 대시보드 |
| 16-18 | 제13-15장 | 보안, 부하, 장애 훈련 |
| 19-20 | 제16-17장 | 최소 게이트웨이 구축과 프로덕션화 |
| 21-24 | 제18-21장 | 배포, 테스트, 선택 리포트 |
| 25-26 | 제22-27장 + 부록 | 사례 회고와 컴플라이언스 설계 |
