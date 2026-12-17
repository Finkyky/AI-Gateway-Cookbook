import assert from 'node:assert/strict'
import { test } from 'node:test'
import { toAllProtocols, toAnthropic, toGemini, toOpenAIChat, toOpenAIResponses } from './adapter.mjs'

const input = { model: 'demo-model', system: 'Be concise.', prompt: 'What is an AI gateway?' }
const expected = 'What is an AI gateway?'

test('OpenAI Chat maps system as a message', () => {
  const body = toOpenAIChat(input)
  assert.equal(body.messages[0].role, 'system')
  assert.equal(body.messages[0].content, 'Be concise.')
  assert.equal(body.messages[1].content, expected)
  assert.equal(body.stream, true)
})

test('OpenAI Responses uses instructions and input', () => {
  const body = toOpenAIResponses(input)
  assert.equal(body.instructions, 'Be concise.')
  assert.equal(body.input, expected)
})

test('Anthropic keeps system at the top level', () => {
  const body = toAnthropic(input)
  assert.equal(body.system, 'Be concise.')
  assert.equal(body.max_tokens, 1024)
  assert.equal(body.messages[0].content, expected)
  assert.equal(body.messages[0].role, 'user')
})

test('Gemini uses systemInstruction and parts', () => {
  const body = toGemini(input)
  assert.equal(body.systemInstruction.parts[0].text, 'Be concise.')
  assert.equal(body.contents[0].parts[0].text, expected)
  assert.equal(body.generationConfig.maxOutputTokens, 1024)
})

test('all four protocols preserve the prompt', () => {
  const all = toAllProtocols(input)
  assert.match(JSON.stringify(all['openai-chat']), /What is an AI gateway/)
  assert.match(JSON.stringify(all['openai-responses']), /What is an AI gateway/)
  assert.match(JSON.stringify(all.anthropic), /What is an AI gateway/)
  assert.match(JSON.stringify(all.gemini), /What is an AI gateway/)
})
