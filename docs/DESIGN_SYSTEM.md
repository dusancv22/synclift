# SyncLift Design System & Screen Design Plan

## 1) Visual Direction Summary

### Design Principles

1. **Athletic clarity** - every screen communicates one thing fast; no noise, no decoration for its own sake
2. **Earned warmth** - the palette is warm and human, not cold SaaS blue; the app should feel like your training group, not a software product
3. **Speed-first interaction** - logging a result should take fewer taps than checking a leaderboard; the most frequent actions must be the most accessible
4. **Structured trust** - admin screens earn confidence through clear state labels, visible evidence, and explicit confirmation steps
5. **Progressive density** - member screens stay spacious and scannable; admin screens can be denser because the audience expects it

### Typography Direction

The current system uses system fonts with weight-based hierarchy. This is the right call for MVP — it keeps bundle size low and renders natively on both platforms.

**Recommended type scale:**

| Role | Size | Weight | Use |
|------|------|--------|-----|
| Screen title | 28-30 | 800 | One per screen, top of ScreenShell |
| Section title | 18 | 700 | SectionCard headers |
| Card title | 16 | 700 | Workout names, list item primaries |
| Body | 15 | 400 | Descriptions, paragraphs, form labels |
| Caption | 13 | 400-700 | Metadata, hints, pill labels, timestamps |
| Eyebrow | 11-12 | 700 | All-caps labels (letterSpacing 2) |

**Typography rules:**
- Never use more than 3 weights on one screen
- Eyebrow text is always uppercase with letterSpacing 2
- Body text line-height should be 1.5x font size for readability
- Numbers in leaderboard/results contexts should use tabular (monospace) alignment where possible

### Color Direction

The existing palette is strong and distinctive. It avoids the generic blue/white SaaS trap and creates an identity that feels athletic and warm without being aggressive.

**Palette roles:**

| Token | Hex | Role |
|-------|-----|------|
| `canvas` | #F6EFE6 | Screen background — warm beige base |
| `paper` | #FFF9F2 | Card surfaces, elevated containers |
| `ink` | #15252A | Primary text, icons |
| `muted` | #6E716A | Secondary text, placeholders, hints |
| `line` | #E6D7C7 | Borders, dividers, input outlines |
| `accent` | #D96B3B | Primary CTA, active tab, key highlights |
| `accentSoft` | #F7C9AE | Soft pill backgrounds, selected states |
| `pine` | #214A41 | Secondary CTA, admin actions, success |
| `pineSoft` | #D9E6E1 | Soft secondary backgrounds |
| `gold` | #D8A63A | Rank badges, achievement markers |
| `sky` | #8DB5D8 | Informational states, links (currently unused) |
| `danger` | #AA4F48 | Errors, destructive actions, rejection |

**Color application rules:**
- `accent` is reserved for primary CTAs and the single most important element per screen
- `pine` is the secondary action color — use for admin confirms, secondary buttons, success states
- `gold` is for earned things only: rank badges, PRs, achievements
- `danger` is for errors, rejections, and destructive confirmations only
- Never place `accent` text on `accentSoft` background — contrast is too low
- Cards always use `paper` background with `line` border on `canvas` screens

**Additions needed:**
- `overlay`: rgba(21, 37, 42, 0.5) for modal backdrops
- `success`: alias to `pine` for semantic clarity
- `warning`: #D8A63A (alias to `gold`) for caution states in admin flows

### Spacing & Layout Philosophy

**Base unit: 4px**

All spacing should be multiples of 4. The existing codebase already follows this loosely (8, 12, 14, 16, 20). Formalize it:

| Token | Value | Use |
|-------|-------|-----|
| `xs` | 4 | Tight gaps between inline elements |
| `sm` | 8 | Icon-to-text gap, pill internal padding vertical |
| `md` | 12 | Card internal gap, list item gap |
| `lg` | 16 | Section gap, between cards |
| `xl` | 20 | Screen horizontal padding |
| `2xl` | 24 | Between major screen sections |
| `3xl` | 32 | Screen top padding, hero spacing |

**Layout rules:**
- Screen horizontal padding is always 20px
- Cards have 18px internal padding (keep current)
- Card border-radius is always 24 (keep current)
- Button border-radius is always 16 (keep current)
- Pill border-radius is always 999 (keep current)
- Bottom safe area padding: 36px minimum for scroll content

### Emotional Direction

The app should feel like walking into your gym — familiar, energizing, no-nonsense but not cold. It should feel:

- **Confident** — clear hierarchy, decisive layout, no ambiguity about what to do next
- **Warm** — the beige/rust/pine palette creates a natural, grounded feel (not clinical, not gamified)
- **Fast** — screens load content immediately, interactions respond instantly, logging takes seconds
- **Earned** — gold badges and rank positions feel like real achievements, not participation trophies
- **Trustworthy** — admin screens show evidence, state labels, and confirmation steps; nothing happens silently

---

## 2) Reusable Design System

### 2.1 Page Structures (Screen Templates)

Every screen in the app should use one of these layout skeletons:

#### Template A: Feed Screen
Used by: This Week, History, Admin Workouts, OCR Review Queue, Exercise Library, Import Runs, Members

```
SafeAreaView
  Background orbs (decorative)
  ScrollView
    Header (eyebrow + title + subtitle)
    Filter/segment bar (optional)
    Card list (vertical, gap 16)
    Bottom padding (36)
```

#### Template B: Detail Screen
Used by: Workout Detail, Result Detail, OCR Draft Detail, Exercise Detail, Member Detail, Import Run Detail

```
SafeAreaView
  Background orbs (decorative)
  ScrollView
    Header (title + metadata pills row)
    Hero section (key info card or summary)
    Content sections (SectionCards, stacked)
    Bottom padding (36)
  Sticky footer CTA (if primary action exists)
```

#### Template C: Form Screen
Used by: Sign In, Complete Profile, Avatar Upload, Submit Result, Edit Result, Create Workout, Edit Workout, Create Exercise, Edit Exercise, Edit Profile, Preferences

```
SafeAreaView
  KeyboardAvoidingView
    ScrollView
      Header (title + context subtitle)
      Form fields (vertical, gap 16)
      Helper text / validation messages
    Sticky footer (primary CTA button)
```

#### Template D: Confirmation / Interstitial Screen
Used by: Verify, Welcome, Publish Confirmation

```
SafeAreaView
  Centered content
    Illustration or icon (optional)
    Title
    Body text
    Primary CTA
    Secondary action (text link)
```

#### Template E: Hub / Dashboard Screen
Used by: Leaderboard Overview, Profile Home

```
SafeAreaView
  Background orbs
  ScrollView
    Identity header (avatar + name + role) OR summary hero
    Quick-access cards / action shortcuts
    Sections with preview content
    Bottom padding (36)
```

### 2.2 Component Inventory

#### Existing Components (to keep and extend)

| Component | Location | Current State | Needed Extensions |
|-----------|----------|---------------|-------------------|
| `ScreenShell` | components/ui/ScreenShell.tsx | Works well as page wrapper | Add `stickyFooter` prop for CTA buttons; add `variant` prop for form screens (KeyboardAvoidingView) |
| `SectionCard` | components/ui/ScreenShell.tsx | Paper and pine tones | Add `danger` tone for error/rejection states; add `gold` tone for achievement cards |
| `Pill` | components/ui/ScreenShell.tsx | Accent, soft, pine tones | Add `gold`, `danger`, `muted` tones; add `icon` prop for status pills |

#### New Components Needed

**Navigation & Structure:**

| Component | Purpose | Props |
|-----------|---------|-------|
| `TabBar` | Bottom navigation with 4 tabs | `tabs`, `activeTab`, `onTabPress` |
| `ScreenHeader` | Consistent header with optional back button | `title`, `subtitle?`, `backAction?`, `rightAction?` |
| `StickyFooter` | Pinned bottom CTA area | `children` (button content), `safeArea` |
| `SegmentControl` | Tab-like toggle for filters | `segments`, `activeSegment`, `onChange` |
| `FilterBar` | Horizontal scrollable pill row for filtering | `filters`, `activeFilters`, `onChange` |

**Cards & List Items:**

| Component | Purpose | Used On |
|-----------|---------|---------|
| `WorkoutCard` | Compact workout preview with date, title, type pill, exercise count | This Week, History, Admin Workouts |
| `ResultCard` | Workout result with score, date, optional rank | History, Result Detail |
| `LeaderboardRow` | Rank + avatar + name + points | Leaderboard views |
| `DraftCard` | OCR draft with status pill, source info, confidence indicator | OCR Review Queue |
| `ExerciseListItem` | Exercise name + type + alias count | Exercise Library, Workout Detail |
| `MemberRow` | Avatar + name + role pill | Members list |

**Identity & Media:**

| Component | Purpose | Props |
|-----------|---------|-------|
| `Avatar` | Circular image with fallback initials | `uri?`, `name`, `size` (sm/md/lg/xl) |
| `AvatarUploader` | Avatar with camera overlay and upload action | `currentUri?`, `onSelect`, `onRemove` |
| `InitialsAvatar` | Colored circle with 1-2 letter initials | `name`, `size`, `backgroundColor` |

**Form Elements:**

| Component | Purpose | Props |
|-----------|---------|-------|
| `TextInput` | Styled text field with label and error | `label`, `placeholder`, `error?`, `hint?`, `value`, `onChangeText` |
| `ScoreInput` | Specialized input for workout scores | `scoreType` (time/reps/weight/rounds), `value`, `onChange` |
| `TimeInput` | MM:SS picker for time-based workouts | `value`, `onChange` |
| `NumberStepper` | +/- stepper for rounds/reps | `value`, `min`, `max`, `onChange` |
| `TextArea` | Multi-line input for notes | `label`, `placeholder`, `value`, `onChangeText`, `maxLength` |
| `SelectField` | Dropdown-style picker | `label`, `options`, `value`, `onChange` |

**Feedback & State:**

| Component | Purpose | Props |
|-----------|---------|-------|
| `EmptyState` | Centered message with icon and optional CTA | `icon`, `title`, `message`, `action?` |
| `LoadingState` | Centered spinner with optional label | `label?` |
| `ErrorState` | Error message with retry button | `message`, `onRetry` |
| `SuccessMessage` | Inline success feedback | `message` |
| `Toast` | Brief overlay notification | `message`, `tone`, `duration` |

**Buttons:**

| Component | Variant | Style |
|-----------|---------|-------|
| `Button` | primary | `accent` background, white text, 16 radius, 48 height |
| `Button` | secondary | `pine` background, white text, 16 radius, 48 height |
| `Button` | outline | `paper` background, `line` border, `ink` text |
| `Button` | danger | `danger` background, white text |
| `Button` | ghost | transparent, `accent` or `ink` text |
| `IconButton` | - | 44x44 touch target, icon centered |

**Admin-specific:**

| Component | Purpose | Props |
|-----------|---------|-------|
| `AdminActionBar` | Sticky bottom bar with approve/reject/edit actions | `actions[]` |
| `StatusBadge` | Colored badge showing draft/published/archived/pending/approved/rejected | `status` |
| `SourceEvidence` | Collapsible block showing raw OCR text or screenshot | `type`, `content`, `collapsed?` |
| `ConfidenceIndicator` | Visual bar or label showing OCR parse confidence | `confidence` (0-1) |
| `DiffBlock` | Side-by-side or stacked comparison of raw vs parsed | `raw`, `parsed` |

### 2.3 Pill / Badge Tone Map

| Tone | Background | Text | Semantic Use |
|------|-----------|------|--------------|
| `accent` | accentSoft | accent | Primary status, active filter |
| `pine` | pineSoft | pine | Published, approved, success |
| `gold` | gold (15% opacity) | gold | Rank, achievement, PR |
| `danger` | danger (15% opacity) | danger | Rejected, error, failed |
| `muted` | line | muted | Draft, pending, inactive |
| `sky` | sky (15% opacity) | sky | Info, OCR source, import metadata |

### 2.4 Icon Direction

Use a single icon set for consistency. Recommended: `lucide-react-native` or `@expo/vector-icons` (Ionicons subset).

**Key icons needed:**
- Tabs: calendar-week, clock-history, trophy, user
- Actions: plus, edit, check, x, upload, camera, chevron-right, arrow-left
- Status: circle-check, circle-x, alert-triangle, clock, eye
- Content: dumbbell/barbell, timer, hash, star, flame
- Admin: shield, scan, file-text, users, database

### 2.5 Bottom Navigation Spec

```
Height: 64px (+ safe area inset)
Background: paper
Top border: 1px line
Tab count: 4

Tab anatomy:
  Icon: 24x24
  Label: 12px, weight 600
  Gap: 4px between icon and label
  Touch target: full tab width, full bar height

States:
  Active: accent icon + accent label
  Inactive: muted icon + muted label

Tabs:
  1. This Week (calendar icon)
  2. History (clock icon)
  3. Leaderboard (trophy icon)
  4. Profile (user icon)
```

### 2.6 Header Pattern

```
Standard screen header:
  Eyebrow: "SYNC LIFT" — 11px, weight 700, letterSpacing 2, muted
  Title: 28-30px, weight 800, ink
  Subtitle: 15px, weight 400, muted (optional)
  Padding: 20px horizontal, 12px vertical between elements

Detail screen header:
  Back button (arrow-left, 44x44 touch target)
  Title: 22px, weight 700, ink
  Metadata pill row below title (date, type, status)
```

### 2.7 Empty / Loading / Error State Patterns

**Empty state:**
```
Centered in content area
  Icon: 48x48, muted color, relevant to context
  Title: 18px, weight 700, ink — "No workouts yet"
  Message: 15px, weight 400, muted — brief explanation
  CTA button (optional): primary style
  Vertical gap: 12 between elements
```

**Loading state:**
```
Centered in content area
  ActivityIndicator: accent color
  Label: 13px, muted — "Loading workouts..."
  Replaces content area, not overlaid
```

**Error state:**
```
Centered in content area
  Icon: 48x48, danger color, alert-triangle
  Title: 18px, weight 700, ink — "Something went wrong"
  Message: 15px, weight 400, muted — brief explanation
  Retry button: outline style
  Vertical gap: 12 between elements
```

### 2.8 Admin Action Patterns

Admin screens use a consistent decision model:

**Queue screens** (OCR Review Queue, Admin Workouts):
- List of cards with status pills
- Each card navigates to detail
- No inline actions — decisions happen on detail screens

**Detail screens** (OCR Draft Detail, Edit Workout):
- Full context visible in scrollable body
- Sticky `AdminActionBar` at bottom with 2-3 actions
- Actions are explicit: "Approve & Publish", "Reject", "Edit"
- Destructive actions require confirmation modal

**Confirmation flow:**
- Modal overlay with action summary
- Clear description of what will happen
- Two buttons: Cancel (outline) + Confirm (primary or danger depending on action)

---

## 3) Prioritized Screen Design Order

Design screens in this order. Each tier establishes patterns reused by later screens.

### Tier 1: Foundation (establishes core patterns)

| Priority | Screen | Why First |
|----------|--------|-----------|
| 1 | **This Week** | Establishes Feed Template, WorkoutCard, Pill system, empty/loading states |
| 2 | **Workout Detail** | Establishes Detail Template, SectionCard usage, sticky CTA footer, exercise list |
| 3 | **Submit Result** | Establishes Form Template, ScoreInput variants, sticky submit footer |
| 4 | **Profile Home** | Establishes Hub Template, Avatar component, role system, action shortcuts |

### Tier 2: Auth & Identity (reuses Tier 1 patterns)

| Priority | Screen | Why Here |
|----------|--------|----------|
| 5 | **Sign In** | Establishes Interstitial Template, TextInput, Button, branding layout |
| 6 | **Complete Profile** | Reuses Form Template + TextInput; establishes onboarding flow |
| 7 | **Avatar Upload** | Establishes AvatarUploader; reuses Form Template |
| 8 | **Verify** | Reuses Interstitial Template; lightweight screen |

### Tier 3: Lists & Rankings (reuses Tier 1 patterns heavily)

| Priority | Screen | Why Here |
|----------|--------|----------|
| 9 | **History** | Reuses Feed Template + ResultCard; exercises filter patterns |
| 10 | **Leaderboard Overview** | Establishes LeaderboardRow, SegmentControl, ranking visuals |
| 11 | **Weekly / Monthly Leaderboard** | Reuses LeaderboardRow; adds time-range context |

### Tier 4: Admin (reuses everything, adds admin-specific patterns)

| Priority | Screen | Why Here |
|----------|--------|----------|
| 12 | **Admin Workouts** | Reuses Feed Template + WorkoutCard; adds StatusBadge, admin filters |
| 13 | **OCR Review Queue** | Reuses Feed Template; establishes DraftCard, ConfidenceIndicator |
| 14 | **OCR Draft Detail** | Establishes SourceEvidence, DiffBlock, AdminActionBar |

### Tier 5: Remaining (all patterns exist, just compose)

- Edit Profile, Preferences, Account Settings
- Exercise Mapping Review
- Create/Edit Workout, Publish Confirmation
- Exercise Library, Create/Edit Exercise
- Import Runs, Import Run Detail
- Members, Member Detail
- Welcome screen

---

## 4) Screen-by-Screen Design Guidance

### 4.1 Sign In
- **Route:** `/(auth)/sign-in`
- **Template:** D (Interstitial)
- **Purpose:** Get the user authenticated with minimum friction
- **Primary action:** Send magic link
- **Key content blocks:**
  - App logo / wordmark (centered, top third of screen)
  - Brief tagline: "Your training group, in your pocket" or similar
  - Email input field with label
  - "Send magic link" button (primary, full-width)
  - Helper text: "We'll email you a sign-in link. No password needed."
  - Error message area (danger tone, below button)
- **Recommended layout:**
  - Vertically centered content with generous top padding
  - Logo at top, form in middle, helper text at bottom
  - No scroll needed — everything visible in one viewport
  - Background orbs for brand warmth
- **Important states:**
  - Default: empty email field, button enabled
  - Typing: field focused, keyboard up, content shifts up via KeyboardAvoidingView
  - Sending: button shows loading spinner, field disabled
  - Success: transition to Verify screen (no success state needed here — redirect immediately)
  - Error: danger-colored message below button, field highlighted with danger border
  - Invalid email: inline validation message below field
- **Components used:** TextInput, Button (primary), LoadingState (inline)
- **Open question:** Should this screen show group branding (group name, member count) to reinforce community identity before sign-in?

### 4.2 Verify
- **Route:** `/(auth)/verify`
- **Template:** D (Interstitial)
- **Purpose:** Reduce anxiety while user waits for magic link
- **Primary action:** None (wait state); secondary: resend or change email
- **Key content blocks:**
  - Mail icon (large, centered)
  - Title: "Check your inbox"
  - Subtitle: email address shown in bold
  - Explanation: "We sent a magic link to your email. Tap it to sign in."
  - Resend link (text button, muted, with cooldown timer)
  - "Use a different email" link (navigates back to sign-in)
- **Recommended layout:**
  - Centered vertically, generous padding
  - Icon + title + body stack, centered
  - Action links at bottom, spaced apart
- **Important states:**
  - Waiting: default view with email shown
  - Resend cooldown: "Resend in 45s" (disabled text button)
  - Resend available: "Resend magic link" (active text button)
  - Callback success: brief checkmark animation, then navigate to Complete Profile or This Week
  - Callback failed: error message with retry prompt
- **Components used:** Button (ghost), EmptyState-style layout

### 4.3 Complete Profile
- **Route:** `/(auth)/complete-profile`
- **Template:** C (Form)
- **Purpose:** Collect display name for a usable in-app identity
- **Primary action:** Save and continue
- **Key content blocks:**
  - Title: "Set up your profile"
  - Subtitle: "This is how your group will see you"
  - Avatar placeholder (tappable, leads to Avatar Upload or skip)
  - Display name field (required)
  - Group context line: "Joining [Group Name]" (read-only, for reassurance)
  - "Continue" button (primary, sticky footer)
  - "Skip for now" text link (if avatar is optional)
- **Recommended layout:**
  - Form Template with KeyboardAvoidingView
  - Avatar placeholder centered above form fields
  - Display name field prominent, single field keeps it fast
  - Sticky footer with Continue button
- **Important states:**
  - Empty: placeholder avatar, empty name field, Continue disabled
  - Name entered: Continue enabled
  - Validation error: "Display name is required" below field
  - Saving: button loading state
  - Avatar tapped: navigate to Avatar Upload, return with selected image
- **Components used:** Avatar, TextInput, Button (primary), StickyFooter
- **Design decision:** Avatar upload should be a separate step (next screen) during onboarding, but also accessible from Profile later. The placeholder here should be tappable but not required.

### 4.4 Avatar Upload
- **Route:** `/(auth)/avatar-upload` or `/profile/avatar`
- **Template:** C (Form) with centered content
- **Purpose:** Let user add a profile photo that makes them recognizable
- **Primary action:** Upload photo
- **Key content blocks:**
  - Large avatar preview (120px, centered)
  - Camera/upload overlay icon on avatar
  - "Choose photo" button (primary) or tap avatar directly
  - "Remove photo" button (ghost, danger tone) — only when photo exists
  - "Skip" text link during onboarding / "Cancel" during profile edit
  - "Save" button (primary, sticky footer) — only when photo selected
- **Recommended layout:**
  - Avatar centered in upper portion of screen
  - Action buttons below avatar
  - Sticky footer for save during edit mode
  - During onboarding: Skip link below avatar, Save continues flow
- **Important states:**
  - No avatar: InitialsAvatar shown, "Choose photo" prominent
  - Photo selected (not saved): preview shown, Save enabled, Remove visible
  - Uploading: progress indicator over avatar
  - Upload failed: error message, retry option
  - Has existing avatar (edit mode): current photo shown, Replace and Remove options
- **Components used:** AvatarUploader, Button (primary, ghost, danger), StickyFooter
- **Crop behavior:** Use `expo-image-picker` with `allowsEditing: true` for built-in square crop. No custom cropper needed for MVP.
- **Fallback initials style:** Use first letter of display name, background color derived from name hash (pick from a small set of muted palette colors).

### 4.5 This Week
- **Route:** `/(tabs)/this-week`
- **Template:** A (Feed)
- **Purpose:** Show the week's workouts at a glance — the daily habit screen
- **Primary action:** Tap a workout to view detail
- **Key content blocks:**
  - Screen header: "This Week" + current date range subtitle (e.g., "Mar 10 - Mar 16")
  - Day group headers (e.g., "Monday", "Tuesday") — only days with published workouts
  - WorkoutCard per workout:
    - Workout title
    - Type pill (e.g., "AMRAP", "For Time", "Strength")
    - Exercise count label
    - Optional: user's result status indicator (completed check vs not yet logged)
  - Today marker: visual emphasis on today's date group (accent left border or highlight)
- **Recommended layout:**
  - Vertical feed grouped by day
  - Day headers are lightweight (13px eyebrow, muted, uppercase)
  - WorkoutCards are the primary visual objects
  - Today's group is visually boosted (subtle accent-left-border on day header or card)
  - If user has already logged a result, show a small green check on the card
- **Important states:**
  - Populated: normal feed with day groups and workout cards
  - Empty week: EmptyState — "No workouts published yet this week" with brief message
  - Loading: LoadingState centered in content area
  - Fetch failure: ErrorState with retry
  - Today emphasized: accent indicator on today's day group
  - Result logged: subtle check badge on WorkoutCard
- **Components used:** ScreenShell, WorkoutCard, Pill, EmptyState, LoadingState, ErrorState
- **Design note:** This is the most-visited screen. It must load fast and feel immediately useful. No unnecessary ornamentation. The user should land here and know exactly what today's workout is within 1 second.

### 4.6 Workout Detail
- **Route:** `/workout/[id]`
- **Template:** B (Detail)
- **Purpose:** Explain the workout fully and drive the user toward logging a result
- **Primary action:** "Log Result" CTA (sticky footer)
- **Key content blocks:**
  - Header: workout title + date + type pill
  - Workout description / brief (body text)
  - Segments section: structured breakdown of the workout (if parsed)
    - Each segment as a mini-card within a SectionCard
    - Movement name, rep scheme, weight prescription
  - Linked exercises section:
    - List of ExerciseListItems, each tappable to exercise detail
  - Prior result section (if user has logged before):
    - SectionCard showing previous score, date, notes
    - "Edit result" link
  - "Log Result" button: primary, sticky at bottom
- **Recommended layout:**
  - Scrollable body with SectionCards stacked vertically
  - Segments are the most important content — place first after title
  - Exercises below segments
  - Prior result (if exists) below exercises
  - Sticky footer: "Log Result" button always visible at bottom
  - If result already logged: footer changes to "View My Result" or "Edit Result"
- **Important states:**
  - Standard workout, no prior result: Log Result CTA prominent
  - Prior result exists: show result summary, CTA becomes "Edit Result"
  - No segments (raw text only): show raw description in a single SectionCard
  - Missing exercise links: exercise names shown as plain text, no link
  - Loading: LoadingState
  - Error: ErrorState with retry
- **Components used:** ScreenShell, SectionCard, Pill, ExerciseListItem, StickyFooter, Button (primary)

### 4.7 Submit Result
- **Route:** `/workout/[id]/submit`
- **Template:** C (Form)
- **Purpose:** Make logging a result fast and unambiguous
- **Primary action:** Save result
- **Key content blocks:**
  - Context header: workout title + date (compact, not full detail)
  - Score type selector (if workout supports multiple): SegmentControl or auto-detected
  - Score input (adapts to type):
    - **For Time:** TimeInput (MM:SS)
    - **AMRAP / Rounds+Reps:** NumberStepper for rounds + NumberStepper for reps
    - **Weight:** NumberInput with unit label (kg/lb)
    - **Other:** free-text score field
  - Rx toggle: "Completed as prescribed" switch (optional, common in CrossFit)
  - Notes field: TextArea, collapsed by default, "Add notes" text link expands it
  - "Save Result" button (primary, sticky footer)
- **Recommended layout:**
  - Minimal chrome — this is a speed screen
  - Workout context is a compact summary at top (title + date), not a full card
  - Score input is large and prominent — this is the main interaction
  - Notes are secondary — collapsed by default
  - Sticky footer with Save button
  - Keyboard should not obscure the score input (KeyboardAvoidingView)
- **Important states:**
  - Blank entry: score empty, Save disabled
  - Score entered: Save enabled
  - Editing existing result: pre-filled values, "Update Result" button text
  - Validation error: inline error below relevant field
  - Saving: button loading state
  - Save success: brief success toast + navigate back to Workout Detail
  - Save failure: error message with retry
- **Components used:** ScoreInput (or TimeInput/NumberStepper), TextArea, Button (primary), StickyFooter, SegmentControl
- **Design priority:** This screen must feel FAST. Three taps maximum to log a result: open screen -> enter score -> save. Notes and Rx toggle are optional extras.

### 4.8 History
- **Route:** `/(tabs)/history`
- **Template:** A (Feed)
- **Purpose:** Let the user review past results and track progress
- **Primary action:** Tap a result to view detail
- **Key content blocks:**
  - Screen header: "History"
  - Filter/sort bar (optional): by date range, workout type, or all
  - ResultCard list:
    - Workout title
    - Date
    - Score (formatted by type)
    - Rx badge (if applicable)
    - Optional: rank if leaderboard data exists
  - PRs section (optional, future): highlight personal records
- **Recommended layout:**
  - Reverse chronological flat list (most recent first)
  - ResultCards are compact — show score prominently, workout title secondary
  - Week/month group headers optional (lightweight date separators)
  - Pull-to-refresh supported
- **Important states:**
  - Populated: list of ResultCards
  - Empty: EmptyState — "No results yet. Log your first workout!" with CTA to This Week
  - Loading: LoadingState
  - Error: ErrorState with retry
  - Filtered: active filter pill shown at top
- **Components used:** ScreenShell, ResultCard, Pill, EmptyState, LoadingState, ErrorState, FilterBar (future)
- **Design note:** This screen validates the habit loop. Seeing past results should feel rewarding. Consider subtle visual indicators for streaks or PRs.

### 4.9 Leaderboard Overview
- **Route:** `/(tabs)/leaderboard`
- **Template:** E (Hub)
- **Purpose:** Orient the user in competition context; gateway to ranking views
- **Primary action:** Navigate to a specific ranking view
- **Key content blocks:**
  - Screen header: "Leaderboard"
  - SegmentControl: "This Week" | "Monthly" (toggle between views inline)
  - User's current position card:
    - Rank badge (gold/silver/bronze styling for top 3)
    - User's name + points
    - Position in group (e.g., "3rd of 12")
  - Ranking table:
    - LeaderboardRow for each member
    - Rank number, avatar, name, points
    - Current user's row highlighted with accent background
  - Scoring explanation link: "How points work" (expandable or link to modal)
- **Recommended layout:**
  - SegmentControl at top toggles between weekly and monthly data
  - User's position card is a hero element (SectionCard with pine or gold tone)
  - Ranking table below — dense but readable
  - Top 3 get visual distinction (gold, silver, bronze rank badges)
  - Current user's row has subtle accent background highlight
- **Important states:**
  - Weekly view: current week standings
  - Monthly view: calendar month standings
  - No data: EmptyState — "No rankings yet this week"
  - Loading: LoadingState
  - Error: ErrorState
  - Tie: tied members show same rank number, same points
- **Components used:** ScreenShell, SegmentControl, SectionCard, LeaderboardRow, Avatar (sm), Pill (gold)
- **Design goal:** This screen should feel motivating, not intimidating. The user's own position is always visible. Rankings use clear numbers, not ambiguous charts.

### 4.10 Profile Home
- **Route:** `/(tabs)/profile`
- **Template:** E (Hub)
- **Purpose:** Show identity, access settings, and (for admins) reach admin tools
- **Primary action:** Edit profile or access admin
- **Key content blocks:**
  - Identity header:
    - Avatar (large, 80px)
    - Display name (22px bold)
    - Email (15px muted)
    - Role pill (e.g., "Member" in pine, "Admin" in gold)
  - Quick stats row (optional, future): workouts logged, current streak, best rank
  - Account actions section (SectionCard):
    - Edit Profile (chevron-right)
    - Preferences (chevron-right)
    - Account Settings (chevron-right)
  - Admin section (SectionCard, pine tone, only for admins):
    - Manage Workouts (chevron-right)
    - OCR Review (chevron-right)
    - Exercise Library (chevron-right)
    - Members (chevron-right)
  - Sign Out button (ghost, danger tone, at bottom)
- **Recommended layout:**
  - Avatar + identity block centered at top
  - SectionCards as grouped menu lists below
  - Admin section visually distinct (pine tone card) but integrated
  - Sign out at very bottom, low visual weight
- **Important states:**
  - Member profile: no admin section
  - Admin profile: admin section visible with pine card
  - Missing avatar: InitialsAvatar shown, "Add photo" overlay hint
  - Loading: LoadingState for profile data
- **Components used:** ScreenShell, Avatar (lg), Pill (pine, gold), SectionCard (paper, pine), Button (ghost)
- **Design note:** This screen anchors the user's identity in the app. The avatar and name should feel prominent and intentional. Admin access should feel natural for admins but invisible for members.

### 4.11 Admin Workouts
- **Route:** `/admin/workouts`
- **Template:** A (Feed)
- **Purpose:** Central management queue for all workouts
- **Primary action:** Open a workout to edit/review
- **Key content blocks:**
  - Screen header: "Workouts" (admin context implied by navigation)
  - SegmentControl or FilterBar: "All" | "Drafts" | "Published" | "Archived"
  - WorkoutCard list (admin variant):
    - Title + date
    - StatusBadge (draft/published/archived)
    - Source pill (OCR import / manual)
    - Exercise count
    - Last edited timestamp
  - "Create Workout" FAB or button (primary, bottom-right or sticky footer)
- **Recommended layout:**
  - Filter bar at top for quick state filtering
  - Card list sorted by date (newest first), grouped by status or flat
  - StatusBadge is the most important visual differentiator
  - Create Workout action always accessible
- **Important states:**
  - Mixed queue: drafts and published visible together
  - Filtered: only selected status shown
  - Empty: EmptyState — "No workouts yet"
  - Loading: LoadingState
  - Error: ErrorState with retry
- **Components used:** ScreenShell, SegmentControl, WorkoutCard (admin variant), StatusBadge, Pill, Button (primary), EmptyState
- **Design note:** OCR-imported workouts should have a subtle "OCR" source pill to distinguish them from manually created ones. This helps admins prioritize review.

### 4.12 OCR Review Queue
- **Route:** `/admin/review-ocr`
- **Template:** A (Feed)
- **Purpose:** Let admins scan imported drafts and decide what needs review
- **Primary action:** Tap a draft to review in detail
- **Key content blocks:**
  - Screen header: "OCR Review"
  - Queue summary: count of pending / approved / rejected
  - FilterBar: "Pending" | "Approved" | "Rejected" | "All"
  - DraftCard list:
    - Import date
    - Source info (story date, import run ID)
    - StatusBadge (pending/approved/rejected)
    - Parsed workout title (if extracted)
    - Confidence indicator (optional: high/medium/low)
    - Brief text preview (first 2 lines of raw OCR)
  - Empty queue messaging
- **Recommended layout:**
  - Queue summary as a compact stats row at top (3 numbers with labels)
  - FilterBar below summary
  - DraftCards in a vertical list
  - Status is the primary visual signal on each card
- **Important states:**
  - Populated: mixed statuses
  - All pending: default view shows pending first
  - Empty queue: EmptyState — "No drafts to review"
  - Loading: LoadingState
  - Fetch failure: ErrorState
- **Components used:** ScreenShell, FilterBar, DraftCard, StatusBadge, ConfidenceIndicator, Pill, EmptyState
- **Design note:** Pending items should feel like they need attention (accent or muted-with-accent-dot). Approved items should recede. Rejected items should be clearly marked but not dominating.

### 4.13 OCR Draft Detail
- **Route:** `/admin/review-ocr/[id]`
- **Template:** B (Detail) with AdminActionBar
- **Purpose:** Let admin trust or correct one imported workout with full evidence
- **Primary action:** Approve, Reject, or Edit the draft
- **Key content blocks:**
  - Header: parsed title (or "Untitled Draft") + import date + StatusBadge
  - Source evidence section (SectionCard):
    - Screenshot thumbnail (if available, tappable to expand)
    - Raw OCR text (collapsible, monospace font for readability)
    - Import run metadata (run ID, parser version, date)
  - Parsed structure section (SectionCard):
    - Workout title, date, type
    - Segments: movement names, rep schemes, weights
    - Linked exercises (matched) with green check
    - Unmatched exercises (flagged) with warning icon + "Map exercise" link
  - Review notes section:
    - TextArea for admin notes
    - Previous review notes (if any)
  - AdminActionBar (sticky footer):
    - "Approve & Publish" (primary, pine)
    - "Edit Draft" (outline)
    - "Reject" (ghost, danger)
- **Recommended layout:**
  - Scrollable body with clearly separated sections
  - Source evidence comes first (the "proof")
  - Parsed structure below (the "interpretation")
  - Review notes at bottom of scroll area
  - AdminActionBar is always visible at bottom
- **Important states:**
  - Clean draft (high confidence, all exercises matched): approve path is easy
  - Flagged draft (unmatched exercises, low confidence): warnings visible, "Map exercises" link prominent
  - Rejected draft: StatusBadge shows rejected, actions change to "Re-review" and "Delete"
  - Approved draft: StatusBadge shows approved, actions change to "Unpublish" and "Edit"
  - Loading: LoadingState
  - Error: ErrorState
- **Components used:** ScreenShell, SectionCard, StatusBadge, SourceEvidence, DiffBlock, ExerciseListItem, ConfidenceIndicator, TextArea, AdminActionBar, Button (primary/outline/danger)
- **Design note:** This is the most complex screen in the app. Clarity is critical. The admin must be able to compare raw source against parsed output and make a confident decision. Use visual hierarchy aggressively: source evidence is reference material (muted, collapsible), parsed structure is the focus (prominent), actions are decisive (sticky, colored).

---

## 5) Component Inventory (Consolidated)

### Tier 1: Build First (needed by Tier 1 screens)
1. `ScreenShell` (extend existing) — add stickyFooter, form variant
2. `SectionCard` (extend existing) — add danger and gold tones
3. `Pill` (extend existing) — add gold, danger, muted, sky tones
4. `Button` — primary, secondary, outline, danger, ghost variants
5. `StickyFooter` — pinned CTA at bottom of scroll screens
6. `WorkoutCard` — compact workout preview card
7. `Avatar` — circular image with initials fallback
8. `TextInput` — styled input with label, hint, error
9. `EmptyState` — icon + title + message + optional CTA
10. `LoadingState` — centered spinner with label
11. `ErrorState` — error message with retry button

### Tier 2: Build Second (needed by auth + history + leaderboard)
12. `AvatarUploader` — avatar with upload/replace/remove actions
13. `InitialsAvatar` — colored circle with letter(s)
14. `ResultCard` — workout result with score + metadata
15. `LeaderboardRow` — rank + avatar + name + points
16. `SegmentControl` — tab-like toggle for views
17. `ScoreInput` — adaptive input for different score types
18. `TimeInput` — MM:SS picker
19. `NumberStepper` — +/- buttons with number display
20. `TextArea` — multi-line input with label

### Tier 3: Build Third (needed by admin screens)
21. `StatusBadge` — colored status label
22. `DraftCard` — OCR draft preview with status + confidence
23. `AdminActionBar` — sticky bottom action bar
24. `SourceEvidence` — collapsible raw text/screenshot block
25. `ConfidenceIndicator` — visual confidence level
26. `FilterBar` — horizontal scrollable filter pills
27. `ExerciseListItem` — exercise name + type + link
28. `MemberRow` — avatar + name + role
29. `IconButton` — icon-only touchable

### Tier 4: Build As Needed
30. `Toast` — overlay notification
31. `SuccessMessage` — inline success feedback
32. `SelectField` — dropdown picker
33. `DiffBlock` — raw vs parsed comparison
34. `ConfirmationModal` — modal with cancel + confirm

---

## 6) Shared Layout Skeletons

These screens can share the same layout skeleton to reduce engineering work:

| Skeleton | Screens |
|----------|---------|
| Feed + Card List | This Week, History, Admin Workouts, OCR Review Queue, Exercise Library, Import Runs, Members |
| Detail + Sticky CTA | Workout Detail, OCR Draft Detail, Import Run Detail, Member Detail |
| Form + Sticky Submit | Sign In, Complete Profile, Submit Result, Edit Result, Create Workout, Edit Workout, Create Exercise, Edit Exercise, Edit Profile |
| Centered Interstitial | Verify, Welcome, Publish Confirmation |
| Hub + Menu List | Profile Home, Leaderboard Overview, Preferences, Account Settings |

---

## 7) Open Questions, Risks, and Recommendations

### Product Decisions (Confirmed)

1. **Complete Profile is mandatory on first sign-in.** Display name is required before entering the app. Avatar is optional (skippable) during onboarding.

2. **Result logging uses a dedicated screen** (`/workout/[id]/submit`). It deserves focus — the keyboard, score type switching, and notes need space. Inline forms on detail screens create scroll/keyboard conflicts on mobile.

3. **Leaderboard is one screen with SegmentControl** toggling between weekly and monthly views. Per-workout ranking can be accessed from Workout Detail. Three separate tab-level screens is overkill for a small group.

4. **OCR review uses a detail route**, not expandable cards. The amount of evidence (raw text, screenshot, parsed structure, exercise mapping) cannot fit in an expandable card without overwhelming the queue view. Cards in the queue should be compact; detail should be comprehensive.

5. **Admin entry lives on the Profile screen** as admin shortcuts in a distinct pine-toned SectionCard. No separate admin tab in the bottom navigation — it would waste space for non-admin members.

6. **Score types at MVP use dedicated smart inputs (Option A).** Dedicated input widgets for the 3 primary types (`time`, `rounds_reps`, `weight`) with a free-text fallback for `reps`, `distance`, `points`, and `other`. The `scoreHint` from OCR parsing pre-selects which widget to show. See Section 8 for full spec and the score type evolution log.

7. **Welcome screen exists after onboarding.** Brief — one screen explaining the 4 tabs (This Week, History, Leaderboard, Profile) with a "Let's go" CTA. Sets expectations without blocking the user.

### Open Product Decisions

None currently — all Phase A decisions are confirmed.

### UX Risks

1. **Empty state on first launch:** A new user who signs up mid-week may see an empty This Week feed if no workouts are published yet. The empty state must feel intentional, not broken. Include a message like "Workouts are published weekly. Check back soon!" and consider showing a sample or the most recent past workout.

2. **Score type ambiguity:** If the workout doesn't specify a score type (e.g., OCR-imported workouts may not have structured metadata), the Submit Result screen needs a fallback. Consider a "What type of result?" selector as the first step.

3. **OCR confidence visibility:** Showing confidence scores to admins is useful, but the confidence model may not be accurate enough at MVP. Consider starting with a simpler "has warnings" / "looks clean" binary indicator instead of a percentage.

4. **Admin/member boundary:** The app must not feel like two separate products. Admin screens should use the same visual language (same cards, same pills, same type scale) but with additional status and action patterns. Avoid creating a separate "admin theme."

5. **Avatar upload friction:** Image upload on mobile can fail due to permissions, file size, or network issues. The upload flow needs clear error messaging and a graceful fallback to initials avatar. Never leave the user stuck on a broken upload screen.

6. **Leaderboard for small groups:** With fewer than 5-6 members, leaderboard screens can feel sparse. The design should handle small groups gracefully — avoid excessive whitespace or "empty" feelings when there are only 4 rows.

7. **History screen value at launch:** New users will have zero history. The empty state must create anticipation, not disappointment. "Your first result will appear here after you log a workout" with a clear path to This Week.

### Recommendations

1. **Design the empty states first, not last.** Every screen should have its empty state designed alongside the populated state. These are not afterthoughts — they are the first thing new users see.

2. **Build the component library bottom-up.** Start with atoms (Button, Pill, Avatar, TextInput), then molecules (WorkoutCard, LeaderboardRow, StatusBadge), then templates (ScreenShell variants). This order matches the prioritized screen list and maximizes reuse.

3. **Test with real content early.** Mock data should use realistic workout names, exercise counts, and score formats. Avoid lorem ipsum. CrossFit workouts have specific naming patterns ("Fran", "21-15-9", "AMRAP 20") that affect layout.

4. **Keep the admin entry point simple.** A pine-toned card on the Profile screen is enough. Do not add an admin tab or a separate navigation mode. The admin screens are just deeper routes accessible from Profile.

5. **Consider pull-to-refresh everywhere.** This Week, History, Leaderboard, and all admin queue screens should support pull-to-refresh. It is the expected interaction pattern on mobile for data that updates externally.

6. **Plan for offline messaging.** Even if the app doesn't work offline at MVP, screens should show a clear "You're offline" message rather than spinning indefinitely when there is no network. A simple banner at the top of the screen is sufficient.

7. **Use the gold color sparingly.** Gold should mean "you earned this" — top-3 ranks, personal records, achievements. If gold appears everywhere, it loses its meaning.

---

## 8) Naming System for Reusable Templates

For engineering reference, use these template names in code and documentation:

| Template ID | Name | Component |
|-------------|------|-----------|
| `feed` | FeedScreen | ScreenShell + card list |
| `detail` | DetailScreen | ScreenShell + sections + sticky footer |
| `form` | FormScreen | ScreenShell + KeyboardAvoidingView + sticky submit |
| `interstitial` | InterstitialScreen | Centered content, no scroll |
| `hub` | HubScreen | ScreenShell + identity header + menu sections |

These can be implemented as layout wrapper components or simply as documented patterns that screens follow.

---

## 9) Score Type System & Input Spec

### MVP Score Input Widgets

The Submit Result screen adapts its input based on the workout's `score_type`. Three primary types get dedicated widgets; the rest use a guided fallback.

#### Primary types (dedicated widgets)

| Score Type | Widget | Input Fields | Display Format | `primary_value` | `secondary_value` |
|---|---|---|---|---|---|
| `time` | **TimeInput** | MM field + SS field, colon separator | "12:34" | Total seconds (754) | null |
| `rounds_reps` | **RoundsRepsInput** | Rounds stepper + Reps stepper | "3+5" | Rounds (3) | Reps (5) |
| `weight` | **WeightInput** | Number field + unit toggle (kg/lb) | "82.5 kg" | Weight in kg (82.5) | null |

#### Fallback types (guided number/text input)

| Score Type | Widget | Input | Display Format | `primary_value` |
|---|---|---|---|---|
| `reps` | **NumberInput** | Single number field, label "Total reps" | "150 reps" | 150 |
| `distance` | **NumberInput** | Number field + unit label (m/km) | "500m" | Meters (500) |
| `points` | **NumberInput** | Single number field, label "Total points" | "26 pts" | 26 |
| `other` | **TextInput** | Free text field | As entered | null (not rankable) |

#### Widget behavior rules

- The workout's `score_type` field determines which widget to show. If null, show a type selector as the first step.
- The `scoreHint` from OCR parsing is displayed as helper text below the input (e.g., "Record your finish time as MM:SS").
- All results also capture an optional `notes` TextArea (collapsed by default).
- An optional **Rx toggle** ("Completed as prescribed") is shown below the score input when relevant.
- `primary_value` is always numeric and used for leaderboard ranking. For `time`, lower is better. For everything else, higher is better. This ranking direction should be stored per workout or derived from score_type.

#### Ranking direction per type

| Score Type | Ranking Direction | Reason |
|---|---|---|
| `time` | Lower is better | Faster finish = better result |
| `rounds_reps` | Higher is better | More work completed = better result |
| `weight` | Higher is better | Heavier load = better result |
| `reps` | Higher is better | More reps = better result |
| `distance` | Higher is better | More distance = better result |
| `points` | Higher is better | More points = better result |
| `other` | Not rankable | Free text, cannot sort |

### Score Type Evolution Log

This log tracks new workout formats and score patterns observed as the group's exercises evolve. When new patterns appear that don't fit the current input widgets, log them here so the next iteration can account for them.

**Purpose:** As admins review OCR imports and members log results, edge cases will surface — workout types that don't fit neatly into the current 7 score types, or input formats that need refinement. This log captures those observations so they don't get lost.

**How to use:** When you encounter a workout where the score input feels wrong or a member asks "how do I log this?", add an entry below.

| Date | Workout / Exercise | Observed Pattern | Current Score Type Used | Problem / Gap | Suggested Change |
|---|---|---|---|---|---|
| *(example)* | *"EMOM 10: 3 power cleans"* | *No score — completion only* | *other (free text)* | *No "completed" toggle exists* | *Consider adding a `pass/fail` or `completed` score type* |

**Review cadence:** Check this log at the end of each month. If 3+ entries point to the same gap, promote it to a product decision for the next iteration.

---

**Related schema reference:**
- Score type enum: `supabase/migrations/0001_init.sql` line 8
- Result entries table: `supabase/migrations/0001_init.sql` lines 80-92
- OCR score hint extraction: `scripts/story_ocr_prototype.py` lines 410-473
- Mock data score hints: `mobile/src/constants/mock-data.ts`
