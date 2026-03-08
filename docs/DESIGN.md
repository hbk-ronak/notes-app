# Chat Notes — Design Document

**Version 1.0 — Complete Product Specification**

---

## Table of Contents

1. [Product Overview](#1-product-overview)
2. [Design Principles](#2-design-principles)
3. [Visual Design System](#3-visual-design-system)
4. [Information Architecture](#4-information-architecture)
5. [Data Model](#5-data-model)
6. [Component Specifications](#6-component-specifications)
7. [Screen Wireframes — Mobile](#7-screen-wireframes--mobile)
8. [Screen Wireframes — Desktop](#8-screen-wireframes--desktop)
9. [User Flows](#9-user-flows)
10. [Interaction Behaviour](#10-interaction-behaviour)
11. [Empty & Edge States](#11-empty--edge-states)
12. [Accessibility](#12-accessibility)
13. [Privacy & Storage](#13-privacy--storage)

---

## 1. Product Overview

Chat Notes is a personal capture tool. Its central insight is that the fastest way to record a thought is to send it like a message. The UI is borrowed from messaging apps — not for trendiness, but because humans have been trained by years of texting to know exactly how that interface works. It requires zero onboarding.

**The problem it solves:** Most note-taking apps interrupt the capture moment by demanding structure upfront — a title, a folder, a tag — before you've even written anything. Chat Notes collapses the capture flow to two actions: pick a category, write the thought.

**What it is not:** It is not a task manager. It is not a wiki. It is not a search engine over your life. It is an externalisation tool — a place to put thoughts so your brain doesn't have to hold them.

---

## 2. Design Principles

These are the constraints every design decision must pass through, in priority order.

### P1 — Capture speed above all
Every interaction is optimised for getting a thought out fast. Anything that adds friction to the capture moment is wrong, even if it improves the browse/review experience.

### P2 — Category is enough structure
Five fixed categories cover the full range of personal capture modes. No nested folders, no custom tags, no hierarchies. The user should never have to make an organisational decision.

### P3 — The keyboard is sovereign on mobile
The UI must never fight the software keyboard, obscure it, or be displaced by it. The input bar anchors to the bottom of the visible viewport. The chat area compresses. Nothing else moves.

### P4 — Nothing unexpected moves
Layout is stable. The user always knows where the header is, where the input bar is, where the thread list is. Keyboard appearance changes only the chat area height.

### P5 — Low friction, high trust
Delete confirmations name the thread explicitly. The app restores the last open thread. Destructive actions are irreversible and the UI makes this clear.

### P6 — Data is private by default
All data lives on device. No network requests, no accounts, no sync, no telemetry.

---

## 3. Visual Design System

### 3.1 Colour Palette

```
Background (app shell)    #F7F6F3   Warm off-white
Background (sidebar)      #EFEDE9   Slightly darker warm tone
Surface (cards/bubbles)   #FFFFFF   Pure white
Surface (system msgs)     #F0EEE9   Muted warm grey
Ink (primary text)        #1A1917   Near-black, warm
Ink (secondary text)      #6B6864   Medium warm grey
Ink (tertiary/timestamp)  #A8A5A1   Light warm grey
Border / dividers         #E2DED8   Warm light grey
Accent (send button, etc) #1A1917   Same as ink — intentionally monochrome
Category — Captured       #E8F4F0   Teal-tinted surface / #2A9D8F text
Category — Blocked        #FDF0EE   Red-tinted surface / #E76F51 text
Category — Idea           #FEF8EC   Amber-tinted surface / #E9C46A text
Category — Daily          #EEF2FB   Blue-tinted surface / #4A7BC8 text
Category — State          #F4EEF8   Purple-tinted surface / #9B72CF text
Toast — success border    #2A9D8F
Toast — error border      #E76F51
Toast — info border       #A8A5A1
```

Category colours are used only for badges and category pills. User message bubbles are always white. The interface is deliberately near-monochrome; colour is reserved as a semantic signal.

### 3.2 Typography

```
Display / App name     Serif, 20px, weight 700
Sidebar thread title   System sans, 14px, weight 500
Sidebar metadata       System sans, 12px, weight 400, ink-tertiary
Thread header title    System sans, 16px, weight 600
Message text           System sans, 15px, weight 400, line-height 1.5
System message text    System sans, 14px, weight 400, ink-secondary, line-height 1.45
Timestamp              System sans, 11px, weight 400, ink-tertiary
Category badge text    System sans, 11px, weight 600, uppercase, letter-spacing 0.5px
Category pill text     System sans, 13px, weight 500
Input placeholder      System sans, 15px, weight 400, ink-tertiary
Date separator         System sans, 11px, weight 500, ink-tertiary, uppercase
```

Markdown rendering in message text:
- `**bold**` → `font-weight: 600`
- `*italic*` → `font-style: italic`
- `~~strike~~` → `text-decoration: line-through`
- `` `code` `` → monospace font, slight background tint, 13px

### 3.3 Spacing & Sizing

```
Base unit             4px
Sidebar width         280px (desktop, fixed)
Thread header height  56px
Input bar height      min 56px, grows with content
Sidebar item height   min 64px
Message bubble max-width  70% of chat area
Message bubble padding    12px 14px
Message gap (between)     8px
Message gap (date sep)    24px above, 8px below
Category pill height      34px
Category pill padding     0 16px
Border radius (bubbles)   18px (user), 18px (system), 2px inner corner
Border radius (pills)     17px (full rounding)
Border radius (modals)    12px
Border radius (toasts)    8px
```

### 3.4 Iconography

Icons are line-weight, 20×20px display size, 1.5px stroke. No filled icons except in active/selected states.

```
Hamburger / menu      ≡  (3 horizontal lines, 16px wide)
Back arrow            ←  (chevron left)
Edit (pencil)         ✎
Delete (bin)          🗑
Search                ⌕
Send                  ↑  (arrow up, inside a 32px circle)
Close / X             ✕
New chat              +  (inside a 24px circle, or standalone)
```

---

## 4. Information Architecture

```
App
├── Sidebar
│   ├── Header
│   │   ├── App name ("Chat Notes")
│   │   └── New Chat button  [+]
│   ├── Search bar
│   └── Thread list (scrollable)
│       └── Thread item (repeated)
│           ├── Thread title
│           ├── Category badge
│           ├── Message count ("3 messages")
│           └── Actions (on hover/long-press)
│               ├── Edit title  [✎]
│               └── Delete      [🗑]
│
└── Main area
    ├── [Empty state]  — no thread selected
    │   ├── App logo / wordmark
    │   ├── Tagline
    │   └── Category pills (horizontal row)
    │       ├── Captured
    │       ├── Blocked
    │       ├── Idea
    │       ├── Daily
    │       └── State
    │
    └── [Thread state]  — a thread is open
        ├── Thread header
        │   ├── Menu/back button
        │   ├── Thread title (truncated)
        │   └── Category badge
        ├── Chat area (scrollable)
        │   ├── "Start of conversation" indicator
        │   ├── Date separator (as needed)
        │   ├── System prompt bubble
        │   └── User message bubbles (repeated)
        │       ├── Message text (with markdown)
        │       └── Timestamp
        └── Input bar
            ├── Textarea (auto-grows)
            └── Send button
```

---

## 5. Data Model

### Thread

```
id            string    UUID, generated at creation
title         string    Derived from first 60 chars of first message; editable
tag           enum      "captured" | "blocked" | "idea" | "daily" | "state"
createdAt     datetime  ISO 8601
updatedAt     datetime  Updated on each new message
messageCount  number    Maintained as messages are added/deleted
```

Thread title derivation: take the first message text, strip markdown characters, truncate to 60 characters at a word boundary, add ellipsis if truncated.

### Message

```
id          string    UUID
threadId    string    Foreign key → Thread.id
type        enum      "system" | "user"
text        string    Raw text with inline markdown
sentAt      datetime  ISO 8601
```

System messages are created automatically when a thread is started. One system message per thread, always first, always the category prompt. System messages are never editable by the user.

### App State

```
lastActiveThreadId    string | null    Persisted; restored on launch
sidebarOpen           boolean          Mobile only; not persisted (always false on load)
```

### Category Definitions

```
Tag         Display name   Prompt text                  Badge colour
captured    Captured        "What did you capture?"      Teal
blocked     Blocked         "What's blocking you?"       Red
idea        Idea            "What's your idea?"          Amber
daily       Daily           "How was your day?"          Blue
state       State           "What's your current state?" Purple
```

---

## 6. Component Specifications

---

### 6.1 Sidebar

**Container**
- Fixed width 280px on desktop; full width drawer on mobile
- Background: `#EFEDE9`
- Top: app header. Bottom: flush with viewport.
- On mobile: position absolute, z-index above main content, slides in from left edge over 220ms ease-out. Backdrop behind it.

**Sidebar header**
- Height 56px
- Left: app name "Chat Notes" — serif, 18px, weight 700, ink-primary. Tapping this does nothing on desktop. On mobile it closes the sidebar.
- Right: New Chat button — a `+` icon in a 32px circle, ink-primary background, white icon. Tapping this: closes sidebar (mobile), navigates to empty state in main area, clears active thread.
- Divider line (1px, rule colour) below header.

**Search bar**
- Full width minus 16px padding each side.
- Height 36px.
- Background: white. Border-radius: 8px. Border: 1px solid rule colour.
- Placeholder: "Search threads"
- Search icon (⌕) at left inside field, ink-tertiary.
- Real-time filters thread list as user types.
- Matches against: `thread.title` and `thread.tag` (display name).
- Case-insensitive substring match.
- Clearing the field restores the full list.

**Thread list**
- Scrollable, fills remaining sidebar height.
- Sorted by `updatedAt` descending (most recently updated first).
- No section headers or date groupings.
- Padding: 8px top, 0 bottom.

**Thread item**
- Min-height: 64px. Padding: 12px 16px.
- Left side: thread title (full-width), category badge below it, message count below that.
- Right side (desktop): edit and delete icons appear on hover, always 8px from right edge.
- Right side (mobile): edit and delete icons appear via long-press, or as a swipe-left gesture revealing an action strip.
- Active thread: left border 3px solid ink-primary, background white.
- Inactive thread: no border, background transparent.
- Hover (inactive): background `#E8E5E0`.
- Tap: selects thread, closes sidebar on mobile, loads thread in main area.

**Thread item — detail layout:**
```
┌──────────────────────────────────────────┐
│ Thread title (14px, 500, ink-primary)    │ [✎] [🗑]
│ [Captured]  ·  3 messages                │
└──────────────────────────────────────────┘
```
Title truncates to one line with ellipsis.
Category badge: small pill, 11px uppercase text, category colour (background + text).
Message count: "1 message" / "N messages", 12px, ink-tertiary.

**Empty thread list:**
```
        No threads yet.
   Start one by clicking +
```
Centred in the list area. 13px, ink-tertiary.

**No search results:**
```
       No results for "xyz"
```
Centred. 13px, ink-tertiary.

---

### 6.2 Mobile Sidebar Drawer

**Behaviour**
- Hidden by default on mobile. Opens by: tapping the hamburger icon in the thread header, OR swiping right from the left edge of the screen (edge swipe zone: 20px from left).
- Backdrop: full-screen semi-transparent overlay (`rgba(0,0,0,0.35)`) behind the sidebar. Appears simultaneously with the sidebar sliding in.
- Closes by: tapping the backdrop, swiping left on the sidebar, tapping the X inside the sidebar header, or selecting a thread.
- Animation: sidebar translates from `translateX(-100%)` to `translateX(0)` over 220ms ease-out. Backdrop fades in simultaneously.
- Sidebar is 85% of screen width on mobile, max 320px.
- The main content behind the backdrop is not interactive while the sidebar is open.

---

### 6.3 Thread Header

Shown when a thread is open. Hidden in empty state.

**Layout (mobile):**
```
┌──────────────────────────────────────────┐
│ ←/≡   Thread title (truncated)   [badge]│
└──────────────────────────────────────────┘
```
Height: 56px. Background: white. Bottom border: 1px rule colour.

- Left button (32×32px tap target): hamburger icon `≡`. Opens sidebar.
- Title: centred or left-aligned (left-aligned preferred). 16px, weight 600. Truncates to one line with ellipsis if overflow.
- Right: category badge pill. Non-interactive.
- The header does not scroll with the chat area.

**Layout (desktop):**
```
┌──────────────────────────────────────────┐
│  Thread title                    [badge] │
└──────────────────────────────────────────┘
```
No hamburger on desktop (sidebar is always visible). Title left-aligned. 16px, weight 600. Padding: 0 20px.

---

### 6.4 Chat Area

The scrollable region between the thread header and input bar.

- Background: `#F7F6F3` (matches app shell).
- Padding: 16px horizontal, 16px top, 8px bottom.
- When a thread is loaded, scrolls instantly to the bottom. No animation.
- New messages cause the area to scroll to the bottom smoothly (200ms ease).
- Tapping the background (not a bubble) dismisses the keyboard.
- Beginning a scroll dismisses the keyboard.

**Scroll-to-bottom button:**
A small circular button (`↓`, 36×36px) appears anchored to bottom-right of the chat area (above the input bar, 12px margin) when the user has scrolled up and there are newer messages below. Tapping it scrolls to the bottom and dismisses itself.

---

### 6.5 Message Bubbles

**User message (right-aligned):**
```
                    ┌──────────────────────────┐
                    │ Message text goes here   │
                    │                    3:42p │
                    └──────────────────────────┘
```
- Background: `#FFFFFF`
- Border: 1px solid `#E2DED8`
- Border-radius: 18px, with bottom-right corner reduced to 4px (speech bubble tail effect)
- Max-width: 70% of chat area width
- Padding: 12px 14px
- Text: 15px, weight 400, ink-primary, line-height 1.5
- Timestamp: 11px, ink-tertiary, right-aligned below text, margin-top 4px
- Margin: 0 0 8px auto (right-aligned)
- Shadow: `0 1px 2px rgba(0,0,0,0.06)`

**System message (left-aligned):**
```
┌───────────────────────────┐
│ What did you capture?     │
│ 3:41p                     │
└───────────────────────────┘
```
- Background: `#F0EEE9`
- No border
- Border-radius: 18px, with bottom-left corner reduced to 4px
- Max-width: 70%
- Padding: 10px 14px
- Text: 14px, weight 400, ink-secondary, line-height 1.45
- Timestamp: 11px, ink-tertiary, left-aligned
- Margin: 0 auto 8px 0 (left-aligned)

**Markdown rendering in user messages:**
- `**bold**` → renders as bold span, weight 600
- `*italic*` → renders as italic span
- `~~strike~~` → renders with text-decoration: line-through
- `` `code` `` → renders in monospace, 13px, background `#F0EEE9`, padding 1px 4px, border-radius 3px
- No block-level markdown (no headings, no lists, no horizontal rules). These are messages, not documents.

---

### 6.6 Conversation Start Indicator

```
         ─────  Start of conversation  ─────
```
- Appears at the very top of every thread's message list.
- 11px, uppercase, ink-tertiary, letter-spacing 0.5px.
- Horizontal rules either side.
- Margin: 16px bottom.
- Not interactive.

---

### 6.7 Date Separator

```
──────────────  Today  ──────────────
──────────────  Yesterday  ──────────
──────────────  Mon 14 Oct  ──────────
```
- Inserted between messages when the date of `sentAt` changes.
- Format: "Today", "Yesterday", or "Weekday D Mon" for older dates. Older than 1 year: "D Mon YYYY".
- 11px, uppercase, ink-tertiary, letter-spacing 0.5px.
- Margin: 16px top, 8px bottom.
- Horizontal rules either side.
- Not interactive.

---

### 6.8 Input Bar

The input bar is always visible when a thread is open. It anchors to the bottom of the visible viewport — it does not scroll with the chat area and does not move when the keyboard appears.

**Layout:**
```
┌──────────────────────────────────────────────────────────┐
│  ┌──────────────────────────────────┐                    │
│  │ Type a message...                │   (↑)              │
│  └──────────────────────────────────┘                    │
└──────────────────────────────────────────────────────────┘
```

- Background: white. Top border: 1px rule colour.
- Padding: 10px 12px.
- Internal layout: textarea on the left, send button on the right. Both vertically centred.
- Total minimum height: 56px.

**Textarea:**
- Background: `#F7F6F3`. Border: 1px solid `#E2DED8`. Border-radius: 18px.
- Padding: 10px 14px.
- Font: 15px, weight 400.
- Placeholder: the category's prompt text (e.g., "What did you capture?"). Shown when textarea is empty. Ink-tertiary colour.
- Min-height: 36px (one line). Grows vertically with content up to a max-height of 120px (approx. 5 lines), then scrolls internally.
- No resize handle.
- On thread load: does not auto-focus on mobile (would open keyboard unexpectedly). Does auto-focus on desktop.

**Send button:**
- 36×36px circle. Background: ink-primary (`#1A1917`). Icon: `↑` white, 18px.
- Margin-left: 8px.
- Disabled state (empty textarea or whitespace-only): background `#D5D3CF`, cursor not-allowed.
- Active/pressed state: scale(0.92) for 100ms.
- Hover state (desktop): background `#333230`.

**Sending:**
- Mobile: tap send button. The keyboard's return key is labelled "Send" (via `enterkeyhint="send"`) and triggers send.
- Desktop: Enter key sends. Shift+Enter inserts newline.
- On send: textarea clears, new message appears in chat area, chat scrolls to new message, textarea retains focus.
- Empty or whitespace-only messages: send button is disabled. Enter key on desktop inserts newline.

---

### 6.9 Category Pills (Empty State)

Shown only in the empty state, above the input bar.

```
[ Captured ]  [ Blocked ]  [ Idea ]  [ Daily ]  [ State ]
```

- Single horizontal row. Scrolls horizontally if needed. Never wraps.
- Each pill: height 34px, padding 0 16px, border-radius 17px.
- Default state: background white, border 1px solid rule colour, text ink-secondary, 13px, weight 500.
- Hover: background category-tint, border-color category-text-colour.
- Each pill has its category colour on hover and after selection feedback.
- On tap: creates a new thread with that category. Transitions to thread state. System message appears. Input bar focuses.
- Scrollable container: padding 0 16px. Hides scrollbar visually. Touch-scrollable.

---

### 6.10 Empty State

Shown in the main area when no thread is selected.

```
              ✦

         Chat Notes

    Pick a category to begin.

[ Captured ] [ Blocked ] [ Idea ] [ Daily ] [ State ]
```

- The `✦` is a decorative glyph (or simple logomark). 24px, ink-tertiary.
- "Chat Notes": serif, 22px, weight 700, ink-primary.
- Subtitle: 14px, weight 400, ink-tertiary.
- The category pills sit below this block, centred or flush to their scroll container.
- On desktop: the entire block is vertically centred in the main area, with the pills horizontally centred.
- On mobile: the block is vertically centred in the space above the input bar.
- Input bar is visible in empty state. Textarea is disabled (no thread open). Send button is disabled. Placeholder reads: "Pick a category above to start".

---

### 6.11 Edit Thread Title Modal

Triggered by tapping ✎ on a thread in the sidebar.

**Layout:**
```
┌───────────────────────────────────┐
│  Rename thread                    │
│                                   │
│  ┌─────────────────────────────┐  │
│  │ Current title               │  │
│  └─────────────────────────────┘  │
│                                   │
│            [Cancel]  [Save]        │
└───────────────────────────────────┘
```

- Backdrop: full-screen semi-transparent (`rgba(0,0,0,0.4)`), blurred behind modal.
- Modal: white, border-radius 12px, padding 24px, max-width 360px, centred.
- Title: "Rename thread", 16px, weight 600.
- Input field: full width, 40px height, border 1px rule colour, border-radius 8px, padding 0 12px, 15px. Pre-filled with current title, all selected on open.
- Buttons: right-aligned. "Cancel" is text button (ink-secondary). "Save" is filled button (ink-primary bg, white text, border-radius 8px, padding 8px 20px).
- Save is disabled if the field is empty or unchanged.
- Save action: updates `thread.title`, closes modal, shows success toast "Thread renamed".
- Cancel: closes modal, no changes.
- On mobile: if keyboard opens, modal repositions to upper 40% of screen so the keyboard doesn't cover the input.
- Escape key closes modal. Tapping backdrop closes modal.

---

### 6.12 Delete Thread Modal

Triggered by tapping 🗑 on a thread in the sidebar.

**Layout:**
```
┌───────────────────────────────────┐
│  Delete thread?                   │
│                                   │
│  "Interesting thought about X"    │
│  will be permanently deleted.     │
│  This cannot be undone.           │
│                                   │
│            [Cancel]  [Delete]     │
└───────────────────────────────────┘
```

- Same modal container as edit modal.
- Title: "Delete thread?", 16px, weight 600.
- Body: the thread title is shown in quotes, bold. "will be permanently deleted. This cannot be undone." — 14px, ink-secondary.
- "Delete" button: background `#E76F51` (red), white text. On hover: `#D4613F`.
- Delete action: removes thread and all its messages, closes modal, navigates to empty state if the deleted thread was active, shows success toast "Thread deleted".
- If only one thread remains and it is deleted, empty state is shown.

---

### 6.13 Toast Notifications

```
                           ┌────────────────────┐
                           │▌ Thread renamed     │
                           └────────────────────┘
```

- Position: fixed, bottom-right of screen. On mobile: above the input bar (bottom offset = input bar height + 12px). On desktop: 20px from bottom, 20px from right.
- Width: auto, max 280px. Min 200px.
- Background: white. Border-radius 8px. Box-shadow: `0 4px 12px rgba(0,0,0,0.12)`.
- Left border: 4px solid, colour depends on type:
  - Info: `#A8A5A1`
  - Success: `#2A9D8F`
  - Error: `#E76F51`
- Text: 13px, weight 500, ink-primary. Padding: 12px 16px.
- Entrance: slides in from right (`translateX(110%)` to `translateX(0)`) over 220ms ease-out.
- Auto-dismisses after 3000ms with fade-out over 200ms.
- Multiple toasts stack vertically (gap: 8px). LIFO — newest on top.
- Tapping a toast dismisses it immediately.

---

## 7. Screen Wireframes — Mobile

All mobile wireframes assume a 390×844px viewport (iPhone 14 scale). Safe area insets apply at top and bottom.

---

### 7.1 Empty State — Mobile

```
┌─────────────────────────────────────┐
│▓▓▓▓▓▓▓▓▓▓▓▓ status bar ▓▓▓▓▓▓▓▓▓▓▓│  ← safe area top
├─────────────────────────────────────┤
│                                     │
│                                     │
│                                     │
│                                     │
│               ✦                     │
│                                     │
│           Chat Notes                │
│                                     │
│     Pick a category to begin.       │
│                                     │
│                                     │
│                                     │
│                                     │
├─────────────────────────────────────┤
│ [Captured][Blocked][Idea][Daily]▶   │  ← category pills, horizontal scroll
├─────────────────────────────────────┤
│  ┌─────────────────────────────┐    │
│  │ Pick a category above...    │ (↑)│  ← input bar, disabled
│  └─────────────────────────────┘    │
├─────────────────────────────────────┤
│▓▓▓▓▓▓▓▓▓▓▓ home bar ▓▓▓▓▓▓▓▓▓▓▓▓▓▓│  ← safe area bottom
└─────────────────────────────────────┘
```

Notes:
- App name and tagline are vertically centred in the available space (between top safe area and category pills).
- Category pills sit in a strip above the input bar, always visible.
- Input bar is present but visually dimmed; textarea is non-interactive.

---

### 7.2 Thread State — Mobile (keyboard closed)

```
┌─────────────────────────────────────┐
│▓▓▓▓▓▓▓▓▓▓▓▓ status bar ▓▓▓▓▓▓▓▓▓▓▓│
├─────────────────────────────────────┤
│ ≡   My thread title     [Captured] │  ← thread header (56px)
├─────────────────────────────────────┤
│                                     │
│   ─────  Start of conversation  ── │
│                                     │
│  ┌────────────────────┐             │
│  │ What did you       │             │  ← system message (left)
│  │ capture?    3:40p  │             │
│  └────────────────────┘             │
│                                     │
│    ─────────────  Today  ─────────  │
│                                     │
│              ┌──────────────────┐   │
│              │ I saw something  │   │  ← user message (right)
│              │ interesting on   │   │
│              │ the train  3:41p │   │
│              └──────────────────┘   │
│                                     │
│              ┌──────────────────┐   │
│              │ Another thought  │   │
│              │           3:43p  │   │
│              └──────────────────┘   │
│                                     │  ← chat area fills this space
│                                     │
│                                     │
├─────────────────────────────────────┤
│  ┌─────────────────────────────┐    │
│  │ What did you capture?       │(↑) │  ← input bar
│  └─────────────────────────────┘    │
├─────────────────────────────────────┤
│▓▓▓▓▓▓▓▓▓▓▓ home bar ▓▓▓▓▓▓▓▓▓▓▓▓▓▓│
└─────────────────────────────────────┘
```

---

### 7.3 Thread State — Mobile (keyboard open)

```
┌─────────────────────────────────────┐
│▓▓▓▓▓▓▓▓▓▓▓▓ status bar ▓▓▓▓▓▓▓▓▓▓▓│
├─────────────────────────────────────┤
│ ≡   My thread title     [Captured] │  ← thread header (unchanged)
├─────────────────────────────────────┤
│                                     │
│              ┌──────────────────┐   │
│              │ Another thought  │   │  ← chat area compressed
│              │           3:43p  │   │
│              └──────────────────┘   │
│                                     │  ← minimal chat space visible
├─────────────────────────────────────┤
│  ┌─────────────────────────────┐    │
│  │ |                           │(↑) │  ← input bar, directly above keyboard
│  └─────────────────────────────┘    │
├─────────────────────────────────────┤
│▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│
│                                     │
│              KEYBOARD               │
│                                     │
│▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│
└─────────────────────────────────────┘
```

Notes:
- Thread header: position unchanged.
- Chat area: height shrinks. User can scroll within it.
- Input bar: sticks directly above the keyboard. Does not move.
- Category pills: hidden (not shown in thread state).
- The input bar must use `position: fixed` with `bottom` adjusted to keyboard height via `visualViewport` API, OR the layout must use `height: 100dvh` with `display: flex; flex-direction: column` so the keyboard pushes the flex layout up correctly.

---

### 7.4 Sidebar Open — Mobile

```
┌────────────────┬────────────────────┐
│▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│░░░░░░░░░░░░░░░░░░░│  ← backdrop (right side)
├────────────────┤░░░░░░░░░░░░░░░░░░░│
│  Chat Notes  + │░░░░░░░░░░░░░░░░░░░│  ← sidebar header
├────────────────┤░░░░░░░░░░░░░░░░░░░│
│ ⌕ Search...    │░░░░░░░░░░░░░░░░░░░│  ← search bar
├────────────────┤░░░░░░░░░░░░░░░░░░░│
│ My note title  │░░░░░░░░░░░░░░░░░░░│
│ [Captured] 3↑  │░░░░░░░░░░░░░░░░░░░│  ← thread item (active)
├────────────────┤░░░░░░░░░░░░░░░░░░░│
│ Another thread │░░░░░░░░░░░░░░░░░░░│
│ [Blocked] 1↑   │░░░░░░░░░░░░░░░░░░░│  ← thread item (inactive)
├────────────────┤░░░░░░░░░░░░░░░░░░░│
│ Yet another    │░░░░░░░░░░░░░░░░░░░│
│ [Idea] 7↑      │░░░░░░░░░░░░░░░░░░░│
│                │░░░░░░░░░░░░░░░░░░░│
│                │░░░░░░░░░░░░░░░░░░░│
└────────────────┴────────────────────┘
```

Notes:
- Sidebar: ~85% of screen width, slides from left.
- Backdrop: semi-transparent dark overlay fills remaining screen. Tapping it closes sidebar.
- Active thread item has a left accent border.
- `↑` in the wireframe represents message count shorthand (in implementation: "3 messages").

---

### 7.5 Thread Item — Actions (Mobile, swipe reveal)

```
Before swipe:
┌────────────────────────────────┐
│ My note title                  │
│ [Captured]  ·  3 messages      │
└────────────────────────────────┘

After swipe left:
┌────────────────────────────┬──┬──┐
│ My note title              │✎ │🗑 │
│ [Captured]  ·  3 messages  │  │  │
└────────────────────────────┴──┴──┘
                              ↑edit ↑delete
                              (teal)(red)
```

- Swipe left reveals two fixed-width action strips (44px each).
- Edit strip: teal background (`#2A9D8F`), white pencil icon.
- Delete strip: red background (`#E76F51`), white bin icon.
- Tapping either strip triggers the appropriate modal.
- Swiping right (or tapping elsewhere) closes the action strip.
- Only one thread item can have its action strip open at a time.

---

### 7.6 Delete Confirmation Modal — Mobile

```
┌─────────────────────────────────────┐
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│░░  ┌───────────────────────────┐ ░░│
│░░  │  Delete thread?           │ ░░│
│░░  │                           │ ░░│
│░░  │  "My note title about     │ ░░│
│░░  │  an interesting thing"    │ ░░│
│░░  │  will be permanently      │ ░░│
│░░  │  deleted. This cannot     │ ░░│
│░░  │  be undone.               │ ░░│
│░░  │                           │ ░░│
│░░  │  [  Cancel  ] [ Delete ]  │ ░░│
│░░  └───────────────────────────┘ ░░│
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
└─────────────────────────────────────┘
```

- Modal is horizontally centred, vertically centred.
- Thread title is shown in quotes, bolded.
- "Delete" button is red. "Cancel" is a ghost button.

---

### 7.7 Edit Title Modal — Mobile

```
┌─────────────────────────────────────┐
│░░  ┌───────────────────────────┐ ░░│  ← modal at top of screen
│░░  │  Rename thread            │ ░░│     (keyboard pushed up from bottom)
│░░  │                           │ ░░│
│░░  │  ┌─────────────────────┐  │ ░░│
│░░  │  │ My note title       │  │ ░░│  ← pre-filled, text selected
│░░  │  └─────────────────────┘  │ ░░│
│░░  │                           │ ░░│
│░░  │     [ Cancel ] [ Save ]   │ ░░│
│░░  └───────────────────────────┘ ░░│
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
├─────────────────────────────────────┤
│▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│
│                                     │
│              KEYBOARD               │
│                                     │
└─────────────────────────────────────┘
```

Notes:
- When the text input inside the modal focuses, the keyboard opens.
- The modal repositions to the upper portion of the screen (top 40%) so it is not covered.

---

### 7.8 Toast — Mobile

```
┌─────────────────────────────────────┐
│ ≡   My thread title     [Captured] │
├─────────────────────────────────────┤
│                                     │
│                                     │
│              [chat area]            │
│                                     │
│                                     │
├─────────────────────────────────────┤
│  ┌─────────────────────────────┐    │
│  │ What did you capture?       │(↑) │
│  └─────────────────────────────┘    │
│                     ┌─────────────┐ │
│                     │▌ Renamed   │ │  ← toast, above input bar
│                     └─────────────┘ │
└─────────────────────────────────────┘
```

---

## 8. Screen Wireframes — Desktop

Desktop assumes ≥1024px width. Sidebar always visible. No drawer behaviour.

---

### 8.1 Full Layout — Desktop, Empty State

```
┌────────────────────────────────────────────────────────────────┐
│ ┌──────────────┬─────────────────────────────────────────────┐ │
│ │ Chat Notes + │                                             │ │
│ ├──────────────┤                                             │ │
│ │ ⌕ Search...  │               ✦                            │ │
│ ├──────────────┤                                             │ │
│ │              │           Chat Notes                        │ │
│ │ (no threads) │                                             │ │
│ │              │      Pick a category to begin.              │ │
│ │   No threads │                                             │ │
│ │   yet.       │  [Captured][Blocked][Idea][Daily][State]    │ │
│ │   Start one  │                                             │ │
│ │   with +     │                                             │ │
│ │              ├─────────────────────────────────────────────┤ │
│ │              │  ┌─────────────────────────────────────┐   │ │
│ │              │  │ Pick a category above...         (↑)│   │ │
│ │              │  └─────────────────────────────────────┘   │ │
│ └──────────────┴─────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────┘
  ←── 280px ──→ ←──────────── remaining width ───────────────→
```

---

### 8.2 Full Layout — Desktop, Thread Open

```
┌────────────────────────────────────────────────────────────────┐
│ ┌──────────────┬─────────────────────────────────────────────┐ │
│ │ Chat Notes + │  Thread title here              [Captured]  │ │
│ ├──────────────┼─────────────────────────────────────────────┤ │
│ │ ⌕ Search...  │                                             │ │
│ ├──────────────┤  ────  Start of conversation  ────          │ │
│ │●My thread    │                                             │ │ ← active thread (bullet)
│ │ [Captured] 3 │  ┌─────────────────────┐                   │ │
│ ├──────────────┤  │ What did you        │                   │ │
│ │ Another one  │  │ capture?   10:20a   │                   │ │
│ │ [Blocked]  1 │  └─────────────────────┘                   │ │
│ ├──────────────┤                                             │ │
│ │ Idea thread  │          ─────────── Today ─────────        │ │
│ │ [Idea]     7 │                                             │ │
│ │              │                    ┌───────────────────┐   │ │
│ │              │                    │ Saw something     │   │ │
│ │              │                    │ interesting 10:21a│   │ │
│ │              │                    └───────────────────┘   │ │
│ │              │                                             │ │
│ │              │                    ┌───────────────────┐   │ │
│ │              │                    │ Another thought   │   │ │
│ │              │                    │            10:43a │   │ │
│ │              │                    └───────────────────┘   │ │
│ │              │                                             │ │
│ │              ├─────────────────────────────────────────────┤ │
│ │              │  ┌─────────────────────────────────────┐   │ │
│ │              │  │ What did you capture?            (↑)│   │ │
│ │              │  └─────────────────────────────────────┘   │ │
│ └──────────────┴─────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────┘
```

---

### 8.3 Desktop — Thread Item Hover State

```
┌──────────────────────────┐
│ Thread title here    ✎ 🗑│  ← edit and delete icons appear on hover
│ [Captured]  ·  3 msgs    │
└──────────────────────────┘
```

- On hover, ✎ and 🗑 fade in (opacity 0 → 1, 150ms).
- They are positioned at the right edge of the thread item.
- Clicking ✎ opens the rename modal. Clicking 🗑 opens the delete modal.
- The icons each have a 32×32px tap target.

---

### 8.4 Desktop — Multi-line Input

```
┌──────────────────────────────────────────────────────┐
│  ┌────────────────────────────────────────────┐      │
│  │ This is the first line of a longer note    │      │
│  │ and here is a second line                  │  (↑) │
│  │ and a third line showing it grows          │      │
│  └────────────────────────────────────────────┘      │
└──────────────────────────────────────────────────────┘
```

- Textarea grows from 1 line (36px) to max 5 lines (120px), then scrolls.
- The input bar's total height grows accordingly.
- The chat area height shrinks to compensate (they share the available space between header and viewport bottom).

---

## 9. User Flows

---

### 9.1 First Launch

```
App launches
     │
     ▼
Empty state shown
(no threads in storage)
     │
User taps a category pill, e.g. "Idea"
     │
     ▼
New thread created with:
  - id: UUID
  - tag: "idea"
  - title: "(pending first message)"
  - createdAt: now
  - messageCount: 0

Thread header appears with tag badge.
System message appears in chat:
  "What's your idea?"
Input bar focuses (desktop only).
Textarea placeholder: "What's your idea?"
     │
User types a note and taps Send
     │
     ▼
User message is saved:
  - id: UUID
  - threadId: thread.id
  - type: "user"
  - text: typed content
  - sentAt: now

Thread is updated:
  - title: first 60 chars of message
  - messageCount: 1
  - updatedAt: now

Thread appears in sidebar (top of list).
Message appears in chat. Chat scrolls down.
Input bar clears. Focus retained.
```

---

### 9.2 Adding to an Existing Thread

```
Thread is open (from sidebar or previous flow)
     │
User types in input bar and sends
     │
     ▼
New user message saved.
Thread updatedAt updated.
Thread moves to top of sidebar list.
Message appears in chat.
```

---

### 9.3 Starting a New Thread from an Open Thread

```
User is viewing a thread
     │
User taps "+" in sidebar header
     │
     ▼
Empty state loads in main area.
Active thread is deselected in sidebar.
lastActiveThreadId cleared.
Category pills shown.
     │
User taps a category pill
     │
(→ continues from Flow 9.1, "new thread created")
```

---

### 9.4 Returning to a Thread

```
App launches with lastActiveThreadId = "abc-123"
     │
     ▼
Thread "abc-123" is loaded automatically.
All messages shown, scrolled to bottom.
Thread highlighted in sidebar.
     │
OR:
     │
User opens sidebar (mobile: tap ≡, or swipe; desktop: always visible)
User taps a different thread item
     │
     ▼
That thread loads. Messages shown. Scrolled to bottom.
Sidebar closes (mobile). Previous thread deselected.
lastActiveThreadId updated.
```

---

### 9.5 Searching Threads

```
User opens sidebar
     │
User taps search bar and types
     │
     ▼
Thread list filters in real time:
  - Match: thread.title contains query (case-insensitive)
  - Match: thread tag display name contains query
  - Non-matching threads hidden

If no matches: "No results for '[query]'" shown.
     │
User clears search bar (tap X or delete all text)
     │
     ▼
Full thread list restored.
```

---

### 9.6 Renaming a Thread

```
User hovers over thread item (desktop) or swipe-reveals actions (mobile)
User taps ✎
     │
     ▼
Rename modal opens.
Input field pre-filled with current title, text selected.
     │
User edits title and taps Save
     │
     ▼
thread.title updated.
Modal closes.
Thread item in sidebar updates immediately.
Thread header updates if this thread is active.
Toast: "Thread renamed" (success).
```

---

### 9.7 Deleting a Thread

```
User taps 🗑 on a thread
     │
     ▼
Delete confirmation modal opens.
Thread title shown in quotes.
     │
User taps Delete
     │
     ▼
Thread and all its messages removed from storage.
Modal closes.
If the deleted thread was active: main area shows empty state.
If another thread was active: it remains open.
Toast: "Thread deleted" (success).
Sidebar updates immediately.
```

---

## 10. Interaction Behaviour

### 10.1 Keyboard Handling (Mobile)

The software keyboard's appearance and disappearance must never move the thread header or cause content to jump unexpectedly.

**Recommended implementation approach:**
- The app shell uses `height: 100dvh` (dynamic viewport height) as its root container.
- Use a flex column layout: header (fixed height) → chat area (flex-grow: 1, overflow-y: auto) → input bar (fixed height).
- When the keyboard opens, `100dvh` shrinks to exclude the keyboard area. The chat area shrinks; the input bar stays at the bottom.
- Alternatively: use `window.visualViewport` to track `offsetTop` and `height` and reposition the input bar absolutely.
- Do NOT use `position: fixed; bottom: 0` on the input bar without adjusting for keyboard height — on iOS this fails.
- The `inputmode` on the textarea should be `text`. The `enterkeyhint` should be `send`.

**Dismissing the keyboard:**
- Tapping the chat background: call `.blur()` on the textarea.
- Starting a scroll gesture in the chat area: call `.blur()` on the textarea.

### 10.2 Scroll Behaviour

- Thread load: scroll chat area to bottom instantly (no animation). `scrollTop = scrollHeight`.
- New message sent: scroll to bottom smoothly (`scroll-behavior: smooth` or explicit `scrollTo` with behaviour smooth).
- New message received (future feature placeholder): same as sent.
- Scroll-to-bottom button: appears when `scrollTop < scrollHeight - clientHeight - 100`. Disappears when scrolled to within 100px of bottom.

### 10.3 Thread Switching

- Switching threads: previous thread's scroll position is not saved. New thread always loads at the bottom.
- Thread switching is instant. No loading animation.

### 10.4 Textarea Behaviour

- Auto-grow: listen to `input` event. Set height to `auto`, then set height to `scrollHeight`. Cap at `max-height: 120px`.
- When max-height is reached, `overflow-y: auto` enables internal scroll.
- On message send: reset height to `auto` (returns to one line).

### 10.5 Send Behaviour

- Desktop Enter key: send. Check: `event.key === 'Enter' && !event.shiftKey`.
- Desktop Shift+Enter: insert newline. The default textarea behaviour handles this.
- Mobile: send button only. The virtual keyboard return key triggers `enterkeyhint="send"` which on some platforms triggers a "submit" event — listen for this and send.
- Disable send button: `textarea.value.trim() === ''`.

### 10.6 Thread Title Derivation

```
1. Take first message text.
2. Strip markdown characters: remove **, *, ~~, `, #.
3. Collapse whitespace.
4. Truncate to 60 characters at last word boundary before limit.
5. If truncated: append "…".
6. If empty after stripping: use "Untitled note".
```

### 10.7 App State Persistence

- Use `localStorage` (or equivalent device storage).
- Save `lastActiveThreadId` whenever the active thread changes.
- On launch: read `lastActiveThreadId`. If it exists and the thread exists in storage, load it. Otherwise, show empty state.
- Threads and messages are stored in a local structured format (e.g., IndexedDB for larger data, or localStorage for simplicity). Prefer IndexedDB for thread/message storage to avoid size limits.

### 10.8 IndexedDB Schema (suggested)

```
Database: "chatnotes-db"
Version: 1

Object store: "threads"
  keyPath: "id"
  Indexes:
    - "updatedAt" (for sorted thread list)
    - "tag" (for potential future filtering)

Object store: "messages"
  keyPath: "id"
  Indexes:
    - "threadId" (for loading a thread's messages)
    - "sentAt" (for chronological ordering)
```

---

## 11. Empty & Edge States

### 11.1 First Launch, No Threads
- Main area: empty state with category pills.
- Sidebar thread list: "No threads yet. Start one with +" message.

### 11.2 All Threads Deleted
- Same as first launch.

### 11.3 Active Thread Deleted
- Main area transitions to empty state.
- `lastActiveThreadId` cleared.

### 11.4 Search With No Results
```
        ─────────────────────────
          No results for "xyz"
        ─────────────────────────
```
Centred in thread list area. 13px, ink-tertiary. The search bar retains focus.

### 11.5 Very Long Thread Title (sidebar)
- Truncated to one line with ellipsis. Full title visible in thread header and modal.

### 11.6 Very Long Message
- The message bubble expands to max-width (70% of chat area) and grows vertically. No horizontal scroll. Text wraps.

### 11.7 Very Short Message (single word)
- Bubble wraps to fit the content. Min-width: 80px (so timestamp doesn't overflow awkwardly). If message text is shorter than timestamp, the bubble width is set by the timestamp row.

### 11.8 Rapid Sending (multiple messages in quick succession)
- Each message appears as it is sent. No batching or queuing. The textarea is cleared and focused immediately after each send, so the user can type the next message without waiting.

### 11.9 Only One Thread Exists
- The sidebar shows it. The thread can be deleted (with confirmation). After deletion, empty state is shown.

### 11.10 Thread With Only the System Message (no user messages)
- This state only exists transiently — the thread is created when a category is selected, but if the user navigates away without sending, the thread should be discarded. 
- **Rule:** A thread is only persisted to storage when the first user message is sent. Before that, it exists only in transient app state. If the user starts a new thread (taps + or selects a category) without sending a message, the previous unsent thread is discarded silently.

---

## 12. Accessibility

### 12.1 Keyboard Navigation (Desktop)

```
Tab order (empty state):
  New Chat button → Search bar → Category pills (one tab stop, arrow keys to move) → Input bar

Tab order (thread state):
  Menu/hamburger button → Input bar textarea → Send button
  (Thread list is accessible via Tab when sidebar is focused)
```

### 12.2 ARIA Roles and Labels

- Sidebar: `role="navigation"` with `aria-label="Thread list"`.
- Thread list: `role="list"`. Thread items: `role="listitem"`.
- Active thread item: `aria-current="true"`.
- Chat area: `role="log"` with `aria-live="polite"` and `aria-label="Conversation"`. This causes new messages to be announced to screen readers without interrupting.
- System messages and user messages: `role="article"` inside the log.
- Send button: `aria-label="Send message"`. When disabled: `aria-disabled="true"`.
- Category pills: `role="group"` with `aria-label="Categories"`. Each pill: `role="button"`.
- Modals: `role="dialog"` with `aria-modal="true"` and `aria-labelledby` pointing to the modal title.
- Delete confirmation: `aria-describedby` points to the warning text.
- Toast container: `role="status"` with `aria-live="polite"`.

### 12.3 Focus Management

- On modal open: focus moves to the first interactive element inside the modal.
- On modal close: focus returns to the element that triggered the modal.
- On sidebar close (mobile): focus returns to the hamburger button.
- Focus trap inside modals: Tab and Shift+Tab cycle within the modal. Focus does not escape to the page behind.
- Escape key: closes modals and the mobile sidebar.

### 12.4 Colour Contrast

All text meets WCAG AA contrast ratios:
- Ink-primary (`#1A1917`) on backgrounds: ≥ 7:1 (AAA).
- Ink-secondary (`#6B6864`) on white: ≥ 4.5:1 (AA).
- Category badge text on category tint backgrounds: verified ≥ 4.5:1.

### 12.5 Touch Target Sizes

All interactive elements: minimum 44×44px touch target on mobile. Visual size may be smaller (e.g. a 20px icon) with padding extending the target.

### 12.6 Reduced Motion

Respect `prefers-reduced-motion: reduce`:
- Sidebar animation: replace slide with instant show/hide.
- Toast animation: replace slide with fade only.
- Scroll-to-bottom: use instant scroll instead of smooth.

---

## 13. Privacy & Storage

- All data is stored locally on the device using the browser's built-in storage APIs (IndexedDB for structured thread/message data, localStorage for app state).
- No network requests are made by the app at any time, except to load the application itself.
- No analytics, crash reporting, or telemetry.
- No user accounts, email addresses, or identifying information of any kind.
- The app does not use cookies.
- Data can be cleared by the user through the browser's "Clear site data" mechanism. A future "Export" feature (not in v1) would allow data backup.
- No third-party scripts or CDN-loaded resources that could observe usage.

---

## Appendix A — Category Reference

| Tag | Display name | Prompt text | Badge background | Badge text |
|---|---|---|---|---|
| `captured` | Captured | What did you capture? | `#E8F4F0` | `#2A9D8F` |
| `blocked` | Blocked | What's blocking you? | `#FDF0EE` | `#E76F51` |
| `idea` | Idea | What's your idea? | `#FEF8EC` | `#B68D2A` |
| `daily` | Daily | How was your day? | `#EEF2FB` | `#4A7BC8` |
| `state` | State | What's your current state? | `#F4EEF8` | `#9B72CF` |

---

## Appendix B — Responsive Breakpoints

```
Mobile      < 768px     Drawer sidebar, full-screen views
Tablet      768–1023px  Drawer sidebar, wider chat area
Desktop     ≥ 1024px    Fixed sidebar (280px), persistent
```

At tablet width (768–1023px): the sidebar behaves as a drawer (same as mobile) but the main area benefits from the extra width. Category pills do not need to scroll horizontally at this width.

---

## Appendix C — Animation Timing Reference

```
Sidebar slide in/out         220ms ease-out
Backdrop fade in/out         200ms ease
Toast slide in               220ms ease-out
Toast fade out               200ms ease
Thread item action reveal    180ms ease-out
Scroll-to-bottom button      150ms opacity fade
Send button press            100ms scale(0.92)
Icon hover (edit/delete)     150ms opacity
Modal appear                 180ms ease-out (scale from 0.96 + fade)
Modal dismiss                140ms ease-in (scale to 0.96 + fade)
```

---

*End of document.*