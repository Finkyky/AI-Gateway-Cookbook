---
title: "Chapter 14: MCP and Agent Gateways"
seoTitle: "MCP and agent gateways: tool permissions"
description: "When a model proposes a tool call, who decides whether it runs? Follow the permission check and the audit record."
---

# Chapter 14: MCP and Agent Gateways

Models used to only “say” things. Now they “do” things: query databases, send email, file tickets, even run commands.

Capability brings risk. A user types something into a chat box and the model behind it calls a delete-data tool; a malicious line hidden in a web page and the model happily ships internal data outside. Gateways used to worry about what a model says; now they must govern what it can touch.

<DemoFrame src="/demos/mcp-tools.html" title="Interactive demo · Chapter 14" height="620px" />

## What MCP is for

MCP (Model Context Protocol) gives model clients a standard way to connect to tool servers exposing tools, resources, and prompts. Common transports are stdio and HTTP.

An MCP gateway sits between clients and tool servers and handles: registering and managing MCP servers; authenticating callers; per-tool permissions; rate limits; audit trails; and protocol translation when sides disagree.

## Tool permissions must reach “which key can call which tool”

Verifying “this user may call the model” is nowhere near enough. A read-only token should not accidentally be able to drop a database:

```json
{
  "token": "sk-tenant-a-readonly",
  "allowed_tools": ["docs.search", "docs.read"],
  "denied_tools": ["db.delete", "mail.send"],
  "require_approval": ["db.write"]
}
```

Control at least along tenant, role, and key. For high-risk actions like DB writes, payments, and messages, add human approval or confirmation.

## What agent gateways add

Agents need their own identity rather than borrowing an employee's account; a traceable delegation chain—“which user asked which agent to call which tool”; human approval nodes for dangerous tools; identity checks, message audit, and rate limits for agent-to-agent (A2A) traffic; and budgets per agent or task.

Lay out the four gateways clearly: an LLM gateway owns model requests, routing, tokens, billing, and cache; an MCP gateway owns tool registration, permissions, and call governance; an agent gateway owns agent identity, A2A, approvals, and audit; an API gateway owns ordinary HTTP APIs. Those lines are blurring—Bifrost, LiteLLM, AISIX, and Portkey already ship MCP capabilities, and enterprises want one control plane.

## Sketch a minimal proxy

```text
client → Gateway /mcp
  ├─ verify client token → map tenant
  ├─ check allowed_tools
  ├─ forward to the MCP server
  └─ log tool_name, argument hash, result status, latency
```

stdio fits local processes; HTTP fits remote sharing. The proxy must handle session IDs, reconnects, and timeouts. One easy-to-miss detail: tool lists are often injected into prompts, so the gateway can prune tools the current tenant should not see before forwarding.

## Two questions

1. Why does “can call a model” not imply “can call every tool”?
2. Design an approval flow for a dangerous tool—what fields must it record?

::: details One layer deeper: coupling with model gateways

Tool results can be huge; the gateway can cap response size and sensitive fields. Multi-step agent calls should form a full trace linked to the parent request and budget, or nobody can tell who triggered an incident. MCP server upgrades can change tool schemas; validating and caching compatibility avoids a sudden outage.
:::
