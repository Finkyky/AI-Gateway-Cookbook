---
title: 제20장 소스 코드 읽기 가이드
seoTitle: "오픈소스 AI 게이트웨이 코드 읽기"
description: "요청 한 건을 따라 라우팅, 프로토콜 변환, 과금 모듈을 찾고 프로젝트별로 구현 방식을 비교합니다."
---

# 제20장 소스 코드 읽기 가이드

New API나 LiteLLM 저장소를 처음 열면 수천 개 파일이 밀려와 닫고 싶어진다.

처음 파일부터 순서대로 읽지 않는다. 먼저 돌려서 요청 하나를 보내고 로그를 본다. HTTP 라우트 입구에서 미들웨어, 컨트롤러, 서비스, 업스트림 어댑터까지 호출 사슬을 따라간다. 다음으로 테이블을 열어 채널, 키, 토큰, 로그가 어디 있는지 본다. 마지막으로 429나 잔액 부족을 일부러 만들어 상태 변화를 본다. 이 네 단계면 절반은 익숙해진다.

<DemoFrame src="/demos/source-map.html" title="인터랙티브 데모 · 제20장" height="620px" />

## One API: 최소 샘플

Go 단일 바이너리, 프런트 내장. `router/`, `controller/`, `middleware/`, `model/`, `relay/`로 작고 단순하다. 채널, 토큰, 그룹 배율, 재시도가 중심. 릴리스는 v0.6.10에서 멈췄으니 발전형은 New API를 본다.

## New API: 릴레이와 과금의 완성형

Go + Gin 백엔드, React 19 프런트. 볼 곳은 `middleware/distributor.go`(분배, 토큰/모델/그룹 추출), `service/channel_select.go`와 `model/channel_cache.go` / `model/channel_constraint.go`(채널 선택, 우선순위, 가중치, 다중 키, 어피니티, 제약), `relay/`와 `relaykit/`(4프로토콜 변환), `service/billing_session.go` / `tiered_settle.go` / `pkg/billingexpr`(사전 차감, 정산, 단계식), `plugins/tasks/`(JS 작업 플러그인), `service/channel_affinity.go`.

데이터 계층은 Ability 표로 `(group, model)`을 채널에 인덱싱하고 메모리 캐시로 가속한다. SQLite/MySQL/PostgreSQL + Redis + 선택적 ClickHouse 로그로 운영 가능.

## Sub2API: 계정 풀과 동시성

Go + Gin + Ent, Vue 3, PostgreSQL 15+, Redis 7+, LGPL-3.0. `backend/internal/{config,model,service,handler,gateway}`를 본다. `gateway/`에서 전달과 계정 선택, `service/`에서 인증, 과금 캐시, 스케줄링, 동시성, OAuth, 사용량 기록. 스케줄링은 스티키 세션과 부하 인지, `ConcurrencyService`는 사용자/계정별 슬롯. Claude, OpenAI, Gemini, Antigravity, Grok을 지원하고 OAuth·API 키 계정이 모두 있다. `RunModeStandard`(과금)와 `RunModeSimple`(내부 간소) 모드도 있다.

계정 풀, 스티키 세션, 동시성 슬롯 학습에 최적. README가 기술 학습용이며 업스트림 ToS 위험을 명시한다는 점도 기억하자.

## Rainway AI Gateway: 제어 평면과 데이터 평면 분리

컴포넌트가 깔끔히 나뉘어 기업 아키텍처 학습에 좋다.

| 컴포넌트 | 역할 |
|---|---|
| AI Gateway API | 제어 평면. 정책/설정 변경, 저장, 배포, Dashboard 포함 |
| BFE | 데이터 평면. 트래픽 전달과 접근 제어 |
| Conf Agent | 설정 조회와 핫 리로드 |
| EPP | 스케줄러(llm-d-router 기반), 멀티클러스터 endpoint 선택 |
| Log Reader | BFE 액세스 로그를 Kafka로 |
| 관측 스택 | Kafka + Doris + Grafana(Compose 선택 profile) |

흐름은 Dashboard 설정 → 제어 API → Conf Agent → BFE 핫 리로드. 다중 API 키 가중 라우팅, 모델 가격/RMB 할당량, 라우트 폴백을 갖춘다.

## 나머지 훑어보기

**LiteLLM**은 Python 프록시. proxy 입구 → router가 모델 그룹의 deployment 선택 → provider adapter. 넓은 공급사 지원과 `config.yaml` 작성법이 참고된다. 고동시성 성능은 직접 측정한다.

**Bifrost**는 Go. 낮은 지연과 MCP가 강점. provider adapter, fallback, MCP gateway, usage stream을 본다.

**APISIX AI**는 Lua 플러그인. `ai-proxy`, `ai-proxy-multi`, 제한/심사 플러그인을 라우트에 붙이는 방식을 본다. **Higress**는 Envoy + Istio, Wasm 플러그인과 K8s 네이티브 모델 라우팅.

**VoAPI**는 Go + MySQL/Redis. JS 규칙 엔진, RPM/TPM, 서킷 브레이커, 프록시 설정, 로그 샤딩, 운영 모듈. ‘게이트웨이 + 운영 콘솔’ 일체형의 예.

## 나란히 비교

| 프로젝트 | 언어 | 아키텍처 | 스케줄링/풀 | 과금 | 프로토콜/플러그인 |
|---|---|---|---|---|---|
| One API | Go | 단일 바이너리 | 채널 그룹, 재시도 | 배율, 교환 코드 | OpenAI 호환 |
| New API | Go+React | Gin + RelayKit | 우선순위, 가중치, 어피니티, 다중 키 | 플랜, 단계, 캐시 | 4 프로토콜 |
| Sub2API | Go+Vue | Gin + Ent | 계정 풀, 스티키, 슬롯 | 토큰 과금, 결제 | Claude/OpenAI/Gemini/Grok |
| Rainway | Go+BFE | 제어/데이터 분리 | EPP 멀티클러스터, 다중 키 가중치 | 가격, RMB 할당량 | 다중 공급사 라우팅 |
| LiteLLM | Python | Proxy + SDK | 라우팅, fallback | 예산, spend | 100+ 공급사 |
| VoAPI | Go | 모놀리스 + 운영 | RPM/TPM, 브레이커 | 다중 통화, 단계 | 규칙 엔진 |

## 생각해 볼 것

1. New API에서 429 이후 어떤 파일과 상태를 거치는가?
2. Sub2API의 스티키 세션과 New API의 채널 어피니티의 공통점과 차이점은?
3. Rainway의 제어/데이터 분리는 무엇을 해결하는가?
