# Twiggy Genie

Twiggy Genie is a food-discovery and ordering assistant starter application. This upgraded version includes a premium responsive React interface connected to the existing Express API and supplied restaurant/dish datasets.

## What's included

- Premium responsive dashboard with sidebar navigation
- Restaurant discovery by city and cuisine
- Restaurant menus and dish cards
- Genie chat interface connected to the deterministic local recommendation endpoint
- Dietary profile and allergen preferences
- Favorites saved in browser storage
- Cart quantity updates and order preview/confirmation
- Order history and simulated order-status progression
- Existing datasets retained: 120 restaurants, 3,000 dishes and 40 evaluation intents

## Requirements

- Node.js 20 or later
- npm

## Install

From the project root (the folder containing this `package.json`):

```bash
npm install
```

## Run locally

Open two terminals in the project root.

Terminal 1:

```bash
npm run dev:api
```

Terminal 2:

```bash
npm run dev:web
```

Open http://localhost:5173. The API health endpoint is http://localhost:3000/health.

## Optional API URL

The frontend defaults to `http://localhost:3000`. To use another API host, create `apps/web/.env` with:

```env
VITE_API_URL=http://localhost:3000
```

## Important implementation notes

This is a local MVP foundation, not a production food-delivery service. The supplied API currently stores sessions, carts, confirmations and orders in process memory; data resets when the API restarts. Order status is simulated. The chat recommendation engine is deterministic and does not yet call Gemini or another LLM. Payment processing, live delivery partner integration, persistent database storage, full user authentication, production authorization, and the standards-compliant MCP server still need to be implemented before public launch.

Allergen and dietary information in the dataset may be incomplete. Users with serious allergies must verify ingredients and cross-contact risk directly with restaurants. The application should not be used as a medical or allergy-safety guarantee.
