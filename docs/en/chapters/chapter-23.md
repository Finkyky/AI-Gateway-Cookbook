---
title: "Chapter 23: Operations Console and User Systems"
seoTitle: "Operating a gateway: users, orders and balances"
description: "Follow an account from setup to payment, then reconcile order status and account balance when a notification arrives twice."
---

# Chapter 23: Operations Console and User Systems

For users, the console is only a few things: sign up, get a token, top up, check usage, and find help when something breaks. If those feel painful, strong tech will not retain anyone.

<DemoFrame src="/demos/ops-console.html" title="Interactive demo · Chapter 23" height="620px" />

## From signup to login

Email/username plus verification code or password is the baseline; third-party OAuth depends on audience—GitHub, Gitee, Feishu, WeChat. The admin console should support OIDC/OAuth and 2FA/Passkey. Login endpoints need rate limits, captcha/Turnstile, session expiry, and login audit—admin credential stuffing is not rare.

## Self-service tokens

Users create, name, view prefixes, set expiry, and restrict models themselves; show plaintext only once; support one-click disable and rotation. Tokens bind to a group, which decides available models, channels, and pricing.

## Redemption codes, plans, subscriptions

Redemption codes fit campaigns and distribution: value/multiplier, expiry, usage limits—double redemption is the classic bug. Plans are periodic allowances (tokens or money per month), renewing or downgrading at expiry. Subscriptions add auto-renew, pause, and upgrade.

Record every redemption, plan, and subscription transaction; support and finance will ask.

## Payments, exchange rates, invoices

Common channels: EasyPay, Alipay, WeChat, Stripe (Sub2API ships built-in payment). For custom currencies, store exchange-rate snapshots or reconciliation turns into an argument. Order states at least: pending → paid → credited / refunded / closed; payment callbacks need signature verification and idempotency. Invoices and tax info follow local rules.

## Check-ins, invites, levels, points: retain users without retaining holes

These boost retention but rewards must be idempotent against farming. Make the conversion between points and real value explicit and auditable; protect invites with device/IP/behavior checks; never create arbitrage opportunities alongside key pools.

## Tickets, notifications, announcements

Ticket flow: user submits → admin replies → status moves (open/in progress/resolved). Notifications via in-app, email, or webhooks for low balance, invalid keys, plan expiry. Announcements cover maintenance, model changes, and price updates, ideally with scheduling.

## What operations should watch

New/active users, retention, top-up conversion, ARPU; model usage ranking, channel cost ranking, failure rate; anomaly detection like sudden user consumption, multiple accounts per IP, payment failure spikes. Reports should export for month-end reconciliation with finance.

## Put compliance on the surface

Terms of service and privacy policy; upstream ToS disclosure (especially subscription/key-pool risks); real-name/filing requirements by region and business; refund and invoice policies; content safety and abuse reporting entry; log retention and deletion. Put these in the product UI—more useful than hiding them on page 80 of the docs.

## Three questions

1. Design an orders table supporting callback idempotency and refunds.
2. What security holes are most common in redemption-code systems?
3. Which three metrics best reflect business health?

::: details One layer deeper: idempotent payment callbacks

Payment providers resend callbacks, and networks flap. Use the order number as the unique key; allow state only to move from pending to paid; duplicate callbacks return success without adding credit again. Put crediting and ledger writing in one transaction, or use an outbox pattern for eventual consistency. Refunds need their own state and ledger—do not just edit the balance.
:::
