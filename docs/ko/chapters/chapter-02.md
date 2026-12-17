---
title: 제2장 대규모 모델 호출의 기초 지식
seoTitle: "LLM API 기초: 메시지, 토큰과 스트리밍"
description: "모델에 전달하는 지시문과 컨텍스트, 토큰 사용량, 스트리밍 응답을 실제 API 형식으로 살펴봅니다."
---

# 제2장 대규모 모델 호출의 기초 지식

게이트웨이를 보기 전에 평범한 요청을 하나 보내 보자.

```bash
curl https://api.example.com/v1/chat/completions \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "your-model",
    "messages": [{"role":"user","content":"AI 게이트웨이를 한 문장으로 설명해 줘"}],
    "stream": true
  }'
```

이 한 줄 뒤에는 공급사에 도달해 키·잔액·속도 제한을 확인하고, 추론 대기열에 들어가고, 모델이 토큰을 하나씩 뱉고, 긴 연결로 결과가 흘러오는 과정이 숨어 있다. 마지막에는 사용한 토큰 수가 돌아온다.

게이트웨이가 관여하는 지점은 거의 이 선 위에 있다. **어떤 요청을 통과시킬지, 어느 업스트림으로 보낼지, 스트리밍을 어떻게 전달할지, 얼마나 써서 얼마를 청구할지.**

## 두 가지 응답 형태

`stream: true`를 붙이지 않으면 보통 하나의 JSON이 온다(`choices`에 답변, `usage`에 `prompt_tokens` / `completion_tokens` / `total_tokens`).

스트리밍에서는 Server-Sent Events(SSE)가 흘러온다.

```text
data: {"choices":[{"delta":{"content":"AI"}}]}
data: {"choices":[{"delta":{"content":" 게이트웨이"}}]}
data: {"choices":[{"delta":{},"finish_reason":"stop"}],"usage":{"prompt_tokens":24,"completion_tokens":18,"total_tokens":42}}
data: [DONE]
```

구현에서 자주 걸리는 점: 이벤트는 빈 줄로 구분된다. 네트워크 패킷 경계와 이벤트 경계는 같지 않다. `usage`는 마지막이나 스트림 종료 후에 오는 경우가 많다. 종료 표시는 `[DONE]`일 수도 있고 연결 종료일 수도 있다. 실시간 음성 등에서는 WebSocket도 쓰이며 연결 업그레이드와 세션 수명 관리가 필요하다.

## 토큰은 글자 수가 아니다

토큰은 모델이 처리하는 최소 단위이고 토크나이저마다 다르다. 영어는 약 4자가 1토큰, 중국어는 한 글자가 약 0.6~1.5토큰 정도다. 코드와 기호는 더 많이 소모한다.

게다가 토큰은 종류가 많고 가격이 크게 다르다.

| 종류 | 의미 | 과금 |
|---|---|---|
| 입력 토큰 | 프롬프트와 문맥 | 일반 입력 요금 |
| 출력 토큰 | 모델이 생성한 내용 | 입력의 몇 배인 경우가 많음 |
| 캐시 읽기 | 업스트림 프롬프트 캐시 적중분 | 할인되는 경우가 많음 |
| 캐시 쓰기 | 캐시에 기록하는 부분 | 일부 공급사에서 과금 |
| 추론 토큰 | 추론 모델의 내부 사고 | 출력 또는 별도 과금 |
| 이미지·오디오 토큰 | 멀티모달 입력 | 해상도·길이·토큰 수로 계산 |

컨텍스트 윈도는 한 번에 다룰 수 있는 최대 토큰 수다. 넘으면 잘리거나 에러가 나므로 게이트웨이는 업스트림으로 보내기 전에 파악해야 한다.

## 네 가지 프로토콜

2026년 게이트웨이가 자주 다루는 텍스트 API는 다음 네 가지다. 구체적인 필드는 반드시 공식 문서를 확인하자.

| 프로토콜 | 경로 | 대화 필드 | 시스템 지시 | 스트리밍 |
|---|---|---|---|---|
| OpenAI Chat | `/v1/chat/completions` | `messages` | `messages`의 `system` | `stream: true` |
| OpenAI Responses | `/v1/responses` | `input` | `instructions` | `stream: true` |
| Anthropic Messages | `/v1/messages` | `messages` | 최상위 `system` | `stream: true` |
| Gemini | `/v1beta/models/{model}:generateContent` | `contents[].parts` | `systemInstruction` | 경로로 결정, SSE는 `alt=sse` |

최대 출력 필드 이름도 `max_tokens` / `max_output_tokens` / `maxOutputTokens`처럼 제각각이다. 도구 호출과 멀티모달 형식도 다르다. 프로토콜 변환이란 이 ‘비슷해 보이지만 다른’ 항목들을 하나씩 맞추는 일이다.

아래 데모에서 프롬프트를 수정하면 같은 문장이 각 프로토콜의 요청 본문으로 어떻게 바뀌는지 볼 수 있다.

<DemoFrame src="/demos/protocol-adapter.html" title="데모: 같은 문장을 다양한 프로토콜로" height="640px" />

## 도구 호출은 한 번에 끝나지 않는다

모델은 스스로 날씨를 확인하거나 DB를 읽을 수 없다. 도구 호출은 루프다. 도구 목록을 주면 모델이 필요하다고 판단해 최종 답변이 아닌 도구 호출을 반환하고, 프로그램이 실행해 결과를 돌려주면 모델이 이어서 생성한다. 필요하면 여러 번 호출한다.

```json
{"role":"assistant","content":null,"tool_calls":[{"id":"call_1","type":"function","function":{"name":"get_weather","arguments":"{\"city\":\"Seoul\"}"}}]}
```

게이트웨이에서는 스트리밍 중인 `tool_calls` 조각을 정확히 이어 붙이고, 프로토콜 변환에서 `tool_calls`를 잃지 않는 것이 중요하다. 이미지·오디오 같은 멀티모달 입력 표현도 공급사마다 다르다.

## 초보자가 자주 오해하는 것

- **토큰은 글자 수가 아니다.** `len(text)`는 대략적 추정에만 쓰고, 정식 과금은 토크나이저나 업스트림 usage를 쓴다.
- **스트리밍도 중간에 실패할 수 있다.** HTTP 200이어도 스트림 중간에 에러 이벤트가 올 수 있다.
- **usage가 먼저 오지 않는다.** 끝에 오는 경우가 많아 선차감·후정산이 된다.
- **같은 모델 이름이라도 내용이 다를 수 있다.** 공급사별 버전이 다르다.
- **도구 호출은 여러 턴이다.** 문맥과 도구 필드를 보존해야 한다.
- **무조건 재시도하면 안 된다.** 이중 과금과 중복 생성을 부를 수 있다.

## 연습

1. 위 `curl`에서 `stream`을 지우고 `max_tokens`를 추가해 보자.
2. 네 가지 프로토콜에서 “시스템 지시 + 사용자 한 문장” 요청 본문을 써 보자.
3. SSE 이벤트가 `data:` 중간에서 네트워크로 쪼개졌을 때 파서가 어떻게 처리해야 할지 생각해 보자.

::: details 한 겹 더: 스트리밍 파싱과 변환의 경계

SSE 파서는 상태 기계로 작성한다. 청크 단위로 읽고 줄 단위로 프레임을 나누며 청크를 넘는 버퍼를 유지한다. `split('\n\n')` 한 번으로는 안 된다. 종료 시 이벤트별 usage를 합산하고, 증분인지 누적인지 구분하며, usage가 없을 때의 추정도 준비한다.

프로토콜 간 변환은 무손실이 아니다. Responses의 `previous_response_id`와 추론 항목, Anthropic의 `cache_control`, Gemini의 `safetySettings`는 1:1로 대응하지 않는다. 어댑터에는 ‘그대로 전달·변환·축소·에러’의 능력 매트릭스를 두고 테스트로 각 규칙을 덮는다. 클라이언트가 끊으면 업스트림을 취소하되, 끊긴 뒤에도 과금되는 공급사가 있다는 점을 기억하자.
:::
