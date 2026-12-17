---
title: 제5장 통합 액세스와 프로토콜 변환
seoTitle: "OpenAI·Anthropic·Gemini API 형식 변환"
description: "메시지와 도구 호출, 스트리밍 이벤트를 각 API가 어떻게 표현하는지 보고 변환 과정에서 놓칠 수 있는 정보를 확인합니다."
---

# 제5장 통합 액세스와 프로토콜 변환

이런 대화를 해 본 적 있는가.

“모델을 A에서 B로 바꾸자. 가격이 절반이야.”
“알겠어요, 수정할게요… 잠깐, 필드 이름이 다르고, 시스템 지시 위치가 다르고, 스트리밍 이벤트 형식도 다르고, 도구 호출 구조도 두 벌이네요. 이틀 주세요.”

이것이 프로토콜 차이의 실제 비용이다. AI 게이트웨이의 큰 역할은 이 차이를 한곳에 가두어 애플리케이션 코드가 공급사 변경에 끌려다니지 않게 하는 것이다.

<DemoFrame src="/demos/protocol-adapter.html" title="인터랙티브 데모 · 제5장" height="620px" />

## 공급사마다 번역가를 둔다

게이트웨이는 자체 통합 요청 형식을 두고 공급사마다 어댑터를 작성한다.

```go
type Adapter interface {
  Name() string
  BuildRequest(ctx context.Context, req UnifiedRequest, key Credential) (*http.Request, error)
  ParseResponse(resp *http.Response, emit func(Chunk) error) (*Usage, error)
  NormalizeError(status int, body []byte) *GatewayError
}
```

앱은 통합 형식만 넘긴다. 실행 시 채널의 Provider를 보고 해당 어댑터를 골라 업스트림 형식으로 번역한다. 새 공급사를 추가할 때 어댑터 하나만 쓰면 되고, 수십 개의 `if`를 뒤질 필요가 없다.

## 무엇을 번역하나

| 개념 | OpenAI Chat | OpenAI Responses | Anthropic Messages | Gemini |
|---|---|---|---|---|
| 시스템 지시 | `messages[system]` | `instructions` | `system` | `systemInstruction` |
| 대화 | `messages` | `input` | `messages` | `contents[].parts` |
| 최대 출력 | `max_tokens` | `max_output_tokens` | `max_tokens` | `generationConfig.maxOutputTokens` |
| 스트리밍 | `stream: true` | `stream: true` | `stream: true` | `:streamGenerateContent` |
| 도구 | `tools[].function` | `tools` | `tools`(input_schema) | `tools`(functionDeclarations) |

원칙은 간단하다. 대응되는 것은 맞추고, 안 되는 것은 축소해 기록하며, 정말 불가능하면 명확히 에러를 낸다. 가장 나쁜 것은 지원하지 않는 이미지 필드를 조용히 지우고 보내 사용자가 이상한 실패를 보는 일이다.

## 스트리밍 변환이 진짜 실력

비스트리밍 JSON 변환은 비교적 쉽다. 어려운 건 스트리밍이다. 업스트림 SSE를 읽어 줄과 빈 줄로 프레임을 나누고, 이벤트 하나가 여러 패킷으로 쪼개지는 경우를 처리하고, `text_delta`, `reasoning_delta`, `tool_call_delta`, `usage`, `finish`를 정규화한 뒤 클라이언트 프로토콜에 맞게 다시 SSE로 인코딩한다.

놓치기 쉬운 점 두 가지. 도구 호출 인자는 JSON 문자열 조각이라 3~4개 이벤트에 걸쳐 오므로 이어 붙인 뒤 파싱해야 한다. 클라이언트가 끊으면 업스트림 호출을 취소해 헛돈을 막아야 한다(단, 끊긴 뒤에도 과금하는 업스트림은 주의).

제2장의 “같은 문장을 여러 프로토콜로” 데모를 떠올려 보자. 프롬프트를 바꾸면 변환 전후를 비교할 수 있어 어댑터 작성 시 참고표가 된다.

## 에러를 통일하는 이유

업스트림 에러 형식은 제각각이다. `{ error: { type, code, message, upstream_status } }`로 통일하고 재시도 여부도 정한다.

| 업스트림 상태 | 분류 | 재시도 |
|---|---|---|
| 401 / 403 | 자격 증명·권한 | 채널/키를 바꿔 재시도, 키에 표시 |
| 429 | 속도 제한 | 키를 쿨다운하고 다른 키로 |
| 400 / 422 | 잘못된 요청 | 재시도 안 함, 그대로 반환 |
| 404 | 모델·경로 없음 | 채널에 모델이 없으면 전환, 모델 자체가 없으면 중단 |
| 408 / 504 / 5xx | 업스트림 장애 | 다른 채널로 폴백 |
| 스트림 중단 | 스트리밍 에러 | 이미 출력했으면 신중히 |

## 새 모델 온보딩 체크리스트

- 스트리밍 지원 여부, 컨텍스트 길이, 최대 출력
- 도구 호출, 이미지/오디오, 추론 필드 지원 여부
- usage와 캐시 토큰 필드 존재 여부
- 에러 코드와 속도 제한 헤더 형식
- 변환·폐기·축소가 필요한 필드
- 동시성과 재시도에서 이상 동작 여부

## 생각해 볼 것

1. 텍스트, 이미지, 도구 호출을 표현할 수 있는 `UnifiedRequest`를 설계해 보자.
2. 클라이언트가 `temperature`를 보냈는데 업스트림이 지원하지 않으면 에러로 할지 무시할지, 상황별로 생각해 보자.

::: details 한 겹 더: 변환은 마법이 아니다

공급사 능력은 대칭이 아니다. Responses의 `previous_response_id`와 추론 항목, Anthropic의 `cache_control`, Gemini의 `safetySettings`는 1:1로 번역되지 않는다. 모호한 ‘최선 노력’ 변환을 늘어놓기보다 그대로 전달·변환·축소·에러의 네 가지 구분을 능력 매트릭스에 명시하고 각 규칙을 테스트한다. 스트리밍은 전체를 버퍼링한 뒤 다시 쓰지 말고 증가분을 즉시 전달하면서 usage를 비동기 집계해야 TTFT가 나빠지지 않는다.
:::

## 실습: 네 가지 프로토콜로 변환하기

코드는 labs/protocol-adapter에 있습니다. 테스트를 실행하고 네 프로토콜 모두에 maxTokens를 추가한 뒤, 업스트림 응답을 { text, usage }로 정규화하는 함수를 구현하세요.

~~~bash
node labs/protocol-adapter/test.mjs
~~~

팁: 테스트를 먼저 바꾸고 구현을 바꾸세요. 한 번 실패하는 테스트를 보는 편이 이해가 빠릅니다.

코드：[labs/protocol-adapter](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/protocol-adapter)
