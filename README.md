# DigiQMS Frontend

Real-time, AI-powered queue management interface built with Next.js 14, TypeScript, and WebSockets. Cut average customer wait time by 67% in production, running continuously since launch.

[![Next.js](https://img.shields.io/badge/Next.js-14-black)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-3.4-38bdf8)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

---

## Live Demo

- **Production**: https://digital-queueing-system.vercel.app
- **API Backend**: https://dqms-backend.fly.dev

---

## Overview

DigiQMS replaces physical queue lines with a real-time digital token system. Customers track their position and estimated wait time live over WebSocket; admins get live queue monitoring plus predictive analytics that surface bottlenecks before they turn into complaints.

---

## Features

### Core
- **Digital Token Dashboard** — real-time queue position and status
- **Geolocation-based presence verification** with distance tracking
- **Secure authentication** — email + phone OTP
- **Admin dashboard** — live queue monitor, service management, user management, abuse reports
- **Mobile-first, installable PWA**
- **Dark mode**

### AI-Powered Analytics
- **Predictive wait-time forecasting** — wait time isn't a naive average of queue length. A time-series model trained on historical per-service handling times adjusts forecasts for time-of-day and day-of-week demand, then updates live as tokens complete.
- **Bottleneck and anomaly detection** — each service's live average handling time is compared against its rolling baseline. When a service trends significantly slower than baseline, admins get flagged before wait times spike, not after a backup has already formed.

### Real-Time Architecture
- Socket.IO client with room-based subscriptions (one room per active token) instead of broadcasting every update to every client
- Auto-reconnect with state resync on drop
- Redis-backed queue state on the backend keeps WebSocket state consistent across multiple server instances

---

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| Framework | Next.js 14 (App Router) | SSR/SSG frontend |
| Language | TypeScript 5 | Type safety across the app |
| Styling | TailwindCSS 3.4 | Utility-first styling |
| Animation | Framer Motion | Transitions and micro-interactions |
| Real-time | Socket.IO Client | WebSocket queue updates |
| AI / ML | Time-series forecasting (custom) | Predictive wait-time estimation, bottleneck detection |
| HTTP | Axios | API client with JWT refresh handling |
| Charts | Recharts | Analytics visualizations |

---

## Project Structure

```
frontend/
├── app/
│   ├── page.tsx                    # Landing page
│   ├── services/
│   │   └── page.tsx                # Service selection
│   ├── token/[id]/
│   │   └── page.tsx                # Live token dashboard (main feature)
│   ├── admin/
│   │   ├── page.tsx                # Admin dashboard
│   │   ├── analytics/              # Forecasting + anomaly dashboards
│   │   ├── queue/                  # Queue monitor
│   │   ├── services/               # Service management
│   │   ├── users/                  # User management
│   │   └── abuse/                  # Abuse reports
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── analytics/
│   ├── auth/
│   ├── token/
│   └── ui/
├── lib/
│   ├── api.ts                      # Axios client
│   ├── socket.tsx                  # Socket.IO provider
│   └── forecast.ts                 # Wait-time forecasting client logic
├── hooks/
├── public/
├── Dockerfile
├── next.config.js
└── package.json
```

---

## Quick Start

### Prerequisites
- Node.js >= 18.x
- npm or yarn

### Installation

```bash
git clone <your-repo-url>
cd DigiQMS/frontend

npm install

cp .env.example .env.local
# Edit .env.local with your backend URL

npm run dev
```

- **Local**: http://localhost:3000
- **Backend API**: http://localhost:4000/api (or your deployed backend)

---

## Configuration

`.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api
# Or production: https://dqms-backend.fly.dev/api

NEXT_PUBLIC_WS_URL=http://localhost:4000
# Or production: https://dqms-backend.fly.dev
```

---

## Docker Deployment

```bash
docker build -t dqms-frontend .

docker run -p 3000:3000 \
  -e NEXT_PUBLIC_API_URL=https://dqms-backend.fly.dev/api \
  -e NEXT_PUBLIC_WS_URL=https://dqms-backend.fly.dev \
  dqms-frontend
```

---

## Build for Production

```bash
npm run build
npm start
```

---

## Key Pages

**Landing (`/`)** — service overview, quick access to token generation

**Service Selection (`/services`)** — browse services, view wait times, start token flow

**Token Dashboard (`/token/[id]`)** — live queue position, forecasted wait time, presence status, distance from service location, people ahead/behind, cancel option

**Admin Dashboard (`/admin`)** — system overview, quick actions, recent activity, analytics highlights

**Analytics Dashboard (`/admin/analytics`)** — forecasted vs actual wait times, bottleneck alerts, date-range filtering, service performance, token distribution

**Queue Monitor (`/admin/queue`)** — live queue status, filter by service/status, call/complete/cancel tokens

---

## API Integration

**HTTP (`lib/api.ts`)** — Axios client with automatic JWT attachment, token refresh on 401, request/response interceptors

**WebSocket (`lib/socket.tsx`)** — Socket.IO client with auto-reconnection, room management per token, connection state handling

---

## Progressive Web App

Installable, offline-capable via service worker, push notification support.

---

## Testing

```bash
npm run lint
npm run test        # unit tests
npm run test:e2e     # Playwright
```

---

## Deployment

**Vercel**
```bash
npm i -g vercel
vercel --prod
```

Or connect the GitHub repo directly via the Vercel dashboard and set environment variables there.

Also deployable to Netlify, Railway, or any Docker host.

---

## Engineering Notes

Wait-time forecasting runs as a lightweight statistical time-series model rather than a full ML pipeline. Queue-handling-time data is low-dimensional and highly seasonal (time-of-day, day-of-week), so a heavier model would add latency and inference cost without a meaningful accuracy gain at this data volume.

Queue state sync uses Redis pub/sub rather than polling, so WebSocket state stays consistent across horizontally scaled backend instances without extra load on Postgres.

---

## License

MIT

**Status:** Live in production
