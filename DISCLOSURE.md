# Project Disclosure & Transparency Notice

**Project:** TripPilot AI — Intelligent AI Travel Agent  
**Repository:** https://github.com/naveen22yadav/trippilot-ai  
**Hackathon Theme:** *Think, Don't Just Ask*

---

## 1. AI Tool & Development Disclosure

This project was developed with assistance from **Google Antigravity** (AI coding assistant) for:
- Full-stack architecture scaffolding and code generation (`client/` React + Vite + Tailwind frontend, `server/` Node.js + Express + Mongoose backend).
- UI/UX design system refinement (editorial warm stone, charcoal, forest-pine, and terracotta theme).
- Automated API smoke tests, browser QA checks, and documentation drafting.

Project concept, requirements, testing feedback, GitHub publication, and final hackathon submission review were directed and verified by the repository owner (`naveen22yadav`).

---

## 2. Demo Mode, Simulated Data & Live API Disclosure

TripPilot AI supports both **live external integrations** (when API keys are supplied in `server/.env`) and a **transparent Demo Mode** (when external credentials are absent):

| Capability | Live Integration (when configured) | Demo Mode Fallback (default out of the box) |
| :--- | :--- | :--- |
| **Database** | MongoDB via Mongoose (`MONGODB_URI`) | Local JSON persistence (`server/data/demo-db.json`) |
| **AI Agent** | Gemini API (`GEMINI_API_KEY`) or OpenAI-compatible API (`OPENAI_API_KEY`) | Deterministic rule-based agent (`demo-rule-agent`) wired to backend calculation tools |
| **Weather** | OpenWeatherMap 5-day forecast (`WEATHER_API_KEY`) | Simulated seasonal temperature & rain-chance profiles |
| **Maps** | Optional Mapbox tiles (`VITE_MAPBOX_TOKEN`) | Free OpenStreetMap tiles rendered via Leaflet |
| **Pricing & Budgets** | Estimate-based INR calculator | Clearly labelled INR **demo estimates** (never presented as live fares or quotes) |
| **Routing & Distances** | Coordinate-based estimates | Haversine great-circle distance & average-speed time estimates (not live traffic) |

Every simulated price, weather alert, and rule-based response is explicitly labelled inside the UI (`Demo environment` banner, `Demo estimate (INR)` tags, and `(Est.)` weather badges).

---

## 3. Third-Party Libraries & Media Attribution

- **Frontend:** React, React Router, Vite, Tailwind CSS, Lucide React, Recharts, Leaflet
- **Backend:** Node.js, Express, Mongoose, Zod, `bcryptjs`, `jsonwebtoken`, `dotenv`, `cors`
- **Map Tiles:** OpenStreetMap contributors (© OpenStreetMap)
- **Destination Photography:** Curated Unsplash photography (`images.unsplash.com` / `plus.unsplash.com`)
- **Typography:** Inter and Newsreader via Google Fonts

---

## 4. Security & Privacy Disclosure

- Passwords are hashed using `bcryptjs` and never stored or returned in plaintext.
- API keys (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `WEATHER_API_KEY`, `MONGODB_URI`, `JWT_SECRET`) are read strictly on the backend and excluded from version control via `.gitignore`.
- No real payment processing, live booking transactions, or personal third-party travel data are collected or stored.
- Pre-seeded demo credentials (`demo@trippilot.ai` / `Demo@1234`) exist solely for hackathon evaluation.

---

## 5. Known Limitations

- Budget figures, transport costs, and hotel rates are **planning estimates in INR** — always confirm live availability and pricing before booking.
- Local demo persistence stores data in `server/data/demo-db.json` (git-ignored) and resets if that file is deleted.
- The interactive map uses Haversine straight-line distances rather than turn-by-turn road routing.
