# SyncLift App Screen Map

## Purpose
This document is the living route and screen inventory for the mobile app.

Use it to:
- understand which screens already exist
- identify missing screens before implementation
- drive UI mockups and design reviews
- keep route naming and navigation structure consistent over time

This should evolve as the product evolves. It is intentionally broader than the current implementation.

## Visual Map

### High-level app structure
```mermaid
flowchart TD
  A[App Entry] --> B{Authenticated?}
  B -- No --> C[Auth Stack]
  B -- Yes --> D[Member Tabs]
  D --> E[This Week]
  D --> F[History]
  D --> G[Leaderboard]
  D --> H[Profile]
  H --> I{Admin?}
  I -- Yes --> J[Admin Stack]
  I -- No --> K[Member Account Screens]
  J --> L[Admin Workouts]
  J --> M[OCR Review Queue]
  J --> N[Exercise Library]
  J --> O[Import Runs]
```

### Target route clusters
```mermaid
flowchart LR
  subgraph Auth
    A1[Sign In]
    A2[Verify]
    A3[Complete Profile]
    A4[Avatar Upload]
    A5[Welcome]
  end

  subgraph Member
    M1[This Week]
    M2[Workout Detail]
    M3[Submit Result]
    M4[History]
    M5[Leaderboard Overview]
    M6[Weekly Leaderboard]
    M7[Monthly Leaderboard]
    M8[Profile]
    M9[Edit Profile]
    M10[Preferences]
    M11[Story Screenshot Uploads]
  end

  subgraph Admin
    D1[Admin Workouts]
    D2[Create/Edit Workout]
    D3[OCR Review Queue]
    D4[OCR Draft Detail]
    D5[Exercise Mapping Review]
    D6[Exercise Library]
    D7[Import Runs]
    D8[Members]
  end

  A3 --> M1
  A4 --> M8
  M1 --> M2
  M2 --> M3
  M4 --> M2
  M8 --> M9
  M8 --> M10
  M8 --> M11
  M8 --> D1
  D1 --> D2
  D1 --> D3
  D3 --> D4
  D4 --> D5
  D3 --> D7
  D1 --> D6
  D1 --> D8
```

### Member journey flow
```mermaid
flowchart TD
  A[Sign In] --> B[Verify]
  B --> C[Complete Profile]
  C --> D[Avatar Upload]
  D --> E[Welcome]
  E --> F[This Week]
  F --> G[Workout Detail]
  G --> H[Submit Result]
  G --> I[Exercise Detail]
  H --> J[History]
  J --> K[Result Detail]
  H --> L[Leaderboard Overview]
  L --> M[Weekly Leaderboard]
  L --> N[Monthly Leaderboard]
  J --> F
  N --> J
```

### Admin journey flow
```mermaid
flowchart TD
  A[Profile Admin Shortcut] --> B[Admin Workouts]
  B --> C[Create Workout]
  B --> D[Edit Workout]
  B --> E[Publish Confirmation]
  A --> F[OCR Review Queue]
  F --> G[OCR Draft Detail]
  G --> H[Exercise Mapping Review]
  F --> I[Import Runs]
  I --> J[Import Run Detail]
  B --> K[Exercise Library]
  K --> L[Create Exercise]
  K --> M[Edit Exercise]
  B --> N[Members]
  N --> O[Member Detail]
```

### Profile and account flow
```mermaid
flowchart LR
  A[Profile Home] --> B[Edit Profile]
  A --> C[Avatar Upload]
  A --> D[Preferences]
  A --> E[Account Settings]
  A --> K[Story Screenshot Uploads]
  E --> F[Sign Out]
  E --> G[Privacy and Support]
  D --> H[Notifications]
  D --> I[Units]
  D --> J[Timezone]
```

### Leaderboard drill-down flow
```mermaid
flowchart TD
  A[Leaderboard Overview] --> B[Per-Workout Ranking]
  A --> C[Weekly Points Table]
  A --> D[Monthly Rollup]
  C --> E[Workout Detail]
  D --> F[History]
  B --> G[Member Comparison Context]
```

### Implementation status map
```mermaid
flowchart LR
  subgraph Live
    L1[App Entry]
    L2[This Week]
    L3[Workout Detail]
    L4[Exercise Detail]
    L5[Admin Workouts]
  end

  subgraph Partial
    P1[Sign In]
    P2[Verify]
    P3[Leaderboard Overview]
    P4[Profile]
    P5[OCR Review Queue]
  end

  subgraph Planned
    Q1[Complete Profile]
    Q2[Avatar Upload]
    Q3[Submit Result]
    Q4[History]
    Q5[OCR Draft Detail]
    Q6[Exercise Library]
    Q7[Import Runs]
    Q8[Members]
  end
```

### Screen ownership map
```mermaid
flowchart TD
  A[Auth Screens] --> A1[Sign In]
  A --> A2[Verify]
  A --> A3[Complete Profile]

  B[Member Core Screens] --> B1[This Week]
  B --> B2[Workout Detail]
  B --> B3[Submit Result]
  B --> B4[History]
  B --> B5[Leaderboard]

  C[Profile Screens] --> C1[Profile Home]
  C --> C2[Edit Profile]
  C --> C3[Avatar Upload]
  C --> C4[Preferences]
  C --> C5[Account Settings]

  D[Admin Screens] --> D1[Admin Workouts]
  D --> D2[OCR Review Queue]
  D --> D3[OCR Draft Detail]
  D --> D4[Exercise Library]
  D --> D5[Import Runs]
  D --> D6[Members]
```

## Status Legend
- `Live`: implemented and wired to real data
- `Partial`: implemented, but still uses mock data, dev-only fallback, or incomplete actions
- `Planned`: part of the target app shape, not implemented yet
- `Future`: useful later, but not required for the current MVP path

## 1) Current Route Tree

### Current Expo Router files
```text
mobile/app/
  index.tsx
  _layout.tsx
  (auth)/
    _layout.tsx
    sign-in.tsx
    verify.tsx
  (tabs)/
    _layout.tsx
    this-week.tsx
    leaderboard.tsx
    profile.tsx
  story-uploads.tsx
  workout/
    [id].tsx
  exercise/
    [id].tsx
  admin/
    _layout.tsx
    workouts.tsx
    review-ocr.tsx
```

### Current implemented screens

| Route | Screen | Audience | Status | Notes |
|---|---|---|---|---|
| `/` | App entry redirect | All | Live | Redirects to auth or tabs based on session state |
| `/(auth)/sign-in` | Magic link sign-in | All | Partial | Real auth path exists; web dev bypass also exists |
| `/(auth)/verify` | Verify / wait for callback | All | Partial | Supports magic-link flow |
| `/(tabs)/this-week` | Weekly workout feed | Members | Live | Reads published workouts from Supabase |
| `/workout/[id]` | Workout detail | Members | Live | Reads workout detail and linked exercises |
| `/exercise/[id]` | Exercise detail | Members | Live | Reads exercise detail |
| `/(tabs)/leaderboard` | Leaderboard overview | Members | Partial | Still mock-driven |
| `/(tabs)/profile` | Profile overview | Members | Partial | Uses real auth identity, but not full profile management |
| `/story-uploads` | Story screenshot uploads | Group members/admins | Live | Upload six weekday-labeled screenshots for OCR; access is group-scoped and policy-controlled |
| `/admin/workouts` | Admin workout queue | Admins | Live | Reads workouts from Supabase |
| `/admin/review-ocr` | OCR review queue | Admins | Partial | Real Supabase read exists; web dev view currently uses fixture fallback because RLS needs real auth |

## 2) Target Navigation Model

Recommended top-level app areas:
- `Auth`
- `Member Core`
- `Admin`
- `Shared Detail Screens`
- `Modal / Picker / Utility Flows`

Recommended persistent member navigation:
- `This Week`
- `History`
- `Leaderboard`
- `Profile`

Recommended admin access model:
- admin screens stay outside the main member tabs
- admin entry points live from profile and optional top-right shortcuts

## 3) Full Target Screen Inventory

### 3.1 Auth and Onboarding

| Route | Screen | Audience | Status | Purpose |
|---|---|---|---|---|
| `/` | App entry redirect | All | Live | Resolve session and send user to the right stack |
| `/(auth)/sign-in` | Sign in | All | Partial | Start magic-link sign-in |
| `/(auth)/verify` | Check email / callback wait | All | Partial | Explain next step while waiting for auth callback |
| `/(auth)/complete-profile` | Complete profile | New users | Planned | Set display name, upload avatar, confirm group context |
| `/(auth)/avatar-upload` | Avatar picker / cropper | New users | Planned | Upload or replace profile image |
| `/(auth)/welcome` | Welcome / first-run intro | New users | Planned | Explain app sections and first actions |

Notes:
- `complete-profile` is important even if magic link remains the only auth method
- profile creation should not be buried inside the later profile tab

### 3.2 Member Core

| Route | Screen | Audience | Status | Purpose |
|---|---|---|---|---|
| `/(tabs)/this-week` | This week feed | Members | Live | Show current published workouts by day |
| `/workout/[id]` | Workout detail | Members | Live | Show workout description, segments, linked exercises, and result entry CTA |
| `/workout/[id]/submit` | Submit result | Members | Planned | Dedicated logging flow for time, rounds+reps, weight, notes |
| `/workout/[id]/edit-result` | Edit result | Members | Planned | Update an existing result entry |
| `/exercise/[id]` | Exercise detail | Members | Live | Show technique cues and tutorial link |
| `/(tabs)/history` | My results history | Members | Planned | Browse past workouts and scores |
| `/history/[id]` | Result detail / personal recap | Members | Planned | Inspect one logged result and related notes |
| `/(tabs)/leaderboard` | Leaderboard overview | Members | Partial | Entry point for ranking views |
| `/leaderboard/workout/[id]` | Per-workout ranking | Members | Planned | Show ranking for one workout |
| `/leaderboard/weekly` | Weekly points table | Members | Planned | Show current week standings |
| `/leaderboard/monthly` | Monthly rollup | Members | Planned | Show calendar-month standings |
| `/(tabs)/profile` | Profile home | Members | Partial | Show identity, role, shortcuts, and account controls |
| `/profile/edit` | Edit profile | Members | Planned | Change display name, bio basics, timezone if added |
| `/profile/avatar` | Avatar upload / replace | Members | Planned | Choose, crop, and upload avatar |
| `/profile/preferences` | Preferences | Members | Planned | Notifications, units, timezone, UI preferences |
| `/profile/account` | Account settings | Members | Planned | Email, sign-out, privacy, support links |
| `/story-uploads` | Story screenshot uploads | Group members/admins | Live | Upload six weekday-labeled screenshots for the upcoming training week |

### 3.3 Admin

| Route | Screen | Audience | Status | Purpose |
|---|---|---|---|---|
| `/admin/workouts` | Admin workout queue | Admins | Live | Review all workouts across states |
| `/admin/workouts/new` | Create workout | Admins | Planned | Manual workout creation flow |
| `/admin/workouts/[id]/edit` | Edit workout | Admins | Planned | Update title, date, description, segments, publish state |
| `/admin/workouts/[id]/publish` | Publish confirmation | Admins | Planned | Final check before moving draft to published |
| `/admin/review-ocr` | OCR queue | Admins | Partial | Review imported draft workouts |
| `/admin/review-ocr/[id]` | OCR draft detail | Admins | Planned | Full OCR text, parsed segments, alignment, source evidence |
| `/admin/review-ocr/[id]/map-exercises` | Exercise mapping review | Admins | Planned | Resolve unknown or ambiguous exercises |
| `/admin/exercises` | Exercise library | Admins | Planned | Browse canonical exercise catalog |
| `/admin/exercises/new` | Create exercise | Admins | Planned | Add new canonical exercise |
| `/admin/exercises/[id]/edit` | Edit exercise | Admins | Planned | Update aliases, description, tutorial URL |
| `/admin/imports` | OCR import runs | Admins | Planned | Audit import history and failures |
| `/admin/imports/[id]` | Import run detail | Admins | Planned | Inspect source batch, parser version, imported drafts |
| `/admin/members` | Group members | Admins | Planned | View and manage member roles/status |
| `/admin/members/[id]` | Member detail | Admins | Planned | Role changes, membership status, audit actions |

### 3.4 Shared and Supporting Flows

| Route | Screen | Audience | Status | Purpose |
|---|---|---|---|---|
| `/search` | Search | All signed-in users | Future | Search workouts or exercises |
| `/notifications` | Notifications | Members/Admins | Future | Surface publish alerts and admin review alerts |
| `/empty-state-preview` | Empty state sandbox | Internal | Future | Useful for design system checks only |
| `/dev/style-guide` | UI reference page | Internal | Future | Optional internal screen for component review |

## 4) Recommended Tab Structure

### Proposed member tabs
```text
(tabs)/
  this-week.tsx
  history.tsx
  leaderboard.tsx
  profile.tsx
```

Why this shape:
- `This Week` is the daily habit screen
- `History` supports retention and progress
- `Leaderboard` serves social motivation
- `Profile` holds settings, account controls, and admin entry points

### Current gap
Right now we only have:
- `This Week`
- `Leaderboard`
- `Profile`

The main missing persistent tab is:
- `History`

## 5) Screen Priority by Product Value

### Phase A: Must define before design system hardens
- Sign in
- Verify
- Complete profile
- Avatar upload
- This week feed
- Workout detail
- Submit result
- History
- Leaderboard overview
- Weekly leaderboard
- Monthly leaderboard
- Profile home
- Edit profile
- Admin workouts
- OCR review queue
- OCR draft detail

### Phase B: Needed shortly after the core loop
- Edit result
- Exercise mapping review
- Create workout
- Edit workout
- Publish confirmation
- Exercise library
- Create exercise
- Edit exercise
- Import runs

### Phase C: Nice to have later
- Notifications
- Search
- Member detail
- Dev style guide

## 6) Design Checklist Per Screen

For each screen design, answer:
- What is the primary user goal on this screen?
- What is the single primary action?
- What data must be visible immediately?
- What can stay collapsed or secondary?
- What empty state should appear?
- What loading state should appear?
- What error state should appear?
- Does the screen need mobile-first and web-preview variants?
- Does the screen need admin and non-admin variants?
- Does the screen require offline-safe messaging?

## 7) Recommended Documentation Template for Each Screen

Use this block whenever we add or refine a screen:

```md
### Screen Name
- Route:
- Audience:
- Status:
- Entry points:
- Primary goal:
- Key data:
- Primary action:
- Secondary actions:
- Empty state:
- Loading state:
- Error state:
- Permissions:
- Notes for design:
```

## 8) Immediate Decisions Suggested From This Map

Before more feature work, we should lock:
- the final member tab structure
- whether `complete-profile` is mandatory on first sign-in
- whether avatar upload is part of first-run onboarding or profile settings only
- whether result logging is inline on workout detail or a dedicated screen
- whether leaderboard should be one overview screen or three dedicated screens
- whether OCR review needs a detail route or expandable cards first

## 9) Recommended Next Deliverable

The next artifact after this doc should be:
- a low-fidelity wireframe set for the high-priority screens in Phase A

Suggested first wireframe batch:
- sign-in
- complete profile
- this week
- workout detail
- submit result
- history
- leaderboard overview
- profile
- admin OCR queue
- OCR draft detail

## 10) Phase A Wireframe Checklist

Use this checklist when preparing the first serious wireframe pack.

Definition of complete for each screen:
- main layout exists
- primary action is visible
- empty, loading, and error states are sketched where relevant
- navigation in and out of the screen is defined
- key data blocks are labeled
- open design questions are written down

### 10.1 Sign In
- Route: `/(auth)/sign-in`
- Goal: get the user into the app with the least friction possible
- Must show:
  - app branding
  - email field
  - send magic link CTA
  - support text explaining what happens next
  - auth error message area
- Must define:
  - what the screen looks like before typing
  - how success feedback appears after sending link
  - what fallback help is shown if email does not arrive
- States to sketch:
  - default
  - sending
  - success
  - invalid email / auth error
- Open design decision:
  - whether this screen should also advertise the group/community visually

### 10.2 Verify
- Route: `/(auth)/verify`
- Goal: reduce uncertainty after sign-in request
- Must show:
  - pending email
  - clear “check your inbox” message
  - deep-link/callback explanation
  - retry / change email path
- Must define:
  - how long the user should stay here before trying again
  - whether automatic polling or only passive waiting is shown
- States to sketch:
  - waiting
  - callback success
  - callback failed
  - resend flow

### 10.3 Complete Profile
- Route: `/(auth)/complete-profile`
- Goal: collect minimum identity needed for a useful in-app profile
- Must show:
  - display name field
  - optional avatar placeholder
  - continue CTA
  - group context summary
- Must define:
  - what is mandatory vs optional
  - whether avatar upload happens here or on the next step
- States to sketch:
  - first-time empty
  - validation error
  - save in progress

### 10.4 Avatar Upload
- Route: `/(auth)/avatar-upload` or `/profile/avatar`
- Goal: let the user add or replace a profile photo
- Must show:
  - current avatar state
  - upload / replace CTA
  - remove / skip option
  - save CTA
- Must define:
  - crop behavior
  - fallback initials avatar style
  - whether skipping is allowed during onboarding
- States to sketch:
  - no avatar
  - avatar selected
  - upload in progress
  - upload failed

### 10.5 This Week
- Route: `/(tabs)/this-week`
- Goal: help the user see today’s or this week’s workouts immediately
- Must show:
  - week summary header
  - daily workout cards
  - draft-hidden / published-only clarity
  - workout card CTA
- Must define:
  - whether days are grouped in a vertical feed or segmented by weekday
  - how today is emphasized
  - how weekends appear if no workout exists
- States to sketch:
  - populated feed
  - empty week
  - loading
  - fetch failure

### 10.6 Workout Detail
- Route: `/workout/[id]`
- Goal: explain the workout clearly and move the user toward logging a result
- Must show:
  - title and date
  - workout description or parsed segments
  - linked exercises
  - result CTA
  - prior result summary if it exists
- Must define:
  - hierarchy between structured segments and raw text
  - whether result CTA stays pinned
  - where exercise links live in the layout
- States to sketch:
  - standard workout
  - no prior result
  - prior result exists
  - missing exercise link

### 10.7 Submit Result
- Route: `/workout/[id]/submit`
- Goal: make logging a result fast and unambiguous
- Must show:
  - workout summary context
  - score input
  - notes input
  - save CTA
- Must define:
  - score input variants for time, rounds+reps, weight, other
  - whether notes are collapsed by default
  - what confirmation looks like after save
- States to sketch:
  - blank entry
  - prefilled edit state
  - validation error
  - save success
  - save failure

### 10.8 History
- Route: `/(tabs)/history`
- Goal: let the user review past workouts and progress over time
- Must show:
  - list of prior results
  - date and workout title
  - score summary
  - filters or at least sort clarity
- Must define:
  - whether this is a flat chronological list or grouped by week/month
  - whether PRs or streaks appear here or on profile
- States to sketch:
  - populated history
  - empty history
  - loading
  - filter applied

### 10.9 Leaderboard Overview
- Route: `/(tabs)/leaderboard`
- Goal: orient the user inside competition and ranking views
- Must show:
  - current rank summary
  - links to workout / weekly / monthly views
  - scoring explanation
- Must define:
  - whether this is a dashboard or just a segmented control hub
  - how much social context is shown without feeling noisy
- States to sketch:
  - overview with weekly focus
  - no leaderboard data yet
  - tie case messaging

### 10.10 Profile Home
- Route: `/(tabs)/profile`
- Goal: make account identity and account actions obvious
- Must show:
  - avatar
  - display name
  - email
  - role
  - edit profile CTA
  - admin shortcuts if applicable
  - sign out
- Must define:
  - how much recent activity belongs here vs history
  - where preferences and account settings live
- States to sketch:
  - member profile
  - admin profile
  - missing avatar

### 10.11 Admin Workouts
- Route: `/admin/workouts`
- Goal: give admins one clear publishing and management queue
- Must show:
  - status summary
  - workout list by state
  - open/edit actions
  - create workout CTA
- Must define:
  - whether draft/published/archived are tabs, filters, or sections
  - whether OCR-origin workouts are visually distinguished
- States to sketch:
  - mixed queue
  - no workouts yet
  - loading
  - fetch failure

### 10.12 OCR Review Queue
- Route: `/admin/review-ocr`
- Goal: let admins scan imported drafts quickly and decide what needs deeper review
- Must show:
  - queue summary
  - draft cards
  - review status
  - source/import metadata
  - path into draft detail
- Must define:
  - whether actions live in the list or only in detail
  - whether cards should prioritize OCR confidence, date, or draft status
- States to sketch:
  - populated queue
  - empty queue
  - loading
  - import problem / fetch failure

### 10.13 OCR Draft Detail
- Route: `/admin/review-ocr/[id]`
- Goal: let an admin trust or correct one imported workout
- Must show:
  - source screenshot reference
  - raw OCR text
  - parsed segments
  - flags / mismatches / unknown exercises
  - approve / reject / edit actions
- Must define:
  - whether screenshot evidence is inline or collapsible
  - whether parsed workout and raw OCR are side-by-side or stacked
  - whether unknown exercises are edited here or on a separate mapping screen
- States to sketch:
  - clean draft
  - flagged draft
  - rejected draft
  - approved draft

## 11) Phase A Output Checklist

Before we call the Phase A wireframe pack complete, we should have:
- one wireframe for each Phase A screen
- one mobile layout for each screen
- one note for web-preview compromises where needed
- one list of unresolved product decisions
- one list of reusable layout patterns emerging across screens

Recommended reusable patterns to identify while wireframing:
- authentication card layout
- summary hero card
- queue list card
- detail header
- metadata pill row
- primary CTA footer
- empty state card
- admin action bar
