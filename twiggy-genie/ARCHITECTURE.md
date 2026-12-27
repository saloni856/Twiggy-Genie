# Twiggy Genie Architecture

## Current local MVP

- `apps/web`: React + TypeScript + Vite premium responsive food-ordering interface.
- `apps/api`: Express + TypeScript REST API.
- `apps/api/data`: supplied restaurant, dish and intent JSON datasets. Keep these source files unchanged unless intentionally updating the dataset.
- `apps/api/src/guardrails.ts`: deterministic dietary/allergen checks.
- `evals`: supplied intent evaluation runner.

## Current request flow

1. The web app creates a short-lived local session through `POST /api/session`.
2. Restaurant discovery reads the supplied restaurant dataset.
3. Restaurant menu and chat requests use the API's deterministic recommendation and guardrail logic.
4. Cart operations use API tool routes and require the session bearer token.
5. Order placement requires a preview confirmation ID. The backend checks expiry and cart integrity before creating an order.
6. Order tracking currently simulates status progression; it is not connected to a restaurant or delivery provider.

## Production upgrades still required

- PostgreSQL + Prisma persistence and migrations.
- Real identity/authentication and account recovery.
- Gemini/LLM structured intent extraction with schema validation.
- A standards-compliant MCP server and tool schemas.
- Payment provider integration with server-side verification/webhooks.
- Real restaurant availability, delivery quotes, maps and delivery partner integration.
- Durable order history, notifications, audit logs, rate limiting and monitoring.
- Security, accessibility, automated integration and end-to-end testing.

## Safety boundary

Dietary/allergen filtering must remain deterministic and server-side. LLM output must never override guardrail decisions. Dataset ingredient/allergen fields are not guaranteed complete; the UI must advise users to confirm critical allergen information with the restaurant.
