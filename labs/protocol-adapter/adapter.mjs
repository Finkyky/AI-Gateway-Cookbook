export function toOpenAIChat({ model = 'demo-model', system, prompt }) {
  return {
    model,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: prompt },
    ],
    stream: true,
  }
}

export function toOpenAIResponses({ model = 'demo-model', system, prompt }) {
  return {
    model,
    instructions: system,
    input: prompt,
    stream: true,
  }
}

export function toAnthropic({ model = 'demo-model', system, prompt, maxTokens = 1024 }) {
  return {
    model,
    max_tokens: maxTokens,
    system,
    messages: [{ role: 'user', content: prompt }],
    stream: true,
  }
}

export function toGemini({ model = 'demo-model', system, prompt, maxOutputTokens = 1024 }) {
  return {
    model,
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { maxOutputTokens },
  }
}

export function toAllProtocols(input) {
  return {
    'openai-chat': toOpenAIChat(input),
    'openai-responses': toOpenAIResponses(input),
    anthropic: toAnthropic(input),
    gemini: toGemini(input),
  }
}
