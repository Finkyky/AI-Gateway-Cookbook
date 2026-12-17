---
title: 제4장 용어집과 생태계 지도
seoTitle: "AI 게이트웨이 용어와 오픈소스 생태계"
description: "공급자, 모델, 채널의 차이와 프록시, 게이트웨이 플랫폼, 관리형 서비스의 운영 범위를 비교합니다."
---

# 제4장 용어집과 생태계 지도

오픈소스 게이트웨이 README를 처음 열면 channel, key, ability, token, quota, fallback, affinity 같은 단어가 쏟아진다. 단어는 알아도 붙여 놓으면 무슨 말인지 모르겠다.

자주 만나는 말부터 번역해 보자.

| 용어 | 쉬운 설명 |
|---|---|
| Provider / 공급사 | 모델 API를 제공하는 회사(OpenAI, Anthropic, Gemini, DeepSeek 등) |
| Channel / 채널 | 게이트웨이 안의 업스트림 설정. URL, 인증, 모델, 그룹, 가중치 |
| Upstream Key / 키 | 공급사가 발급한 자격 증명. API 키 또는 OAuth 계정 |
| Key Pool / 키 풀 | 돌려 쓸 수 있는 키·계정 묶음. 상태, 제한, 비활성화, 복구 관리 |
| Model Alias / 모델 별칭 | 밖에 노출하는 통합 모델명. 내부에서 각 사의 실제 모델로 매핑 |
| Ability | `(그룹, 모델)`에서 채널로 가는 매핑 |
| Client Token / 토큰 | 게이트웨이가 호출자에게 발급하는 가상 키. 보통 `sk-`로 시작 |
| Quota / 할당량 | 토큰, 금액, 횟수로 표현하는 사용 한도 |
| RPM / TPM | 분당 요청 수 / 분당 토큰 수 |
| Fallback / 폴백 | 실패 시 예비 채널이나 다른 모델로 자동 전환 |
| Affinity / 어피니티 | 특정 사용자·세션을 같은 채널/키에 고정(스티키 세션) |
| MCP | 모델이 외부 도구와 데이터를 호출하기 위한 프로토콜 |

<DemoFrame src="/demos/ecosystem-map.html" title="인터랙티브 데모 · 제4장" height="620px" />

## 프로젝트는 몇 갈래로 나뉜다

이름만 나열해 비교하면 더 헷갈린다. 실제로는 종류가 다르다.

**1진영: 다중 공급사 프록시.** 하나의 API로 많은 모델을 다룬다. Python의 LiteLLM(가상 키, 예산, 비용 추적), Go의 Bifrost(낮은 지연과 MCP), TypeScript의 Portkey Gateway. 직접 통제권을 되찾고 싶은 기술팀용.

**2진영: 기존 API 게이트웨이에서 진화.** Apache APISIX, Kong, Higress, Envoy 계열의 Agent Router. 이미 있는 트래픽 관리 위에 AI 기능을 플러그인으로 얹는다. 이미 쓰는 팀이 도입하기 쉽다.

**3진영: 기업용 트래픽 게이트웨이.** AISIX(API7의 Rust, 시맨틱 라우팅/캐시, 가드레일, MCP), Rainway AI Gateway(BFE 기반, 제어/데이터 평면 분리, EPP로 멀티클러스터, Log Reader에서 Kafka로). 단순 전달을 넘어 대규모 운영과 거버넌스를 고민한다.

**4진영: 중국계 릴레이·키 풀 플랫폼.**

- **One API**: Go로 쓴 고전적 최소 릴레이. MIT. 채널, 토큰, 교환 코드, 그룹 배율, 단일 바이너리. 현재 v0.6.10에서 멈춰 있어 기준선으로 읽기 좋다.
- **New API**: One API를 발전시킨 Go + Gin + React 19. RelayKit 4프로토콜 변환, 채널 우선순위/가중치, 다중 키 풀, 채널 어피니티, 구독/단계별 과금, ClickHouse 로그. AGPLv3 및 표시 의무.
- **Sub2API**: Go + Gin + Ent, Vue 3, PostgreSQL, Redis. Claude/OpenAI/Gemini/Grok 구독 계정을 API로 바꾼다. 계정 풀, 스티키 세션, 사용자/계정별 동시성 제어. README에 업스트림 이용약관 위험을 명시한다.
- **VoAPI**: Go + MySQL/Redis. JS 규칙 엔진, 다중 통화, 채널/키별 RPM/TPM, 서킷 브레이커, 로그 샤딩.
- **Rainway**: Rainway AI Gateway. Go + BFE로 제어/데이터 평면을 분리하고 모델 가격/RMB 할당량, 멀티키 가중 라우팅, 라우트 폴백을 제공한다.

이 다섯이 책의 축이다. One API는 최소 샘플, New API는 릴레이와 과금, Sub2API는 계정 풀, Rainway는 아키텍처 분리, VoAPI는 운영 확장을 배우기에 좋다.

**5진영: SaaS와 라우터.** Cloudflare AI Gateway(엣지 캐시, 제한, 분석), Vercel AI Gateway(예산, BYOK), OpenRouter(수백 모델), Requesty(지연 라우팅, EU 거주), TrueFoundry(기업 거버넌스). 편하지만 트래픽이 상대 네트워크를 거친다.

## 2026년 메모

Portkey는 Palo Alto Networks에 인수됐고 Helicone은 Mintlify 인수 후 유지보수 모드, TensorZero는 종료, archgw는 DigitalOcean 인수 후 Plano로 개명, OpenRouter도 Stripe 인수설이 나왔다. 스타 수만 보고 고르지 말고 라이선스, 유지보수, 자금줄을 확인하자. 기능은 최신 공식 저장소에서 다시 확인해야 한다.

## 저장소 읽는 법

오래된 파일부터 차례로 읽지 않는다. 먼저 Docker Compose로 띄워 요청 하나를 보낸다. HTTP 라우트에서 미들웨어, 컨트롤러, 서비스, 업스트림 어댑터까지 호출 사슬을 따라간다. 다음으로 테이블을 열어 채널, 키, 토큰, 로그가 어디 있는지 본다. 마지막으로 429나 잔액 부족을 일부러 만들어 상태 변화를 관찰한다. 이 네 단계면 절반은 익숙해진다.

## 생각해 볼 것

1. 채널, 키, 모델 어빌리티의 차이를 신입에게 설명할 수 있는가?
2. New API, Sub2API, Rainway의 가장 큰 차이는 무엇인가?
3. 소스를 하나만 읽는다면 무엇을 고르고 무엇을 배우고 싶은가?
