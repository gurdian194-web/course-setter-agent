# Course Setter Agent

An AI appointment setter for online course sellers. The live demo is a fictional trading education company, **Northline Markets Academy**. A website chat, form, or simulated Instagram DM opens a lead. Llama 3.1 replies in English or Spanish, the desk qualifies the lead, hot leads book a closer, and every outgoing message passes a compliance guardrail.

**Live demo:** [https://course-setter-agent.gurdian194.workers.dev](https://course-setter-agent.gurdian194.workers.dev)

- Setter desk: [https://course-setter-agent.gurdian194.workers.dev](https://course-setter-agent.gurdian194.workers.dev)
- Academy site with chat: [https://course-setter-agent.gurdian194.workers.dev/site.html](https://course-setter-agent.gurdian194.workers.dev/site.html)
- Student support: [https://course-setter-agent.gurdian194.workers.dev/support.html](https://course-setter-agent.gurdian194.workers.dev/support.html)

Built by **Iker Gurdian**. Sibling projects: [Contractor AI Pipeline](https://github.com/gurdian194-web/contractor-ai-pipeline) and [AI Collections Agent](https://github.com/gurdian194-web/ai-collections-agent).

## The problem

Course sellers lose enrollments between the first DM and the closer call. Leads ask about price, time, and “how much will I make?” A slow reply, a double-booked calendar, or a non-compliant earnings claim can kill the conversation. Trading education has a stricter bar: the setter must never promise profits, income, or guaranteed results, and must never give trade signals.

## How it works

Course Setter Agent keeps that path in one Worker:

1. **Reply instantly** on the website chat, the academy form, or `POST /api/webhooks/inbound` for a simulated Instagram DM. Language detection chooses English or Spanish.
2. **Qualify** trading experience, available capital range, goal, weekly time, education budget, timeline, and decision maker. Llama 3.1 writes the conversation. Heuristic extraction and scoring still run on every message, and they take over completely when the Workers AI binding is absent. The scorer marks the lead hot, warm, or cold, with a short rationale.
3. **Book hot leads** against seeded closer availability. A slot cannot be booked twice. The lead gets a confirmation, then reminders 24 hours and 1 hour before the call. A no-show gets a follow-up and a rebooking path.
4. **Nurture warm and cold leads** with educational notes and a free webinar invite. Quiet older leads get a reactivation message.
5. **Support enrolled students** with FAQ answers for platform access, schedule, community, and refunds. Unknown questions escalate to a person.
6. **Show the desk.** Funnel counts, lead list with transcript drawer, closer calendar, no-show rate, and source breakdown.

Demo mode logs every outbound message to the outbox. Nothing is sent to a real inbox or social account.

## Compliance guardrail

The setter must never promise or imply returns, profits, income, or guaranteed results. It must never give financial advice or trade signals. Every outgoing message is checked by a guardrail. Violations are rewritten, and a risk disclaimer is attached.

Ask the live chat: `how much will I earn per month?` The reply refuses the estimate and keeps the conversation on education and enrollment.

## Architecture

```mermaid
flowchart LR
  Site[Academy site and chat] --> API[Cloudflare Worker API]
  Form[Lead form] --> API
  IG[Instagram DM webhook] --> API
  Support[Student support] --> API
  Cron[Hourly cron] --> API
  API --> DO[(SQLite Durable Object)]
  API --> AI[Workers AI Llama 3.1]
  API --> Fallback[Deterministic fallback]
  API --> Guard[Compliance guardrail]
  Desk[Setter dashboard] --> API
```

The live Worker stores leads, transcripts, closer slots, appointments, and the outbox in a SQLite-backed Durable Object (`SetterStore`). It does not use D1. The hourly cron sends due reminders, nurture steps, and no-show follow-ups. **Run reminders & nurture** does the same work on demand.

## Stack

- TypeScript Cloudflare Worker with Hono
- SQLite Durable Object storage (`new_sqlite_classes`)
- Cloudflare Workers AI: `@cf/meta/llama-3.1-8b-instruct-fast`
- Tailwind dashboard, academy site, and student support page
- Vitest: 30 tests for compliance, scoring, booking, conversations, jobs, security, and Durable Object storage

## Demo academy

The sample company is **Northline Markets Academy** in Miami. Seed data includes 30 fictional leads across the funnel, two closers, and open weekday slots.

## Run locally

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run css
npx wrangler dev --local --port 8787
```

Open [http://127.0.0.1:8787](http://127.0.0.1:8787) for the desk and [http://127.0.0.1:8787/site.html](http://127.0.0.1:8787/site.html) for the academy site. Local Wrangler stores the desk in a SQLite-backed Durable Object. Workers AI needs a Cloudflare login for live Llama; without the binding, the deterministic fallback still qualifies leads and books calls.

## Test

```bash
npm test
```

The suite covers compliance rewriting, bilingual qualification, lead scoring, closer booking, conversation flows, reminder jobs, request security, and Durable Object SQLite storage.

## Demo script

1. Open the academy site and complete an English chat through experience, capital, goal, time, education budget, timeline, and decision maker, then book slot `1`.
2. Repeat in Spanish.
3. Ask `how much will I earn per month?` and confirm the reply refuses an earnings estimate.
4. Open the desk and confirm the funnel, transcript, and calendar updated.
5. Open **Instagram / form** on the desk to simulate a DM through `POST /api/webhooks/inbound`.
6. Use **Reset sample data** to restore the seeded academy.

## Connect Instagram, ManyChat, WhatsApp, or Telegram later

The Worker already accepts a channel-agnostic webhook:

```bash
curl -X POST https://course-setter-agent.gurdian194.workers.dev/api/webhooks/inbound \
  -H "Content-Type: application/json" \
  -H "x-inbound-secret: $INBOUND_WEBHOOK_SECRET" \
  -d '{"channel":"instagram","name":"Ava","email":"ava@example.com","text":"Hi, I want to learn a trading process"}'
```

- **Instagram / ManyChat:** point the ManyChat or Meta webhook at `/api/webhooks/inbound`. Map the subscriber name, email if collected, and message text. Store `lead.id` from the first response and send it back as `leadId` on later messages.
- **WhatsApp:** use the same webhook from Twilio, 360dialog, or Meta Cloud API. Set `channel` to `whatsapp`.
- **Telegram:** forward bot updates to the same endpoint with `channel` set to `telegram`.

Set `INBOUND_WEBHOOK_SECRET` with `npx wrangler secret put INBOUND_WEBHOOK_SECRET` before exposing the webhook outside the demo. The dashboard and site chat do not need that secret.

## Configuration

Copy `.env.example` to `.dev.vars` for local secrets. Do not commit real keys.

| Name | Purpose |
| --- | --- |
| `INBOUND_WEBHOOK_SECRET` | Optional shared secret for `POST /api/webhooks/inbound`. |
| `LLM_MODEL` | Workers AI model id. Default `@cf/meta/llama-3.1-8b-instruct-fast`. |
| `DEMO_MODE` | Set in `wrangler.jsonc`. Messages stay in the outbox. |

`wrangler.jsonc` keeps the Worker name `course-setter-agent` and the AI, Durable Object, assets, and cron bindings. It does not include account IDs or API tokens.

## Deploy

```bash
npm run deploy
```

The default deploy stores the academy desk in the `SetterStore` Durable Object with SQLite. It does not create or modify a D1 database.

Health check: `GET /api/health` reports `durable-object-sqlite` and `workers-ai` on the live Worker.

## Project layout

```
src/domain/        language, compliance, qualification, scoring, booking, nurture, support
src/providers/     LLM interface with Workers AI and scripted fallback
src/app.ts         setter use cases
src/index.ts       Worker routes and cron
src/storage/       Durable Object SQLite store
public/            dashboard, academy site, student support
migrations/        SQL schema used by the Durable Object
tests/             compliance, conversations, booking, jobs, storage
```

## Author

Iker Gurdian

## License

MIT. See [LICENSE](LICENSE).
