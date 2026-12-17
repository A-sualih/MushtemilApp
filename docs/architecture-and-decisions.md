# System Architecture & Resolved SRS Decisions

> **Reference:** Software Requirements Specification v1.1 (Sections 6, 7, 10, 11, 15)

## 1. Resolved Open Questions (Section 15 Defaults)

| SRS Question | Recommended Default for v1 | Rationale |
|---|---|---|
| Reuse existing admin page or build new? | **New Next.js Admin Panel** (`admin/`) | Gives full RTL rich-text editing, resumable R2 uploads, category tree management, and RBAC/audit logging. |
| Launch UI languages | **Amharic, Arabic (RTL), English** | Bundled with `i18next` and Noto fonts (`Noto Sans Ethiopic`, `Noto Naskh Arabic`) as specified in Section 9. |
| Hosting & backend provider | **Supabase (Postgres, Auth, Storage) + Cloudflare R2** | Matches Section 10 recommended stack; R2 eliminates audio egress fees for 30,000+ listeners. |
| iOS simultaneous launch? | **Android primary, iOS secondary** | Single Expo codebase supports both; launch Play Store first in Phase 6, App Store in Phase 7. |
| Initial categories & multi-category? | **9 initial categories (Section 7.3), 1 category per lesson in v1** | Matches Section 7.2 rule ("A lesson belongs to exactly one category in v1"). |
| Videos and PDFs in v1? | **Audio + text news/fatwas only in v1** | Keeps MVP focused; `FR-ADM-17` (attached PDFs) is priority `C` (Could/later). |
| Legal publisher account owner | **Sheikh / Office (written approval in Phase 0)** | Required by Section 11 before store submission. |
| Listener fatwa submission form? | **Out of scope in v1** | Section 1.2 excludes user-generated content in v1; can be added in v2. |

---

## 2. High-Level Architecture

```mermaid
flowchart LR
    subgraph Clients
        APP["Mobile App (Expo / React Native JS)"]
        ADM["Admin Web Panel (Next.js JS)"]
    end

    subgraph Backend ["Supabase + Edge / REST /v1"]
        AUTH["Supabase Auth (Admin JWT + 2FA)"]
        DB["PostgreSQL + Row Level Security"]
        FUNC["REST /v1 Endpoints & Signed Upload URLs"]
    end

    subgraph Media_Push ["Media & Messaging"]
        R2["Cloudflare R2 + CDN (HTTP Range Requests)"]
        FCM["Firebase Cloud Messaging (Topic Push)"]
    end

    APP -->|"HTTPS GET (ETag / gzip)"| FUNC
    FUNC --> DB
    APP -->|"Stream / Resumable Download"| R2
    ADM -->|"Authenticated Admin JWT"| AUTH
    ADM -->|"Admin CRUD"| FUNC
    ADM -->|"Direct Resumable Audio Upload"| R2
    FUNC -->|"Trigger Topic Push"| FCM
    FCM -->|"Push Alerts"| APP
```

---

## 3. `/v1` API Contract Summary (Section 6)

Public read endpoints return **only** records where `status = 'published'` and `published_at <= now()` (or `active = true` for categories/schedule).

### Public Read Endpoints
- `GET /v1/categories` — Active categories with `name_am`, `name_ar`, `name_en`, `parent_id`, `icon`, `sort_order`, and published item counts.
- `GET /v1/categories/{id}/content` — Sub-categories, series, and standalone lessons under category `{id}`.
- `GET /v1/series?category_id=&page=&limit=` — Paginated series list.
- `GET /v1/series/{id}/lessons` — Lessons of series `{id}` ordered by `part ASC`.
- `GET /v1/lessons/latest?limit=` — Most recently published lessons (standalone + series parts).
- `GET /v1/news?pinned=&page=&limit=` — Published, non-expired news and pinned announcements.
- `GET /v1/fatwas?category_id=&q=&page=&limit=` — Published fatwas grouped/filtered by `FatwaCategory`.
- `GET /v1/search?q=&category_id=` — Cross-content search across Amharic, Arabic (diacritic-insensitive), and Latin transliteration.
- `GET /v1/schedule` — Active weekly class schedule items.
- `GET /v1/config` — `AppConfig` (`min_version`, `maintenance_message`, `contact_info`, `privacy_url`).

### Admin Write Endpoints (JWT + `admin` / `super_admin` role required)
- `POST /v1/admin/categories` / `PATCH /v1/admin/categories/{id}` / `DELETE /v1/admin/categories/{id}`
- `POST /v1/admin/series` / `PATCH /v1/admin/series/{id}` / `DELETE /v1/admin/series/{id}`
- `POST /v1/admin/lessons` / `PATCH /v1/admin/lessons/{id}` / `DELETE /v1/admin/lessons/{id}`
- `POST /v1/admin/uploads` — Issue presigned Cloudflare R2 / Storage upload URL.
- `POST /v1/admin/news`, `POST /v1/admin/fatwas`, `POST /v1/admin/schedule`
- `POST /v1/admin/notify` — Send FCM push notification to a topic (`lessons`, `news`, `fatwa`, `khutbah`, `announcements`).
