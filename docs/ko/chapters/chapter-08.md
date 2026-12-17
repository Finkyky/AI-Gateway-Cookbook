---
title: 제8장 라우팅과 로드 밸런싱
description: 같은 모델에 세 공급사. 트래픽을 누구에게 먼저 보낼까. 교통 정리의 기본.
---

# 제8장 라우팅과 로드 밸런싱

같은 모델을 세 공급사가 서비스한다고 하자. A는 가장 싸지만 가끔 대기하고, B는 안정적이지만 비싸고, C는 예비다. 요청이 오면 게이트웨이는 몇 밀리초 안에 “어느 모델, 어느 채널, 어느 키”를 결정한다.

라우팅은 마법이 아니다. 각 요청에 “최대한 싸고, 빠르고, 실패하지 않을” 착지점을 찾는 일이다.

<DemoFrame src="/demos/routing.html" title="인터랙티브 데모 · 제8장" height="620px" />

## 이름부터 맞춘다

클라이언트는 `my-chat`이라고 말하지만 뒤에서는 OpenAI의 어떤 모델이거나 Anthropic의 다른 모델이다. 밖에는 안정적인 별칭을 두고 안에는 매핑표를 둔다. 장점은 분명하다. 공급사 변경, 기본 모델 전환, 카나리아, 폴백이 표 수정만으로 끝난다.

## 우선순위로 층을 나누고, 층 안에서 랜덤 뽑기

New API의 Ability 모델은 고전적이다. `(그룹, 모델)`은 여러 채널에 대응하고 각 채널에 `priority`와 `weight`가 있다. 먼저 가장 높은 우선순위 층에서만 고르고, 그 층이 모두 실패하거나 비활성화되면 다음 층으로 내려간다. 같은 층 안에서는 가중치 랜덤이다.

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

우선순위는 주/예비 관계, 가중치는 같은 층 안의 배분을 뜻한다. 이 둘을 알면 라우팅 표가 어렵지 않다.

## 함부로 상대를 바꾸면 안 되는 요청

멀티턴 대화, 도구 호출, 프롬프트 캐시를 쓰는 요청은 같은 채널/키에 고정하고 싶다. 키를 자주 바꾸면 업스트림 캐시에 안 맞고 문맥도 잃을 수 있다.

`session_id` 헤더나 사용자 ID로 어피니티 키를 만들고 Redis에 “세션 → 채널”을 TTL과 함께 저장한 뒤 성공 시 갱신한다. New API는 채널 어피니티, Sub2API는 스티키 세션을 구현했다. Nginx가 밑줄이 있는 헤더(`session_id`)를 버리므로 `underscores_in_headers on`이 필요하다는 점도 유명하다.

고정된 키나 채널이 죽으면 어피니티를 바로 지우고 다시 골라야 한다. 망가진 길로 계속 보내면 안 된다.

## 자동 그룹과 그룹 간 폴백

토큰이 `auto` 그룹이면 허용된 그룹을 순서대로 시도한다. 첫 그룹의 우선순위를 모두 소진한 뒤 다음으로 넘어간다. 플랜 강등, 팀 공유, 예비 용량에 적합하다.

## 비용, 지연, 능력, 시맨틱

- 비용 우선: 쉬운 요청은 싼 모델로, 실패하거나 복잡하면 상위로.
- 지연 우선: 최근 p95와 TTFT로 빠른 채널의 가중치를 높인다.
- 능력 우선: 이미지는 비전 모델만, 도구 호출과 긴 문맥도 마찬가지.
- 시맨틱 라우팅: 분류나 임베딩으로 난이도를 판단해 소형/대형 모델을 고른다. 오판이 잦으므로 오프라인 평가와 카나리아부터.

## 실패 시 물러나는 법

에러를 분류한다. 401/403은 키 비활성화, 429는 쿨다운, 5xx/타임아웃은 채널 강등, 400/422는 재시도 없이 반환. 재시도에는 횟수와 전체 타임아웃 예산을 두어 한 번의 장애가 트래픽 폭풍이 되지 않게 한다. 연속 실패 채널은 자동 제외하고 잠시 후 소량 프로브로 복귀시킨다.

## 세 프로젝트 비교

New API는 Ability 표, 우선순위 층, 가중 랜덤, 다중 키, 어피니티, 재시도, 자동 비활성화. Sub2API는 계정 스케줄러에 가깝다. 스티키 세션, 사용자/계정별 동시성, 401 임시 제외, 403 권한 실패, 429 쿨다운. Rainway AI Gateway는 EPP와 제어 평면 설정에 스케줄링을 맡기며 멀티클러스터, 다중 API 키 가중 라우팅, 모델 가격/RMB 할당량, 라우트 폴백을 제공한다.

## HiRoute 심화: 채널 선택에서 "단계별 모델 선택"으로

앞 절들은 같은 모델 안에서 어느 채널과 키로 보낼지, 실패 시 어떻게 물러날지를 다뤘습니다. HiRoute는 질문을 한 단계 올립니다. **하나의 긴 작업 안에서 이 단계에 비싼 주력 모델을 쓸 가치가 있는가?**

HiRoute는 [higress-group/HiRoute](https://github.com/higress-group/HiRoute)가 Apache-2.0으로 공개한 로컬 스마트 라우팅 엔진(Rust 구현)입니다. Codex, Claude Code, Qoder, Pi, OpenCode 같은 Agent와 모델 서비스 사이에 위치하며, 기존 작업 방식을 바꾸지 않고 현재 단계를 일반/경제 모델 그룹으로 보낼지 주력 그룹으로 보낼지 결정합니다. 아래는 공식 가이드와 소스 코드를 바탕으로 메커니즘, 경계, 세부 구현을 정리한 것입니다.

### 1. 질문의 전환: 기존 라우팅 vs 단계별 모델 선택

기존 게이트웨이 라우팅은 채널 상태·우선순위·가중치·가격·지연을 입력으로 채널/키를 고릅니다. HiRoute는 작업 시간선을 입력으로 이 단계의 모델 그룹을 고릅니다.

대표적인 분담은 "많은 자료 정리는 저렴한 모델, 소수의 핵심 판단은 주력 모델"입니다. 공개된 Astra × Qwen 사례에서 동일한 수용 기준의 전체 작업 API 환산 비용은 $1.95–$1.99에서 $0.15–$0.16로 줄었습니다(약 90% 절감, 단일 사례 추정이며 보편적 보장은 아님). 다른 장기 작업에서는 중간에 Qwen이 부적합하다고 평가되자 Astra로 자동 인계되어 343개 검수를 통과했습니다.

설계 관점의 시사점은 **라우팅이 "같은 모델을 여러 공급사에 분산"뿐 아니라 "한 작업의 다른 단계를 다른 능력의 모델에 배정"하는 것도 된다는 점**입니다. 둘은 대체가 아니라 보완입니다. HiRoute가 모델 그룹을 고르고, 그룹 안의 채널·키·속도 제한·과금·장애 조치는 기존 게이트웨이가 맡을 수 있습니다.

### 2. 네 가지 라우팅 모드

소스의 `MaterializedRouteV1`([`crates/gateway/src/planning/types.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/types.rs))은 네 모드를 정의합니다.

| 모드 | 선택 방식 | 적합한 경우 |
|---|---|---|
| 고정 모델 (Fixed / Custom) | 설정된 후보 순서대로 시도, 능력 부족·일시 불가 후보는 건너뜀 | 예측 가능한 순서, 같은 모델의 다른 구독/API |
| 난이도 라우팅 (SmartSaving) | 판단 모델 또는 로컬 휴리스틱으로 현재 난이도를 판단해 Regular/Primary 선택 | 대량의 단순 작업 + 소수 복잡한 판단 |
| 사용자 정의 분기 (Branches) | 먼저 작업 범주(예: 작성/검토)를 판단한 뒤 그 분기에서 Regular/Primary 선택 | 작업 유형별로 다른 모델 조합이 필요 |
| 무료 우선 (FreeFirst) | 무료 후보를 고정 순서로 시도, 소진 시 중지 또는 주력 폴백 | 무료 한도를 먼저 쓰되 최소한의 안전망 유지 |

이 모드들은 "그룹 선택"만 담당합니다. 그룹 안의 후보 순서는 아래의 결정론적 Planner와 `GroupPolicyV1`이 처리합니다.

### 3. 세 가지 질문: 난이도를 작업 시간선으로 나누기

난이도 라우팅(및 사용자 정의 분기)은 판단 모델을 사용할 수 있습니다. 새 사용자 메시지마다 판단 모델은 **한 번의 요청에서 독립적인 세 질문**에 답합니다.

1. **이전 단계: 잘했는가?(competence score)** 직전 실제 실행 단계를 0 / 0.5 / 1 기준으로 채점하며 모델 성과 리포트와 신뢰도 제안에도 사용됩니다.
2. **이번 단계: 얼마나 어려운가?(simple probability)** 현재 작업에 필요한 추론과 불확실성의 정도이며 모델이 정답을 맞힐 확률이 아닙니다.
3. **다음: 이전 문제가 다음으로 이어지는가?(earlier problem relevance)** 이전 점수가 기준 미만이고 문제가 앞으로의 작업에 여전히 관련되면 낮은 점수 보호로 주력 모델에 넘기고, 관련이 없어지면 보호를 해제합니다.

첫 턴에는 이전 단계가 없으므로 난이도만 사용합니다. 판단 모델은 **답만 하고**, 임계값·그룹 선택·실행은 HiRoute가 가집니다. 프롬프트를 바꾸지 않고 라우팅 정책을 조정할 수 있습니다.

판단 요청에는 제한된 문맥이 전달됩니다. 현재 사용자 내용과 허용된 실행 기록(사용자 내용, 수용된 어시스턴트 텍스트, 순서가 있는 도구 이름, 거친 결과)을 포함하지만 **system/developer 프롬프트, 도구 인자, 도구 결과 본문, 실행 모델 자격 증명은 제외**합니다. 연결 테스트는 합성 입력으로 전송과 필수 필드를 확인할 뿐, 실제 작업에서의 판단 정확도를 보장하지 않습니다.

### 4. 그룹 선택 공식: 경계가 중요하다

실제 구현은 [`group_policy.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy.rs)에 있습니다. 의사 코드로 요약하면:

```text
분기에 그룹이 하나뿐이면 Regular (SingleGroup)
simple probability가 없거나 잘못되면 Primary (DegreeUnavailable)
base = simple probability >= 임계값 ? Regular(SimpleTask) : Primary(ComplexTask)

이전 점수가 "신선·완전·귀속 가능·같은 범주/버전/평가 기준"이고
점수 < competence floor이면:
    이전 문제 관련 확률 < 0.5 → 역사 제약만 해제하고 base 반환
    관련 확률을 사용할 수 없으면 → 보수적으로 보호 유지, Primary
    Primary (LowCompetence) 반환
base 반환
```

실제 비교 코드는 단순합니다.

```rust
if probability < f64::from(judgment.degree.simple_threshold_millis) / 1000.0 {
    outcome.decision.execution_group = ExecutionGroupV1::Primary;
    outcome.decision.selection_reason = ModelGroupReasonV1::ComplexTask;
} else {
    outcome.decision.execution_group = ExecutionGroupV1::Regular;
    outcome.decision.selection_reason = ModelGroupReasonV1::SimpleTask;
}
```

그 다음에 낮은 점수 보호가 실행됩니다. 직전 실제 단계에 묶이고 범주·공개 버전·평가 기준이 같으며 partial이 아닌 평가만 대상입니다. [`group_policy_tests.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy_tests.rs)가 경계를 고정합니다.

- 확률 `0.8`·점수 `0.5` → Regular, `0.799` → Primary, `0.8`에 `0.499` → Primary(LowCompetence), 확률 없음 → Primary.
- 임계값 `0`이어도 낮은 점수 보호는 독립적으로 동작.
- partial, 다른 범주, 버전/기준이 다른 점수는 보호를 발동하지 않음.
- 새 사용자 메시지마다 다시 판단하며 "한 번 주력이면 계속 주력" 같은 커서를 두지 않음. 단일 그룹 분기는 항상 Regular.
- earlier problem relevance `< 0.5`는 역사 제약만 해제하고 난이도 선택은 유지. 사용할 수 없으면 보호를 보수적으로 유지.

"채점되지 않음은 0이 아니다. 오래된 낮은 점수는 반복 적용되지 않는다. 이전 단계가 Primary여도 보호는 발동하지만 세 번째 그룹은 만들지 않는다."가 핵심 상태 기계입니다.

### 5. 순수 알고리즘 경로: 판단 모델 없이도 라우팅

HiRoute는 판단 모델이 없어도 동작합니다. 난이도 라우팅에서 **로컬 휴리스틱 규칙**으로 전환할 수 있으며, 외부 호출도 추가 네트워크 지연도 없고 competence score도 만들지 않습니다.

구현은 [`crates/gateway/src/planning/complexity.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/complexity.rs)의 `ComplexityV1::decide`. 사람 텍스트를 투영해 구조 신호와 어휘로 점수를 매깁니다.

| 신호 | 점수 | 이유 코드 |
|---|---:|---|
| 사용자 정의 복잡 문구 일치 | 즉시 복잡 | `UserComplexPhrase` |
| 깊은 추론 어휘(아키텍처 설계, 동시성/데드락, 성능 최적화, 보안 감사, 근본 원인 분석, 다목적 트레이드오프 등) | +2 | `DeepReasoning` |
| 여러 파일/모듈 참조 또는 "전체 저장소/프로젝트 전체/모듈 횡단" 등 | +2 | `MultiFileScope` |
| 번호/목록 요구사항 2개 이상 | +1 | `MultiConstraint` |
| 구현 동사(구현, 작성, 수정, 디버그, 리팩터, 테스트, 리뷰, 패치…) | +1 | `ImplementationAction` |
| diff 또는 스택 트레이스/진단 정보 | +1 | `FailureOrDiffStructure` |
| 공백 제외 길이 500–1499 | +1 | `HumanLengthMedium` |
| 길이 1500 이상 | +2 | `HumanLengthLarge` |

임계값은 고정 `3`(`COMPLEXITY_THRESHOLD`): 합계 `>= 3`이면 Primary, 아니면 Regular. 결과에 `complexity_score`, `threshold`, `reason_codes`가 남아 판단 모델 없이도 이유를 설명할 수 있습니다.

세부 사항:

- "계속", "continue" 같은 순수 연속은 `Unresolved`로 보수적으로 처리합니다. 같은 작업의 도구 연속임을 네이티브 근거로 보여줄 수 있으면 기존 판단을 상속합니다.
- 로컬·결정론적·외부 비용 0이므로 초기 실험이나 판단 모델 타임아웃/불가 시 폴백에 좋습니다. 다만 어휘·언어 변화에 약하고 **competence score·낮은 점수 보호·신뢰 리포트를 만들지 않습니다**.
- 규칙 버전과 어휘 목록은 `payload_digest`로 공개 설정에 동결되어 나중에 규칙이 바뀌어도 과거 판단의 해석을 바꾸지 않습니다.

### 6. 후보 순서는 무작위가 아닌 결정론적 Planner

그룹을 고른 뒤 HiRoute는 `rand()`로 고르지 않습니다. 결정론적 Planner가 **Frozen Candidate Ledger**를 만듭니다. 모듈 주석에 따르면 Planner는 포트가 없어 자격 증명, 실행 상태, 네트워크, 벽시계, 쿨다운, 관측, 리플레이 상태를 읽을 수 없으며 후단 실행은 동결된 순서만 소비합니다([`planner.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planner.rs)).

그룹 정책은 세 가지(`GroupPolicyV1`, [`ranking.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/ranking.rs)):

| 정책 | 정렬·제외 |
|---|---|
| `Manual` | 선언된 후보 순서를 그대로 사용 |
| `QualityFirst` | 종합 점수 필수. 점수 내림차순, 그다음 비용·친화도·비용 유형(Free < Subscription < Paid < Unknown)·계산 범위·선언 순서·안정 binding |
| `CheapestWithRatingGuard` | 점수 있는 품질 앵커 필수. 미평가 및 "앵커 - 허용 차이" 미만 제외 후 통과 후보를 실효 비용 오름차순, 그다음 점수·친화도 등으로 정렬 |

정렬 전에 능력 자격 필터도 있습니다. 이미지/비전, 도구, tool choice, 컨텍스트 창, 최대 출력, 스트리밍, reasoning profile, 프로토콜/경로, 불투명 상태 이식성, 유료 예산 등이 `ExclusionReasonCodeV1`로 제외됩니다. 라우팅과 능력 판정이 같은 동결 원장에서 일어납니다.

**ContextHold**는 고정 세션의 라우팅 버전입니다. 이전 성공 후보가 현재 첫 그룹에 남아 있고 profile digest·reasoning profile·요청 자격이 맞으면 Planner가 `ContextModelHold` 이유로 맨 앞에 삽입합니다. 확인된 캐시/친화도에는 `ConfirmedCacheHold` / `UnconfirmedAffinityTieBreak`가 붙습니다. 모델 문맥과 프롬프트 캐시를 재사용하기 위해서입니다.

### 7. 실패 릴레이: 동결 순서를 따라가고 분류로 물러난다

동결 후 실행 계층은 제한된 커서를 이동합니다. [`selection.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/runtime/driver/selection.rs), [`attempt_outcome/mod.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/attempt_outcome/mod.rs)에서 네 가지로 정리됩니다.

1. **그룹 안에서 순서대로 시도** — 후보가 실패하면 같은 후보의 다음 키가 허용되면 먼저 시도하고, 아니면 다음 동결 후보로 이동.
2. **Regular → Primary** — Regular 후보가 소진되면 같은 분기의 Primary로 릴레이 가능. 직접 Primary를 선택한 경우 Primary만 시도하고 **Regular로 다운그레이드하지 않음**. 단일 그룹은 소진 시 실패.
3. **시도 실패는 competence 판단이 아니다** — 후보 호출 실패가 0점이나 다음 낮은 점수 보호를 만들지 않음.
4. **body commit 이후에는 바꾸지 않는다** — 클라이언트로 응답 전달이 시작되면 도중에 조용히 다른 모델로 바꾸지 않음. pre-commit 실패만 릴레이 가능.

실패 분류도 세밀합니다. 자격 증명/쿼터 실패는 같은 binding에서 다음 키를 시도할 수 있고, binding 과부하·일시 오류·타임아웃은 다음 후보로, 프로토콜 오류·영구 클라이언트 오류·commit 이후 실패는 함부로 릴레이하지 않습니다. 대상이 채널/키에서 "동결 후보 + 자격 증명"으로 바뀐 것뿐 401/429/5xx/400의 분류와 같은 직관입니다.

### 8. 전환 경계: 캐시 손실이 절감을 먹지 않게

HiRoute는 명확한 경계에서만 모델을 바꿉니다.

- 같은 턴의 연속 도구 호출은 보통 기존 동결 판단을 상속하고 매번 바꾸지 않음.
- 새 사용자 메시지에서 다시 판단.
- 컨텍스트 압축/재구성 시 기록 연속성에 따라 다시 판단.
- 새로 고른 그룹에 이전 모델이 남아 있으면 문맥과 Prompt Cache를 재사용하기 위해 우선.

공식 캐시 분석에 따르면 전환 직후 한 번만 캐시 미스가 나고 이후 호출은 다시 히트합니다. 40회 요청 코딩 작업에서 35회가 기존 판단을 재사용했습니다. 저렴한 모델로의 전환은 오래된 접두사를 다시 처리해도 대개 더 저렴하고, 비싼 모델로의 전환은 능력에 대한 지불입니다. 도구 호출 사이에서 매번 바꿔 "매 단계 최적"을 노리지 마세요.

### 9. 신뢰도·관측·공개 실험

**Trust**는 라우팅만 바꾸고 Agent 권한, 도구 승인, 샌드박스는 바꾸지 않습니다. [`contracts/routing/trust-levels.v1.json`](https://github.com/higress-group/HiRoute/blob/main/contracts/routing/trust-levels.v1.json)의 프리셋은 다음과 같습니다(문서에는 `Entrusted = 0`과 임의의 정확값도 있으며, 낮은 점수 보호는 어느 단계에서도 독립적으로 적용됩니다).

| 프리셋 | simple probability 임계값 |
|---|---:|
| Trial | 0.9 |
| Familiar(기본) | 0.8 |
| Trusted | 0.65 |
| Hands-off | 0.5 |

기본 competence floor는 0.5이고, 임계값은 0–1000 정수 밀리 단위로 저장해 부동 소수점 흔들림을 피합니다.

관측은 "왜 이 그룹을 골랐는가"를 검증 가능한 사실로 나눕니다. 작업 범주, simple probability, 당시 임계값, 선택 그룹, 이유, 실제 실행 후보와 위치, 이후 평가의 coverage/completeness. 모델 성과 리포트는 단계 점수, Regular 비중, 비용 추정을 집계하고 증거가 충분하면 신뢰도 상향/하향을 제안하며 최근 7일 활성 공개 버전으로 리플레이할 수 있습니다. **공개된 계획·연결 리비전·평가 기준은 동결되며, 초안이나 나중 점수가 과거 선택 이유를 다시 쓰지 않습니다.**

공개 실험에서 세 질문 방식은 단일 질문 방식보다 정책 준수율이 높았습니다. Engineering Jev 1.14 67.31%→96.15%, OpenAI Decisions 50.00%→91.35%; mathematics Jev 54.86%→100%, OpenAI Decisions 65.97%→88.89%. 다만 이는 **사후 검토 하위 집합**의 "그룹 선택 일치율"이며 작업 완료율이나 실제 절감이 아닙니다. Jev와 OpenAI 호출 일자가 다르고, OpenAI 결과는 연구 어댑터를 통한 것으로 내장 연결 성능을 뜻하지 않습니다.

### 10. 소스 읽기 지도

| 파일 | 볼 내용 |
|---|---|
| [`docs/code-map/decision-foundation.md`](https://github.com/higress-group/HiRoute/blob/main/docs/code-map/decision-foundation.md) | 공식 코드 지도 |
| [`apps/website/content/guides/model-routing.en.md`](https://github.com/higress-group/HiRoute/blob/main/apps/website/content/guides/model-routing.en.md) | 제품 동작·클라이언트 제한·보호·릴레이 |
| [`group_policy.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy.rs) / [`group_policy_tests.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy_tests.rs) | 선택·경계·낮은 점수 보호·테스트 |
| [`planner.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planner.rs) / [`ranking.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/ranking.rs) | 결정론적 계획·그룹 내 정렬·ContextHold |
| [`complexity.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/complexity.rs) | 순수 로컬 휴리스틱과 임계값 3 |
| [`selection.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/runtime/driver/selection.rs) / [`attempt_outcome/mod.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/attempt_outcome/mod.rs) | 후보 커서·실패 분류·pre-commit 릴레이 |
| [`trust-levels.v1.json`](https://github.com/higress-group/HiRoute/blob/main/contracts/routing/trust-levels.v1.json) | 신뢰도 프리셋 |
| [`news/2026-10-04-astra-qwen.en.md`](https://github.com/higress-group/HiRoute/blob/main/news/2026-10-04-astra-qwen.en.md) / [`2026-10-14-routing-cache-cost.en.md`](https://github.com/higress-group/HiRoute/blob/main/news/2026-10-14-routing-cache-cost.en.md) | 비용 사례·캐시 분석 |

### 11. 쓰지 않는 편이 좋은 경우

- 한 턴에 한두 번만 호출하는 짧은 작업은 전환 이익이 작고 캐시 손실을 분산하기 어렵습니다. 고정 모델이 간단합니다.
- 판단 모델 자체가 불안정하면 오판으로 오히려 비용이 커집니다. 먼저 자신의 작업으로 오프라인 평가하세요.
- 휴리스틱은 "문면이 복잡해 보이는가"만 보며 품질 평가가 아닙니다. competence 보호나 신뢰 리포트를 만들지 않습니다.
- 한 공급사 내 채널 이중화만 필요하면 기존 우선순위·가중치·키 풀로 충분합니다.
- 엄격한 권한/감사 요건은 Trust가 권한·승인·샌드박스를 바꾸지 않으므로 Agent와 도구 계층에서 관리해야 합니다.

### 12. 실습: 세 질문 그룹 선택과 순수 알고리즘을 로컬에서 재현

[`labs/model-routing/`](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/model-routing)은 모델 API 없이 HiRoute의 핵심 규칙을 실행합니다.

```bash
node labs/model-routing/test.mjs
```

`decideGroup`(임계값·낮은 점수 보호·관련성·불가 상태), `heuristicDecision`(어휘 목록 + 구조 특징 + 임계값 3 + 연속 폴백), `groupOrder`(Regular→Primary 릴레이, Primary는 다운그레이드 금지), `nextRelayStep`(pre-commit만 릴레이, 자격 증명/쿼터는 다음 키 우선)을 구현하며, `group_policy_tests.rs`의 0.8/0.5, 0.799/0.499, 임계값 0, partial, 다른 범주, 구버전, 관련성 `< 0.5`와 불가, 단일 그룹, 순수 휴리스틱 규칙을 테스트합니다.

1. 먼저 테스트를 실행하고 `policy.mjs`를 `group_policy.rs`·`complexity.rs`와 비교하세요.
2. `decideGroup`에 `Trial / Familiar / Trusted / Hands-off` 프리셋을 추가하고 경계 테스트를 쓰세요.
3. `heuristicDecision`을 설정 가능하게 만들고, 규칙 변경이 점수만 바꾸고 역사를 다시 쓰지 않음을 테스트하세요.
4. `nextRelayStep`을 후보 루프로 확장해 Regular 소진→Primary 인계와 reason ledger를 기록하세요.

## 생각해 볼 것

1. 같은 모델의 두 공급사가 같은 우선순위, 가중치 3:1이면 무슨 뜻인가?
2. 멀티턴 대화에 스티키 세션이 왜 적합한가? 고정 키가 죽으면 클라이언트는 무엇을 받아야 하는가?

::: details 한 겹 더: 라우팅과 키 풀의 경계

라우팅 계층은 “채널 선택”, 키 풀 계층은 “채널 안에서 키를 고르고 상태를 관리”한다. 나누면 로직이 깔끔해진다. 어피니티는 TTL, 실패 시 삭제, 모델 변경 시 무효화라는 만료 전략을 가진다. 헬스 체크는 TCP만 보지 말고 최소 실제 요청을 보내되, 프로브 자체도 비용이 든다는 점을 잊지 않는다. 라우팅 결정을 요청 로그에 남기면 나중에 조사하기 쉬워진다.
:::
