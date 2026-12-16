# 인터랙티브 데모

모든 데모는 백엔드가 필요 없는 순수 HTML/CSS/JS 페이지다. 여기서 바로 조작하거나 오른쪽 위 “새 탭에서 열기”로 단독 실행할 수 있다. 데모 내부 표시 언어는 중국어/영어 전환을 지원한다.

## 1. 게이트웨이를 통과하는 요청의 여정

인증, 속도 제한, 라우팅, 키 풀, 프로토콜 변환, 업스트림 호출, 과금 로그까지의 흐름을 본다. “429 속도 제한”, “키 무효”, “업스트림 5xx”로 전환하면 자동 재시도와 경로 변경을 확인할 수 있다.

<DemoFrame src="/demos/gateway-journey.html" title="데모: 게이트웨이를 통과하는 요청의 여정" height="720px" />

## 2. 같은 문장을 여러 프로토콜로

같은 프롬프트가 OpenAI Chat, OpenAI Responses, Anthropic Messages, Gemini에서 어떻게 표현되는지 본다. 입력을 바꾸면 요청 본문이 실시간으로 바뀐다.

<DemoFrame src="/demos/protocol-adapter.html" title="데모: 프로토콜 어댑터" height="640px" />

## 3. 키 풀 스케줄러

키 세 개, 여러 스케줄링 전략, 몇 가지 장애 시나리오. “요청 보내기”를 눌러 라운드 로빈, 쿨다운 키 건너뛰기, 재시도, 실패 기록을 확인하자.

<DemoFrame src="/demos/key-pool.html" title="데모: 키 풀 스케줄러" height="680px" />
