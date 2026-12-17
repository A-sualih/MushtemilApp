# MushtemilApp — Islamic Lessons Platform

Implementation workspace for the **Islamic Lessons Mobile App (SRS v1.1)**.

## Repository Structure

- [`docs/workflows.md`](docs/workflows.md) — Workflow and process diagrams (Content Publishing, Listener Journey, Download & Playback, Push Notifications, Admin Approval).
- [`docs/architecture-and-decisions.md`](docs/architecture-and-decisions.md) — Resolved SRS Section 15 decisions, architecture diagram, and `/v1` API contract.
- [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) — PostgreSQL schema for all 11 SRS entities, triggers, unique part constraints, and Row Level Security (RLS) policies.
- [`supabase/seed.sql`](supabase/seed.sql) — Initial 9 lesson categories (Section 7.3), fatwa categories, and `app_config`.
- [`mobile/`](mobile/) — React Native mobile app (Expo Router, JavaScript ES6+, `react-native-track-player`, `expo-file-system`, TanStack Query, Zustand, i18n for Amharic/Arabic RTL/English).
- [`admin/`](admin/) — Next.js Admin Web Panel (JavaScript) for managing categories, series, audio uploads, news, fatwas, and FCM notifications.

## Prerequisites

1. **Node.js (LTS 20+)** and **npm** (not currently installed in this environment; install from [nodejs.org](https://nodejs.org/) or `winget install OpenJS.NodeJS.LTS`).
2. **Git** (`winget install Git.Git`).
3. **Supabase CLI** (for local DB / migrations) and **EAS CLI** (`npm install -g eas-cli`) for Expo native dev builds (`react-native-track-player` requires a native dev build, not Expo Go).

## Quick Start

### 1. Database (Supabase)
Apply [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) and [`supabase/seed.sql`](supabase/seed.sql) in your Supabase project SQL Editor or via Supabase CLI.

### 2. Mobile App (`mobile/`)
```bash
cd mobile
cp .env.example .env
npm install
npx expo prebuild
npx expo run:android
```

### 3. Admin Panel (`admin/`)
```bash
cd admin
cp .env.example .env.local
npm install
npm run dev
```
The admin panel runs on `http://localhost:3001`.
