# TripPilot AI — Intelligent AI Travel Agent

> **"Don't just plan your trip. Let AI manage it."**

Built for the hackathon theme **Think, Don't Just Ask**, **TripPilot AI** is a full-stack, action-oriented AI travel planning application. Rather than behaving like a generic chatbot, it reasons over user constraints, calculates structured INR budgets, detects weather/budget conflicts, generates practical day-by-day itineraries, plots interactive maps, and prepares **approval-gated proposals** before mutating any saved plan.

---

## Features

- **Landing Page**: Clean editorial travel-product design system (warm stone neutrals, charcoal ink, deep forest-pine accents, terracotta alerts, Newsreader serif + Inter UI typography), live destination catalog, workflow overview, capabilities, and instant Demo entry.
- **Smart Trip Creation**: Full form validation, automatic trip duration calculation, live INR budget preview, interests, style, transport & accommodation preferences.
- **AI Destination Recommendation**: Ranks destinations by budget fit, season, duration, and activity overlap with match scores and reasoning.
- **AI Itinerary Generator**: Day-wise Morning/Afternoon/Evening timeline with weather badges, edit/add/remove activity modals, single-day regeneration, and full itinerary regeneration.
- **Smart Budget Planner**: Tracks Transportation, Accommodation, Food, Activities, Miscellaneous, and an 8% Emergency Reserve with Recharts Donut & Bar visualizations.
- **Budget Rescue Mode** *(Differentiator A)*: Detects over-budget plans, highlights expensive categories, and proposes affordable transport/hotel/activity swaps with exact INR savings.
- **What-If Travel Planning** *(Differentiator B)*: Simulate changing trip days, transport mode, budget cap, travel style, or destination and preview full cost deltas before approving.
- **Dynamic Travel Assistant & Smart Plan Adjustment** *(Differentiator C)*: Conversational AI agent wired to real backend tools (rain indoor swaps, Budget Rescue, transport switches, day extensions, Haversine hotel proximity lookup) with structured approval cards.
- **Interactive Travel Map**: Real **Leaflet** map (OpenStreetMap tiles out-of-the-box, optional Mapbox token) showing hotel & attraction markers, route polylines, popups, and Haversine distances/times.
- **Smart Packing Assistant**: Context-aware checkable packing list driven by destination, weather, duration, and activities, with custom items and persistence.
- **Authentication & Dashboard**: Secure bcrypt password hashing + JWT auth, user profile preferences, protected dashboard routes, trip history/status filters, and delete confirmations.

---

## Project Architecture

```text
trippilot-ai/
  client/                    # React + Vite + Tailwind CSS + React Router + Recharts + Leaflet
    src/
      components/            # Navbar, Footer, Logo, DemoBanner, Modal (<dialog>), ProposalCard, Toast
      context/               # AuthContext, ToastContext
      layouts/               # MainLayout
      pages/                 # Landing, Auth, Recommend, CreateTrip, Dashboard, Profile, TripWorkspace
        workspace/           # ItineraryTab, BudgetTab, MapTab, AssistantTab, AdjustTab, PackingTab
      services/              # api.js (centralized REST client)
      utils/                 # INR formatting, date math, safe markdown renderer
    .env.example
  server/                    # Node.js + Express + Mongoose + Zod + bcryptjs + JWT
    config/                  # env.js, db.js
    controllers/             # authController, tripController, aiController, packingController
    data/                    # destinations.js (curated destinations + coordinates + hotels + indoor flags)
    middleware/              # auth.js, validate.js, errorHandler.js
    models/                  # User, Trip, Conversation, PackingList (Mongoose schemas)
    routes/                  # authRoutes, tripRoutes, aiRoutes, packingRoutes
    scripts/                 # smoke-test.js
    services/                # aiService (Gemini/OpenAI/demo-agent), weatherService, storageService
    utils/                   # budgetEngine, itineraryEngine, packingEngine, crypto, haversine, inMemoryStore
    .env.example
    server.js
  .gitignore
  DISCLOSURE.md
  README.md
```

---

## Getting Started

### Prerequisites
- Node.js **18+** (tested on Node 24)
- npm **9+**
- Optional: MongoDB Atlas / local MongoDB, Gemini API key (or OpenAI-compatible key), OpenWeatherMap API key, Mapbox token.

### 1. Install Dependencies

```bash
cd trippilot-ai/server
npm install

cd ../client
npm install
```

### 2. Configure Environment Variables

Copy the example env files:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

All external credentials are **optional**. If left blank, TripPilot AI automatically runs in a clearly labelled **Demo Mode** using realistic estimates and local JSON persistence (`server/data/demo-db.json`).

Key `server/.env` variables:
- `PORT=5000`
- `JWT_SECRET=<your-long-random-secret>`
- `MONGODB_URI=` *(optional — connects Mongoose when provided)*
- `AI_PROVIDER=gemini` *(`gemini` or `openai`)*
- `GEMINI_API_KEY=` *(optional — modular live LLM)*
- `OPENAI_API_KEY=` *(optional — used when `AI_PROVIDER=openai`)*
- `WEATHER_API_KEY=` *(optional — OpenWeatherMap 5-day forecast)*

Key `client/.env` variables:
- `VITE_API_BASE_URL=/api`
- `VITE_MAPBOX_TOKEN=` *(optional — defaults to free OpenStreetMap tiles via Leaflet)*

> **Security:** API keys are read strictly on the backend and never exposed to client bundles.

### 3. Run Backend & Frontend

**Terminal 1 (Backend — port 5000):**
```bash
cd trippilot-ai/server
npm run dev
```

**Terminal 2 (Frontend — port 5173):**
```bash
cd trippilot-ai/client
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## Demo Mode Instructions

Out of the box (without any API keys or MongoDB running):
1. Click **Explore Live Demo →** on the landing page (or **Try Demo Account** on `/auth`).
2. Pre-seeded credentials (bcrypt-hashed): `demo@trippilot.ai` / `Demo@1234`.
3. Two realistic trips are preloaded:
   - **Royal Jaipur Escape** (Upcoming, intentionally over budget + Day 2 rain alert so you can immediately demo **Budget Rescue Mode** and **Smart Plan Adjustment**!).
   - **Coastal Goa Getaway** (Completed, demonstrating Travel History & packed checklist).
4. Data persists locally in `server/data/demo-db.json` across restarts.
5. Every simulated price, weather forecast, and AI response is explicitly labelled as an **estimate / demo mode** — never presented as live data.

---

## REST API Documentation

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | No | Server health & active capability flags |
| `POST` | `/auth/signup` | No | Register user (bcrypt hash + JWT) |
| `POST` | `/auth/login` | No | Authenticate user |
| `POST` | `/auth/demo` | No | Sign into pre-seeded Demo Account |
| `GET` | `/auth/profile` | Bearer | Get current user profile |
| `PUT` | `/auth/profile` | Bearer | Update user profile & preferences |
| `GET` | `/trips/catalog/destinations` | No | Popular destinations catalog |
| `POST` | `/trips/budget/calculate` | No | Calculate INR budget breakdown & alerts |
| `GET` | `/trips` | Bearer | List user trips + summary metrics |
| `POST` | `/trips` | Bearer | Create trip + generate itinerary & packing list |
| `GET` | `/trips/:id` | Bearer | Get full trip + map route segments |
| `PUT` | `/trips/:id` | Bearer | Update trip/itinerary (recalculates budget) |
| `DELETE` | `/trips/:id` | Bearer | Delete trip + linked chat & packing list |
| `POST` | `/trips/:id/regenerate` | Bearer | Regenerate entire itinerary or single `{ day }` |
| `POST` | `/ai/recommend` | No | AI destination recommendations |
| `GET` | `/ai/chat/:tripId` | Bearer | Get persisted assistant conversation |
| `POST` | `/ai/chat/:tripId` | Bearer | Send message to context-aware agent |
| `POST` | `/ai/adjust/:tripId` | Bearer | Generate `weather`, `budget-rescue`, or `what-if` proposal |
| `POST` | `/ai/apply/:tripId` | Bearer | Approve & apply validated proposal patch |
| `GET` | `/packing/:tripId` | Bearer | Get or auto-generate packing checklist |
| `POST` | `/packing/:tripId/regenerate` | Bearer | Regenerate checklist for latest itinerary |
| `PUT` | `/packing/:tripId` | Bearer | Persist check/uncheck & custom items |

---

## Testing Checklist

- [ ] Run backend smoke test: `cd server && npm test`
- [ ] Run frontend production build: `cd client && npm run build`
- [ ] Open landing page, verify navigation links, hero CTAs, and destination cards.
- [ ] Try **AI Destination Finder** (`/recommend`), select a destination, verify `/plan` pre-fills.
- [ ] Create a new trip on `/plan` with validation checks (return date before departure shows error).
- [ ] Open **Royal Jaipur Escape** workspace:
  - [ ] Edit, add, remove an activity on **Itinerary** tab & verify budget updates.
  - [ ] Check **Budget** tab charts (Donut + Bar) & run **Budget Rescue Mode**.
  - [ ] Inspect **Map** tab markers, popups, day filter & route distances.
  - [ ] Send *"What if it rains tomorrow?"* and *"Can I reduce my budget?"* in **AI Assistant**, approve proposal card.
  - [ ] Test **What-If Simulator** on **Smart Adjust** tab (change days / transport / destination).
  - [ ] Check/uncheck & add custom item on **Packing** tab, reload to confirm persistence.
- [ ] Test **Auth** (Sign Up, Login, Logout, Profile edit, protected route redirect).

---

## Deployment Instructions

1. **Database**: Create a free MongoDB Atlas cluster and copy the connection string into `MONGODB_URI`.
2. **Backend (Render / Railway / Fly.io)**:
   - Root directory: `server`
   - Build command: `npm install`
   - Start command: `npm start`
   - Set environment variables: `PORT`, `JWT_SECRET`, `MONGODB_URI`, `AI_PROVIDER`, `GEMINI_API_KEY`, `WEATHER_API_KEY`.
3. **Frontend (Vercel / Netlify)**:
   - Root directory: `client`
   - Build command: `npm run build`
   - Output directory: `dist`
   - Set `VITE_API_BASE_URL` to your deployed backend URL (e.g. `https://trippilot-api.onrender.com/api`).
   - Add SPA rewrite fallback (`/* -> /index.html`).

---

## Disclosure & Transparency

See [DISCLOSURE.md](./DISCLOSURE.md) for the full hackathon disclosure covering AI-assisted development, Demo Mode vs. live API behavior, INR estimate disclaimers, third-party attributions, security practices, and known limitations.
