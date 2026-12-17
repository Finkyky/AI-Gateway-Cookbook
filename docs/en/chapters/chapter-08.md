---
title: "Chapter 8: Routing and Load Balancing"
description: One model, three providers—who gets the traffic first? A dispatcher's handbook.
---

# Chapter 8: Routing and Load Balancing

Say one model is served by three providers: A is cheapest but queues sometimes, B is rock solid but expensive, C is the backup you just signed. A request arrives, and the gateway has milliseconds to decide: which model, which channel, which key?

That is routing. Nothing mystical—it is finding each request a landing spot that is cheap, fast, and unlikely to fail.

<DemoFrame src="/demos/routing.html" title="Interactive demo · Chapter 8" height="620px" />

## Align the names first

The client says `my-chat`; behind it might be one OpenAI model or another Anthropic model. Expose a stable alias and keep a mapping table inside:

```json
{
  "my-chat": [
    { "provider": "openai", "model": "gpt-4.1-mini", "channel_group": "default" },
    { "provider": "anthropic", "model": "claude-sonnet-4-5", "channel_group": "backup" }
  ]
}
```

The payoff is concrete: clients stay unaware of provider changes, and switching defaults, canarying, or falling back becomes a table edit.

## Pick a priority tier, then draw inside it

New API's Ability model is a classic: each `(group, model)` maps to multiple channels with `priority` and `weight`. Pick only from the highest-priority tier; fall to the next only when that tier fails or is disabled. Inside a tier, choose by weighted random:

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

Priority expresses primary/backup; weight expresses how traffic splits within a tier. Once those two ideas click, routing tables stop looking scary.

## Some requests cannot switch people casually

Multi-turn chats, tool calls, and requests benefiting from prompt caching should stay on the same channel or key. The reason is simple: switching accounts misses upstream cache and may lose context.

The usual trick is to extract a session header (`session_id`) or user ID as an affinity key, store “session → channel” in Redis with a TTL, and refresh on success. New API implements channel affinity; Sub2API uses sticky sessions and specifically notes that Nginx drops headers with underscores (`session_id`) unless `underscores_in_headers on` is set.

Another trap: if the pinned key or channel dies, delete the affinity immediately and reselect. Never keep feeding traffic down a dead path.

## Auto groups and cross-group fallback

A token in the `auto` group can try authorized groups in order: exhaust every priority tier of the first group before moving to the next. Useful for plan downgrades, shared team capacity, and backup pools.

## Choosing by cost, latency, and capability

- Cost first: cheap models for simple requests, escalate on failure or complexity.
- Latency first: weight channels by recent p95 and TTFT.
- Capability first: image requests only to vision models; same for tool calls and long context.
- Semantic routing: classify or embed the prompt to choose small vs large models. A nice idea with real misclassification risk—evaluate offline and canary.

## How failure retreats

Classify errors: 401/403 disables a key, 429 cools it down, 5xx/timeouts degrade the channel, 400/422 goes back to the client without retry. Retries need total attempts and a total timeout budget so one outage does not become a traffic storm. Auto-remove failing channels, then probe with a trickle before restoring.

## Three implementations side by side

New API uses ability tables with priority tiers, weighted random, multi-key rotation, channel affinity, retries, and auto-disable. Sub2API feels more like an account scheduler: sticky sessions, per-user/account concurrency, 401 removed from scheduling, 403 treated as entitlement failure, 429 cooled. Rainway AI Gateway puts scheduling into EPP and control-plane config, supporting multi-cluster, multi-key weighted routing, model pricing/RMB quotas, and routing fallback.

## Deep dive: HiRoute, from channel routing to stage-level model routing

The previous sections answer one question: for a fixed model, which channel and key should serve this request, and how do we retreat when something fails? HiRoute pushes the question one level up: **inside one long-running task, does this stage deserve the expensive primary model at all?**

HiRoute is a local smart routing engine open-sourced by [higress-group/HiRoute](https://github.com/higress-group/HiRoute) (Apache-2.0, implemented in Rust). It sits between your agent (Codex, Claude Code, Qoder, Pi, OpenCode, and others) and model services, without changing how you work. It decides whether the current stage goes to the regular/economical model group or the primary group. The notes below connect its public guides with the actual source files: mechanism, boundaries, and details worth borrowing.

### 1. A different question: classic routing vs stage-level model selection

Classic gateway routing takes channel health, priority, weight, price, and latency, and outputs a channel/key. HiRoute takes a task timeline and outputs a model group for this stage.

Its canonical split is: **bulk research and organization go to an economical model; a few critical judgments go to the primary model.** In the public Astra × Qwen case, at the same acceptance standard, API-equivalent whole-task cost dropped from about $1.95–$1.99 to $0.15–$0.16 (roughly 90% lower; a single-case estimate, not a universal promise). In another long task, Qwen was assessed as not competent halfway through, and the system automatically handed context and implementation to Astra; it finished with 343 acceptance checks passing.

The takeaway for gateway designers: **routing does not have to mean only "distribute one model across providers". It can also mean "map different stages of one task to models with different capability levels".** They are complementary, not substitutes. HiRoute chooses the model group; a traditional gateway can still handle channels, keys, limits, billing, and failover inside that group.

### 2. Four routing modes, with different product semantics

The source models this as `MaterializedRouteV1` ([`crates/gateway/src/planning/types.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/types.rs)):

| Mode | How it chooses | Best for |
|---|---|---|
| Fixed model (`Fixed` / `Custom`) | Try configured candidates in order, skipping candidates lacking capabilities or temporarily unavailable | Predictable order, or the same model through different subscriptions/APIs |
| Difficulty routing (`SmartSaving`) | A decision model or local heuristic rules judge task difficulty, then pick Regular or Primary | Lots of routine work plus a few complex judgments |
| Custom branches (`Branches`) | First classify the task category (for example writing vs review), then pick Regular/Primary within it | Different task types need different model groups |
| Free first (`FreeFirst`) | Try free candidates in a fixed order; stop at exhaustion or optionally fall back to primary | Use free quota first while keeping a fallback |

These modes only decide the group selection. Candidate order *inside* a group is a deterministic planner concern, described below.

### 3. Three questions: split "difficulty" along the task timeline

Difficulty routing (and custom branches) can use a decision model. On every new user message, the decision model answers **three independent questions in one call**:

1. **Previous: how did the last step go?** A competence score for the preceding actual execution stage, anchored by default at 0 / 0.5 / 1; it also feeds model-performance reports and trust suggestions.
2. **Current: how hard is this step?** A simple probability describing how much reasoning and uncertainty the current user task requires—not the probability that a model answers correctly.
3. **Next: will the last step's problem carry into the next step?** If the last stage scored below the competence floor and its problem still applies to the work ahead, low-score protection hands this turn to the primary model; if the problem no longer applies, protection is released.

The first turn has no previous step, so only difficulty applies. The decision model **only answers**; thresholds, group choice, and execution stay in HiRoute, so routing can be retuned without rewriting prompts.

The decision request receives bounded context: the complete current user content and allowed execution history (user content, accepted assistant text, ordered tool names, coarse outcomes). It excludes system/developer prompts, tool arguments, tool-result bodies, and execution-model credentials. A connection test sends synthetic input to check transport and required fields; it cannot prove judgment accuracy on your own tasks.

### 4. The group-selection formula: boundaries matter

The real group policy lives in [`crates/gateway/src/core_runtime/classification/group_policy.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy.rs). Compressed into pseudocode:

```text
if the branch has only one group:
    choose Regular (SingleGroup)
if simple probability is missing/invalid:
    choose Primary (DegreeUnavailable)
base = simple probability >= threshold ? Regular(SimpleTask) : Primary(ComplexTask)

if the previous score is fresh, complete, attributable, same category/revision/rubric,
and score < competence floor:
    if earlier problem relevance < 0.5:
        release the historical constraint; return base   // Suppressed
    if relevance is unavailable:
        keep protection conservatively; return Primary   // RetainedUnavailable
    return Primary (LowCompetence)
return base
```

The actual comparison in Rust is plain:

```rust
if probability < f64::from(judgment.degree.simple_threshold_millis) / 1000.0 {
    outcome.decision.execution_group = ExecutionGroupV1::Primary;
    outcome.decision.selection_reason = ModelGroupReasonV1::ComplexTask;
} else {
    outcome.decision.execution_group = ExecutionGroupV1::Regular;
    outcome.decision.selection_reason = ModelGroupReasonV1::SimpleTask;
}
```

Only after that does low-score protection run. It requires a fresh, complete, valid assessment bound to the preceding actual stage, with the same category, published plan revision, and rubric. Missing, partial, cross-category, or unattributable scores cannot trigger it.

[`group_policy_tests.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy_tests.rs) nails the boundaries:

- Simple probability `0.8` with competence `0.5` → Regular; `0.799` → Primary; `0.8` with `0.499` → Primary low-score protection; missing probability → Primary.
- With threshold `0`, probability `0` still selects Regular, but low-score protection applies independently.
- Partial scores, other categories, changed revisions, or mismatched rubrics cannot trigger protection.
- Every new user message re-decides; there is no "once upgraded, always primary" cursor. Single-group branches always choose Regular.
- Earlier problem relevance `< 0.5` releases only the historical constraint; complex work remains Primary. Unavailable relevance retains protection.

"Unrated is not zero; an old low score does not repeat; a previous Primary stage can trigger protection but never creates a third group." That is nearly the whole state machine.

### 5. The pure-algorithm path: routing without any decision model

HiRoute does not stop working when no decision model is connected. Difficulty routing can switch to **local heuristic rules**: no model call, no extra network latency, and no competence score.

The implementation is `ComplexityV1::decide` in [`crates/gateway/src/planning/complexity.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/complexity.rs). It projects human text and structural signals, then scores them:

| Signal | Points | Reason code |
|---|---:|---|
| Matches a user-configured complex phrase | immediate complex | `UserComplexPhrase` |
| Deep reasoning terms (architecture/system design, concurrency/deadlock, performance optimization, security audit, root cause analysis, multi-objective trade-offs, etc.) | +2 | `DeepReasoning` |
| Multiple file/module references, or phrases such as "entire repository/project-wide/cross-module" | +2 | `MultiFileScope` |
| At least 2 numbered or list requirements | +1 | `MultiConstraint` |
| Implementation verbs (implement, write code, fix, debug, refactor, test, review, patch…) | +1 | `ImplementationAction` |
| A diff or stack trace/diagnostic | +1 | `FailureOrDiffStructure` |
| Semantic text length 500–1499 non-whitespace characters | +1 | `HumanLengthMedium` |
| Length ≥ 1500 | +2 | `HumanLengthLarge` |

The threshold is fixed at `3` (`COMPLEXITY_THRESHOLD`): total `>= 3` selects Primary, otherwise Regular. The result keeps `complexity_score`, `threshold`, and `reason_codes`, so you can explain selection without a decision model.

Details worth noticing:

- A pure continuation ("continue", "go on", "同上") is marked `Unresolved` and conservatively handled; if native evidence proves the same task's tool continuation, it inherits the frozen decision instead.
- It is local, deterministic, and has no external call cost—useful for bootstrapping or as fallback when the decision model times out or is unavailable. But it is coarse: wording and language changes affect matches, and it produces **no competence score, no low-score protection, no trust report**.
- The strategy digest freezes rule revision, keywords, and phrase lists into the published configuration, so a later rule change does not reinterpret past decisions.

### 6. Candidate ordering is a deterministic planner, not a coin flip

After group selection, HiRoute does not call `rand()` over a list. A deterministic planner produces a **Frozen Candidate Ledger**. The module comment is explicit: the planner has no ports; it cannot read credentials, runtime state, network, wall clock, cooldowns, observations, or replay state. The runtime consumes only the frozen order ([`crates/gateway/src/planner.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planner.rs)).

There are three in-group policies (`GroupPolicyV1`, [`crates/gateway/src/planning/ranking.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/ranking.rs)):

| Group policy | Ordering and exclusions |
|---|---|
| `Manual` | Exact declared candidate order; no quality or cost reordering |
| `QualityFirst` | Requires an overall score; highest score first, then cost, affinity, cost class (Free < Subscription < Paid < Unknown), compute scope, declared order, stable binding |
| `CheapestWithRatingGuard` | Requires a quality anchor with a score; excludes unrated candidates and candidates below "anchor score - allowed gap"; sorts passing candidates by effective cost, then score, affinity, and the same deterministic tie-breakers |

Before ordering, an eligibility pass excludes candidates on capability grounds: image/vision, tools, tool choice, context window, max output, streaming, reasoning profile, protocol/path, opaque state portability, paid budget quote, and more (`ExclusionReasonCodeV1`). Routing and capability filtering happen in the same frozen ledger.

**ContextHold** is the routing analogue of sticky sessions. If the previous successful candidate is still in the current first group and its profile digest, reasoning profile, and request eligibility all match, the planner inserts it at the front with `ContextModelHold`; confirmed cache or affinity candidates receive `ConfirmedCacheHold` / `UnconfirmedAffinityTieBreak` reasons. The goal is to preserve model context and prompt cache.

### 7. Failure relay: traverse the frozen order, retreat by classification

After freezing, the executor walks a bounded cursor. From [`selection.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/runtime/driver/selection.rs) and [`attempt_outcome/mod.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/attempt_outcome/mod.rs):

1. **Try in order inside the group**: on candidate failure, first try the next exact key on the same candidate if permitted; otherwise advance to the next frozen candidate.
2. **Regular → Primary**: exhausted regular candidates may relay to the same branch's primary group. A directly selected Primary tries only Primary candidates and **never downgrades** to Regular; a single-group branch fails once exhausted.
3. **Attempt failures are not competence judgments**: a failed candidate call never creates a 0 score or low-score protection.
4. **No switch after body commit**: once response delivery begins, HiRoute does not silently switch models mid-response. Only pre-commit failures may relay.

Failure classes are granular: credential/quota failures may stay on the same binding and request the next key; binding overload, transient errors, and timeouts advance to the next candidate; protocol errors, permanent client errors, and post-commit failures do not randomly relay. It is the familiar 401/429/5xx/400 taxonomy applied to frozen candidates and credentials.

### 8. Switching boundaries: savings not erased by cache loss

HiRoute switches models only at clear boundaries:

- Continuous tool calls within one turn normally reuse the frozen decision, rather than switching every step;
- New user messages trigger a fresh decision;
- Context compaction/rebuild can re-decide according to history continuity;
- If the previous model remains available in the newly selected group, prefer it to reuse context and Prompt Cache.

The official cache analysis makes the effect concrete: switching misses cache once, then subsequent calls hit again. In one 40-request coding task, 35 requests reused an existing decision. Switching toward a cheaper model often costs less even when the old prefix is processed again once; switching upward is paying for capability. Do not chase per-step optimality by switching between tool calls.

### 9. Trust, observation, and public experiments

**Trust** changes only routing, never agent permissions, tool approval, or sandboxing. In [`contracts/routing/trust-levels.v1.json`](https://github.com/higress-group/HiRoute/blob/main/contracts/routing/trust-levels.v1.json), the named presets are:

| Preset | simple probability threshold |
|---|---:|
| Trial | 0.9 |
| Familiar (default) | 0.8 |
| Trusted | 0.65 |
| Hands-off | 0.5 |

The product docs also list `Entrusted = 0` and accept exact custom values; applicable low-score protection still applies. The default competence floor is 0.5, and thresholds are stored as integer thousandths (0–1000) to avoid floating-point drift.

Observations separate "why this group was selected" into checkable facts: task category, simple probability, threshold at that moment, selected group, reason, the actual model/candidate and position, and later assessment with coverage/completeness. Model-performance reports aggregate stage scores, regular share, and cost estimates; with enough evidence they suggest stepping trust up or down, and replay is available over the last 7 days of the active published version. **Published plans, connection revisions, and rubrics are frozen; drafts or later scores never rewrite past selection explanations.**

The public experiment compared three-question routing with full-policy direct selection: engineering Jev 1.14 rose from 67.31% to 96.15%, OpenAI Decisions from 50.00% to 91.35%; mathematics Jev 1.14 from 54.86% to 100%, OpenAI Decisions from 65.97% to 88.89%. Read the caveats: this is a **post-hoc reviewed subset** measuring conformance to the stated routing policy, not task completion or realized savings; Jev and OpenAI calls were on different days; OpenAI results came from a research adapter, not the built-in connection.

### 10. Source-reading map

| File | What to read for |
|---|---|
| [`docs/code-map/decision-foundation.md`](https://github.com/higress-group/HiRoute/blob/main/docs/code-map/decision-foundation.md) | Official code map: who owns decisions, routing, and observation |
| [`apps/website/content/guides/model-routing.en.md`](https://github.com/higress-group/HiRoute/blob/main/apps/website/content/guides/model-routing.en.md) | Product behavior, client limits, protection, relay rules |
| [`crates/gateway/src/core_runtime/classification/group_policy.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy.rs) | Group selection, boundaries, protection, applicability, observation |
| [`crates/gateway/src/core_runtime/classification/group_policy_tests.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy_tests.rs) | High-value boundary tests |
| [`crates/gateway/src/planner.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planner.rs) | Deterministic planner, `select_groups`, `apply_context_hold`, reason ledger |
| [`crates/gateway/src/planning/ranking.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/ranking.rs) | Manual / QualityFirst / CheapestWithRatingGuard ranking |
| [`crates/gateway/src/planning/complexity.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/complexity.rs) | Pure local heuristic rules, word lists, structural features, threshold 3 |
| [`crates/gateway/src/runtime/driver/selection.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/runtime/driver/selection.rs), [`attempt_outcome/mod.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/attempt_outcome/mod.rs) | Candidate cursor, failure classes, pre-commit relay, key rotation |
| [`contracts/routing/trust-levels.v1.json`](https://github.com/higress-group/HiRoute/blob/main/contracts/routing/trust-levels.v1.json) | Trust threshold presets |
| [`news/2026-10-04-astra-qwen.en.md`](https://github.com/higress-group/HiRoute/blob/main/news/2026-10-04-astra-qwen.en.md), [`news/2026-10-14-routing-cache-cost.en.md`](https://github.com/higress-group/HiRoute/blob/main/news/2026-10-14-routing-cache-cost.en.md) | Cost case study and cache analysis |

### 11. When not to use it

- **Very short tasks with only one or two calls per turn**: switching models gives little benefit and cache loss cannot amortize; fixed models are simpler.
- **The decision model itself is unreliable**: misjudging simple vs complex may save pennies in the wrong place or escalate unnecessarily; evaluate offline on your own tasks first.
- **Treating heuristics as quality evaluation**: heuristic rules only score whether the text *looks* complex; they produce no competence protection or trust report.
- **One provider, just channel failover**: classic gateway priority, weights, and key pools suffice.
- **Strict permission/audit requirements**: Trust does not alter permissions, approvals, or sandboxing; keep those in the agent and tool layers.

### 12. Hands-on lab: reproduce the group policy and pure heuristic path locally

The repository now includes [`labs/model-routing/`](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/model-routing), with no model API required:

```bash
node labs/model-routing/test.mjs
```

The lab implements four functions: `decideGroup` (thresholds, low-score protection, relevance, unavailable states), `heuristicDecision` (local terms + structural features + threshold 3 + continuation fallback), `groupOrder` (regular→primary relay, no primary downgrade), and `nextRelayStep` (pre-commit relay; credential/quota tries next key first). Tests mirror the source boundaries: 0.8/0.5, 0.799/0.499, zero threshold, partial/cross-category/old revision, relevance `< 0.5` and unavailable, single group, and pure heuristic rules.

Try this order:

1. Run the tests, then read [`labs/model-routing/policy.mjs`](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/model-routing) side by side with `group_policy.rs` and `complexity.rs`.
2. Add `Trial / Familiar / Trusted / Hands-off` presets to `decideGroup` with boundary tests.
3. Make `heuristicDecision` rules configurable and test that changing rules changes scores without rewriting history.
4. Extend `nextRelayStep` into a candidate loop that records a reason ledger and simulates regular-exhausted → primary relay.

## Two questions

1. One model has two providers at equal priority with weights 3:1—what does that mean?
2. Why do multi-turn chats suit sticky sessions? If the pinned key dies, what should the client see?

::: details One layer deeper: where routing ends and key pools begin

Routing picks the channel; the key pool picks the key inside it and manages key state. Splitting them keeps the code clean. Affinity needs invalidation: TTL, remove on failure, clear on model change. Health checks should send minimal real requests, not just TCP handshakes—but remember probes cost money too. And write routing decisions into the request log, or debugging “why did this request go there?” becomes painful later.
:::
