# Workflow and Process Diagrams

> **Project:** Islamic Lessons Mobile App (MushtemilApp)  
> **Reference:** Software Requirements Specification v1.1 (Section 15 Follow-up)

This document defines the five core operational workflows referenced at the end of the SRS:
1. Content Publishing Flow (Admin Panel -> Storage/API -> App)
2. Listener Journey Flow
3. Download and Playback Flow
4. Push Notification Flow
5. Admin Approval and Governance Flow

---

## 1. Content Publishing Flow

```mermaid
flowchart TD
    A["Admin logs in (Email + Password + Optional 2FA)"] --> B{"Select Content Type"}
    B -->|"Lesson / Audio"| C["Select or Create Category & Series"]
    B -->|"News / Announcement"| D["Write RTL-aware Rich Text + Image"]
    B -->|"Fatwa"| E["Enter Question, Answer Text & Optional Audio"]

    C --> F["Upload MP3/M4A via Signed URL (Resumable)"]
    F --> G["Auto-extract Duration (sec) & File Size (MB)"]
    G --> H["Assign Part Number (Unique within Series)"]
    H --> I{"Choose Publish State"}
    D --> I
    E --> I

    I -->|"Draft"| J["Save with status = draft (Hidden from App)"]
    I -->|"Scheduled"| K["Save status = scheduled & future published_at"]
    I -->|"Publish Now"| L["Save status = published & published_at = now()"]

    K -->|"Cron / Time Reached"| L
    L --> M["Write Entry to AuditLog"]
    L --> N{"Send Push Notification?"}
    N -->|"Yes (Default ON for Lessons)"| O["Trigger FCM Topic Push"]
    N -->|"No"| P["Available on Next App Sync / ETag Check"]
    O --> P
```

---

## 2. Listener Journey Flow

```mermaid
flowchart TD
    A["App Launch"] --> B{"First Launch?"}
    B -->|"Yes"| C["Language Selection (Amharic / Arabic / English)"]
    C --> D["In-App Notification Permission Explainer"]
    D --> E["Home Screen (Cached Catalog in under 2s)"]
    B -->|"No"| E

    E --> F["Bottom Tabs Navigation"]
    F -->|"Home"| G["Continue Listening, Pinned News, Latest Lessons, Shortcuts"]
    F -->|"Library"| H["Browse Admin Categories (up to 2 Levels) & Series"]
    F -->|"Downloads"| I["Manage Offline Audio & Storage Usage"]
    F -->|"News / Fatwa"| J["Read Announcements, Weekly Schedule & Fatwas"]
    F -->|"More"| K["Language, Light/Dark Theme, Font Size, Notification Topics, About"]

    G --> L["Tap Lesson"]
    H --> M["Open Series Detail (Ordered by Part) or Standalone List"]
    M --> L
    L --> N{"Local File Exists?"}
    N -->|"Yes"| O["Play Offline via TrackPlayer"]
    N -->|"No"| P["Stream via CDN HTTP Range Requests"]
    O --> Q["Mini-Player Visible Across All Screens"]
    P --> Q
```

---

## 3. Download and Playback Flow

```mermaid
sequenceDiagram
    actor Listener
    participant UI as Mobile UI / Store
    participant DM as Download Manager (expo-file-system)
    participant TP as TrackPlayer (Foreground Service)
    participant CDN as Cloudflare R2 / CDN

    Listener->>UI: Tap Download on Lesson
    UI->>UI: Check Wi-Fi-only Setting
    alt Wi-Fi Required & On Cellular
        UI-->>Listener: Prompt "Waiting for Wi-Fi"
    else Allowed
        UI->>DM: Start Resumable Download
        DM->>CDN: HTTP GET (with Range Resume if paused/restarted)
        CDN-->>DM: Audio Stream Chunks
        DM-->>UI: Progress Updates (0% - 100%)
        DM->>UI: Persist Local File URI
    end

    Listener->>UI: Tap Play on Lesson
    UI->>TP: Load Track (Local File if Downloaded, else CDN URL)
    TP->>UI: Restore Saved Position & Playback Speed (0.75x - 2.0x)
    TP-->>Listener: Background Audio + Lock-Screen / Notification Controls

    loop Every 5 Seconds While Playing
        TP->>UI: Save Current Position Locally
    end

    Note over TP: Handle Phone Calls, Headset Unplug, Audio Focus Loss
    TP-->>UI: Auto-pause on Interruption
```

---

## 4. Notification Flow

```mermaid
sequenceDiagram
    actor Admin
    participant Panel as Admin Web Panel
    participant API as Backend API (/v1/admin/notify)
    participant FCM as Firebase Cloud Messaging
    actor Listener as Listener Device

    Note over Listener,FCM: Listener subscribes to selected topics (lessons, news, fatwa, khutbah, announcements)

    Admin->>Panel: Publish Content or Compose Manual Alert
    Panel->>API: POST /v1/admin/notify (title, body, topic, deep_link_target)
    API->>API: Verify Admin JWT & Role + Log in AuditLog
    API->>FCM: Dispatch Topic Message with Deep Link Payload
    FCM-->>Listener: Deliver Push Notification

    Listener->>Listener: Tap Notification
    alt Target is Lesson
        Listener->>Listener: Deep Link to Series / Player Screen
    else Target is News
        Listener->>Listener: Deep Link to News Detail Screen
    else Target is Fatwa
        Listener->>Listener: Deep Link to Fatwa Detail Screen
    end
```

---

## 5. Admin Approval and Governance Flow

```mermaid
stateDiagram-v2
    [*] --> Draft: Admin creates content
    Draft --> Scheduled: Admin sets future published_at
    Draft --> Published: Admin publishes immediately
    Scheduled --> Published: Scheduled time arrives
    Published --> Unpublished: Admin unpublishes (takedown / edit)
    Unpublished --> Published: Admin re-publishes after review
    Published --> Archived: Super Admin or Sheikh Office requests removal

    note right of Published
        Visible to Mobile App only when
        status = 'published' AND published_at <= now().
        All transitions recorded in AuditLog.
    end note
