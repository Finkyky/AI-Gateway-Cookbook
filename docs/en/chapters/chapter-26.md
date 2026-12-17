---
title: "Chapter 26: Compliance, Law, and Ethics"
seoTitle: "Model service permissions and data handling"
description: "List the permissions, contract terms and data flows to review before integrating a model service or offering it to customers."
---

# Chapter 26: Compliance, Law, and Ethics

A technical book that stops here without touching compliance is incomplete.

A capable gateway can help a company manage its own many API keys—or be used to share accounts, resell quota, and bypass provider risk controls. Technology does not pick sides for you, but both writers and product builders need to know where the line is.

<DemoFrame src="/demos/compliance-check.html" title="Interactive demo · Chapter 26" height="620px" />

## First, where did your credentials come from?

Legitimate sources are few: API keys and subscription accounts registered and paid for by you or your organization; resale, agency, or enterprise agreements explicitly permitted by the provider; authorized channels.

Not legitimate: shared accounts, stolen credentials, mass registration bypassing verification, fake identities claiming free credit. This is not moralizing—when it blows up, the account ban, investigation, and contract breach are yours to carry.

## Read the provider terms properly

Many provider terms explicitly say:

- You may not resell personal subscriptions or API allowances to third parties.
- You may not share one subscription account among many users or circumvent usage limits.
- You may not bypass geographic restrictions or automate around risk controls.

Sub2API's README carries a prominent warning: using the project may violate Anthropic and other upstream terms of service, with all risk borne by the user; it also states no commercial authorization has been granted. When using it to teach account-pool scheduling, include that warning too.

## Public generative-AI services come with regulatory duties

Rules differ by region, but common themes: filing or licensing for public generative-AI services; content safety moderation and handling of illegal content; real-name verification; log retention, data localization, and cross-border transfer limits; algorithm/model filing and security assessments. Run it past legal before launch, not after.

## Data protection

In the EU, GDPR: lawful basis, minimization, right to erasure, transfer mechanisms, data-subject rights. In China, PIPL: notice and consent, minimum necessity, cross-border rules, impact assessments.

Concrete gateway actions: redact logs, set retention limits, support deletion requests, isolate tenants, encrypt transport and storage, sign data-processing agreements with providers.

## Content safety and minors

Input/output moderation, prohibited text and image detection, reporting and handling flows. Products involving minors also need age limits, content classification, and guardian controls. Guardrails reduce risk but do not cover everything; high-risk scenarios keep human review.

## Key-pool red lines, put plainly

| Acceptable | Risky / possibly violating |
| --- | --- |
| A company's own multiple API keys for failover and load balancing | Sharing or stealing others' accounts and credentials |
| Officially authorized resale/distribution | Bypassing provider risk controls, geoblocks, or verification |
| Compliant, authorized subscription-to-API access | Undisclosed account pooling/resale violating ToS |
| Audited, rate-limited, abuse-protected systems | Using pools for farming, arbitrage, or attacks |

## Pre-launch compliance self-check

- [ ] Every upstream key/account traces to an authorization record
- [ ] Provider terms read and followed
- [ ] Required filing/license/real-name done for public service
- [ ] Privacy policy, user agreement, refund/invoice rules ready
- [ ] Moderation, reporting, and handling in place
- [ ] Log redaction, retention, cross-border assessment done
- [ ] No shared credentials or risk-control bypass in pools
- [ ] Legal or compliance review recorded

## Two questions

1. Which three compliance obligations might apply to a public generative-AI service in your region?
2. If your company wants to “pool” provider subscription accounts, what would you ask from technical and legal perspectives?

::: details One layer deeper: contract clauses people skip

In customer contracts, state whether data is used for training, how long logs are kept, who is liable for incidents, and what the SLA pays out. In enterprise agreements with providers, confirm whether resale or multi-tenancy is covered, whether sub-accounts are allowed, and whether cross-border transfer is permitted. Nobody reads these clauses when things are calm—but each one can save or sink you when something goes wrong.
:::
