# Chat Notes — Technical Design Document

**Version 1.0 — Implementation Specification**

---

## Table of Contents

1. [Technology Decision](#1-technology-decision)
2. [Project Structure](#2-project-structure)
3. [Dependency Inventory](#3-dependency-inventory)
4. [Data Layer](#4-data-layer)
5. [State Management](#5-state-management)
6. [Navigation Architecture](#6-navigation-architecture)
7. [Component Architecture](#7-component-architecture)
8. [Platform Adaptation Layer](#8-platform-adaptation-layer)
9. [Keyboard Handling](#9-keyboard-handling)
10. [Storage Implementation](#10-storage-implementation)
11. [Theming System](#11-theming-system)
12. [Markdown Rendering](#12-markdown-rendering)
13. [Animation System](#13-animation-system)
14. [Accessibility Implementation](#14-accessibility-implementation)
15. [Build & Deployment](#15-build--deployment)
16. [Testing Strategy](#16-testing-strategy)
17. [Implementation Order](#17-implementation-order)

---

## 1. Technology Decision

### 1.1 Framework: React Native with Expo

**React Native + Expo** is the correct choice for this project. The rationale:

**Cross-platform reach:** A single codebase targets iOS, Android, and Web. Expo's managed workflow handles native build tooling for iOS and Android without requiring Xcode or Android Studio proficiency for the initial build, while still allowing ejection to bare workflow if native modules are ever needed.

**Behavioural consistency:** React Native renders native UI primitives on iOS and Android (not WebViews), meaning scroll physics, keyboard behaviour, and gesture response feel native on each platform. On Web, React Native for Web maps components to DOM equivalents. This is a critical requirement given how sensitive this app is to keyboard interaction.

**Ecosystem maturity:** React Native has the deepest ecosystem of any cross-platform framework. Every capability this app needs — local storage, navigation, gestures, animations — has a well-maintained, production-grade solution.

**Why not alternatives:**

- **Flutter:** Renders its own widget tree via Skia/Impeller, which means consistent rendering but non-native feel, particularly for text input and scroll physics. The keyboard avoidance behaviour on iOS with Flutter is notoriously tricky. For a text-heavy, keyboard-first app this is a meaningful risk.
- **Capacitor / Ionic:** WebView-based. Scroll and keyboard behaviour is approximated, not native. Fails the consistency requirement.
- **Tauri / Electron:** Desktop + Web only. Not iOS/Android.
- **Native (Swift + Kotlin):** Two codebases, double the maintenance surface.

### 1.2 Expo Configuration

Use the **Expo managed workflow** with the following Expo SDK target: **Expo SDK 51** (latest stable at time of writing). Do not eject to bare workflow unless a required native module has no Expo equivalent.

Enable **New Architecture** (`newArchEnabled: true` in `app.json`). The new React Native architecture (Fabric renderer + JSI) gives better performance for animations and gesture handling — both critical to this app's feel.

**Expo Router** (file-based routing, built on React Navigation) is used for navigation. It provides deep linking, typed routes, and a simpler mental model than manually configuring React Navigation stacks.

---

## 2. Project Structure

```
chatnotes/
├── app/                          # Expo Router: screens and layouts
│   ├── _layout.tsx               # Root layout (providers, global setup)
│   ├── index.tsx                 # Entry point, redirects based on state
│   ├── (app)/                    # Main app route group
│   │   ├── _layout.tsx           # App shell layout (sidebar + main area)
│   │   ├── index.tsx             # Empty state screen
│   │   └── thread/
│   │       └── [id].tsx          # Thread screen (dynamic route)
│   └── +not-found.tsx            # 404 fallback
│
├── src/
│   ├── components/               # All UI components
│   │   ├── layout/
│   │   │   ├── AppShell.tsx      # Root layout container
│   │   │   ├── Sidebar.tsx       # Thread list sidebar
│   │   │   ├── SidebarDrawer.tsx # Mobile drawer wrapper
│   │   │   └── ThreadHeader.tsx  # Per-thread top bar
│   │   │
│   │   ├── thread/
│   │   │   ├── ChatArea.tsx      # Scrollable message list
│   │   │   ├── MessageBubble.tsx # User message bubble
│   │   │   ├── SystemBubble.tsx  # System/prompt bubble
│   │   │   ├── DateSeparator.tsx # Date divider row
│   │   │   ├── ConversationStart.tsx
│   │   │   └── ScrollToBottom.tsx
│   │   │
│   │   ├── input/
│   │   │   ├── InputBar.tsx      # Input bar container
│   │   │   ├── AutoGrowInput.tsx # Textarea that grows with content
│   │   │   └── SendButton.tsx    # Circular send button
│   │   │
│   │   ├── sidebar/
│   │   │   ├── ThreadList.tsx    # FlatList of thread items
│   │   │   ├── ThreadItem.tsx    # Single thread row
│   │   │   ├── ThreadActions.tsx # Edit/delete icon buttons
│   │   │   ├── SearchBar.tsx     # Thread search input
│   │   │   └── SidebarHeader.tsx # App name + new chat button
│   │   │
│   │   ├── empty/
│   │   │   ├── EmptyState.tsx    # Welcome screen
│   │   │   └── CategoryPills.tsx # Horizontal category selector
│   │   │
│   │   ├── modals/
│   │   │   ├── RenameModal.tsx   # Edit thread title
│   │   │   └── DeleteModal.tsx   # Confirm delete
│   │   │
│   │   └── ui/
│   │       ├── Badge.tsx         # Category badge pill
│   │       ├── Toast.tsx         # Toast notification
│   │       ├── ToastContainer.tsx
│   │       └── Backdrop.tsx      # Modal/drawer backdrop
│   │
│   ├── store/                    # Global state (Zustand)
│   │   ├── index.ts              # Store entry point
│   │   ├── threadStore.ts        # Thread CRUD + active thread
│   │   ├── messageStore.ts       # Message CRUD
│   │   ├── uiStore.ts            # UI state (sidebar, toasts)
│   │   └── selectors.ts          # Derived/memoised selectors
│   │
│   ├── db/                       # Storage layer
│   │   ├── index.ts              # DB init + export
│   │   ├── schema.ts             # Table definitions
│   │   ├── threads.ts            # Thread queries
│   │   └── messages.ts           # Message queries
│   │
│   ├── hooks/                    # Custom React hooks
│   │   ├── useKeyboardHeight.ts  # Platform-aware keyboard height
│   │   ├── useSidebar.ts         # Sidebar open/close logic
│   │   ├── useAutoGrow.ts        # Textarea height calculation
│   │   ├── useThreadTitle.ts     # Title derivation from message
│   │   ├── useToast.ts           # Toast queue management
│   │   └── useReducedMotion.ts   # Respects system animation prefs
│   │
│   ├── constants/
│   │   ├── categories.ts         # Category definitions (tag, label, prompt, colours)
│   │   ├── layout.ts             # Spacing, sizing tokens
│   │   └── animation.ts          # Duration + easing constants
│   │
│   ├── theme/
│   │   ├── tokens.ts             # Colour tokens
│   │   ├── typography.ts         # Text style definitions
│   │   └── index.ts              # Assembled theme object
│   │
│   ├── types/
│   │   ├── thread.ts             # Thread type definition
│   │   ├── message.ts            # Message type definition
│   │   └── category.ts           # Category enum + metadata type
│   │
│   └── utils/
│       ├── titleDeriver.ts       # Thread title from first message
│       ├── dateFormatter.ts      # Timestamp + date separator formatting
│       ├── markdownParser.ts     # Inline markdown → structured tokens
│       └── idGenerator.ts        # UUID generation
│
├── assets/
│   ├── fonts/                    # Any bundled custom fonts
│   └── images/                   # Static images / logomark
│
├── app.json                      # Expo config
├── babel.config.js
├── tsconfig.json
└── package.json
```

---

## 3. Dependency Inventory

Every dependency listed here is required. No optional dependencies.

### 3.1 Core

| Package | Purpose |
|---|---|
| `expo` | SDK, managed workflow tooling |
| `expo-router` | File-based routing, Expo-aware navigation |
| `react-native` | Core framework |
| `react-native-web` | Web target for React Native components |
| `typescript` | Type safety across the entire codebase |

### 3.2 Storage

| Package | Purpose |
|---|---|
| `expo-sqlite` | SQLite database, works on iOS, Android, and Web (via sql.js WASM on Web) |

`expo-sqlite` is chosen over alternatives for the following reasons: it is relational (threads and messages have a foreign key relationship), it supports complex queries without workarounds, it is synchronous-capable (via the synchronous API on native, async on web), and it is built into the Expo ecosystem without additional native configuration.

**Not AsyncStorage:** AsyncStorage is a key-value store. Querying threads by `updatedAt`, joining to message counts, and filtering by tag are all difficult with key-value storage and would require maintaining redundant index structures in application code.

**Not MMKV:** Same issue — key-value only, fast but wrong shape.

### 3.3 State Management

| Package | Purpose |
|---|---|
| `zustand` | Lightweight global state management |

Zustand is chosen over Redux (too much boilerplate for a single-developer app of this size), Jotai (atom model is less intuitive for relational data like threads + messages), and Context (performance concerns with frequent message updates re-rendering the whole tree). Zustand gives a flat, simple API with built-in middleware for persistence.

### 3.4 Navigation & Layout

| Package | Purpose |
|---|---|
| `expo-router` | Navigation (wraps React Navigation) |
| `react-native-safe-area-context` | Safe area insets on all platforms |
| `react-native-screens` | Native screen containers (performance) |

### 3.5 Gestures & Animation

| Package | Purpose |
|---|---|
| `react-native-gesture-handler` | Swipe gestures on thread items (mobile) |
| `react-native-reanimated` | Performant animations (sidebar slide, toast, etc.) |

These two packages must always be used together. Reanimated 3+ runs animations on the UI thread, avoiding JS thread jank. Gesture Handler is required as the gesture recogniser that Reanimated integrates with.

### 3.6 Utilities

| Package | Purpose |
|---|---|
| `expo-font` | Custom font loading |
| `date-fns` | Date formatting (Today/Yesterday/locale-aware) |
| `react-native-keyboard-controller` | Cross-platform keyboard height tracking |

`react-native-keyboard-controller` replaces the native `KeyboardAvoidingView` and the manual `Keyboard.addListener` approach. It exposes a hook that provides real-time animated keyboard height as a Reanimated shared value, enabling smooth layout adjustment as the keyboard animates in/out. This is the most reliable cross-platform solution for the keyboard-sovereign layout requirement.

---

## 4. Data Layer

### 4.1 Database: expo-sqlite

The database is initialised once at app startup, inside the root layout (`app/_layout.tsx`), before any screen renders. Initialisation is synchronous on native and async on web. A loading state gates rendering until the DB is ready.

### 4.2 Schema

**threads table**

```
CREATE TABLE IF NOT EXISTS threads (
  id          TEXT PRIMARY KEY,
  title       TEXT NOT NULL,
  tag         TEXT NOT NULL,
  created_at  INTEGER NOT NULL,   -- Unix timestamp (ms)
  updated_at  INTEGER NOT NULL,   -- Unix timestamp (ms)
  message_count INTEGER NOT NULL DEFAULT 0
)
```

Index on `updated_at DESC` for sidebar listing.
Index on `tag` for potential future category filtering.

**messages table**

```
CREATE TABLE IF NOT EXISTS messages (
  id          TEXT PRIMARY KEY,
  thread_id   TEXT NOT NULL,
  type        TEXT NOT NULL,      -- 'system' | 'user'
  text        TEXT NOT NULL,
  sent_at     INTEGER NOT NULL,   -- Unix timestamp (ms)
  FOREIGN KEY (thread_id) REFERENCES threads(id) ON DELETE CASCADE
)
```

`ON DELETE CASCADE` ensures that deleting a thread automatically deletes all its messages at the database level — no application-level cleanup needed.

Index on `(thread_id, sent_at ASC)` for loading a thread's messages in order.

### 4.3 DB Module Interface

The `src/db/` module exposes a set of pure data-access functions. These are the only functions that interact with the database. All components and stores call these functions — never raw SQL.

**threads.ts exports:**

```
getAllThreads()              → Thread[]         sorted by updated_at DESC
getThreadById(id)           → Thread | null
insertThread(thread)        → void
updateThreadTitle(id, title) → void
updateThreadMeta(id, fields) → void             (updated_at, message_count)
deleteThread(id)            → void              cascade deletes messages
```

**messages.ts exports:**

```
getMessagesByThreadId(threadId)   → Message[]   sorted by sent_at ASC
insertMessage(message)            → void
```

No update or delete on individual messages in v1. Messages are immutable once sent.

### 4.4 Data Types

**Thread**
```
{
  id:           string        UUID v4
  title:        string
  tag:          CategoryTag   union of the five category string literals
  createdAt:    number        Unix ms
  updatedAt:    number        Unix ms
  messageCount: number
}
```

**Message**
```
{
  id:       string
  threadId: string
  type:     'system' | 'user'
  text:     string
  sentAt:   number    Unix ms
}
```

**CategoryTag**
```
'captured' | 'blocked' | 'idea' | 'daily' | 'state'
```

### 4.5 Thread Title Derivation

Implemented in `src/utils/titleDeriver.ts` as a pure function. Called when the first user message in a thread is sent.

```
FUNCTION deriveTitle(rawText):
  stripped = rawText
    with all occurrences of **, *, ~~, `, # removed
    with leading/trailing whitespace trimmed
    with internal whitespace runs collapsed to single space

  IF stripped is empty:
    RETURN "Untitled note"

  IF length of stripped <= 60:
    RETURN stripped

  truncated = last word boundary at or before index 60
  RETURN truncated + "…"
```

### 4.6 ID Generation

`src/utils/idGenerator.ts` uses `crypto.randomUUID()` which is available in React Native's Hermes engine (v0.71+) and all modern browsers. No third-party UUID library needed.

---

## 5. State Management

### 5.1 Store Architecture

Three Zustand stores. Each store is a module in `src/store/`. They are independent — no cross-store imports. Derived data that requires both stores is computed in selectors.

### 5.2 threadStore

```
STATE:
  threads: Thread[]                 all threads, kept sorted by updatedAt DESC
  activeThreadId: string | null     currently open thread

ACTIONS:
  loadThreads()                     fetch from DB, populate threads[]
  setActiveThread(id | null)        update activeThreadId, persist to app state
  createThread(tag)                 insert to DB, add to threads[], return new id
  updateTitle(id, title)            update in DB and in threads[]
  deleteThread(id)                  delete from DB, remove from threads[]
                                    if active, set activeThreadId to null
  bumpThread(id)                    update updatedAt + messageCount, re-sort threads[]
```

`bumpThread` is called every time a new message is sent. It updates `updatedAt` and increments `messageCount` both in the DB and in the local state array, then re-sorts the array so the updated thread floats to the top of the sidebar list.

### 5.3 messageStore

```
STATE:
  messages: Record<threadId, Message[]>   messages keyed by threadId

ACTIONS:
  loadMessages(threadId)             fetch from DB for given thread, store under key
  sendMessage(threadId, text)        create message object, insert to DB,
                                     append to messages[threadId],
                                     if first user message: derive + set thread title,
                                     call threadStore.bumpThread(threadId)
  clearMessages(threadId)            remove messages[threadId] from state
                                     (called on thread delete)
```

Message state is lazy-loaded. A thread's messages are only fetched when that thread is opened, not at app startup. `clearMessages` is called when a thread is deleted so stale data is not kept in memory.

### 5.4 uiStore

```
STATE:
  sidebarOpen: boolean              mobile only; always false on web/desktop
  toasts: Toast[]                   queue of active toasts
  searchQuery: string               current search input value
  renameTarget: string | null       threadId being renamed (null = modal closed)
  deleteTarget: string | null       threadId pending deletion (null = modal closed)

ACTIONS:
  openSidebar()
  closeSidebar()
  toggleSidebar()
  setSearchQuery(query)
  showToast(message, type)          add to toasts[], schedule auto-dismiss
  dismissToast(id)                  remove from toasts[]
  openRenameModal(threadId)
  closeRenameModal()
  openDeleteModal(threadId)
  closeDeleteModal()
```

**Toast management:**
When `showToast` is called, a toast object `{ id, message, type, createdAt }` is appended to `toasts[]`. A `setTimeout` is registered for 3000ms that calls `dismissToast(id)`. If the user manually dismisses it, `dismissToast` is called immediately, which cancels the timer via a stored reference.

### 5.5 Persistence

`lastActiveThreadId` is persisted using `expo-sqlite` app state table (a separate single-row table), not `AsyncStorage`. This keeps all persistence in one place.

```
CREATE TABLE IF NOT EXISTS app_state (
  key   TEXT PRIMARY KEY,
  value TEXT
)
```

On launch, `threadStore.loadThreads()` reads all threads and `getAppState('lastActiveThreadId')` reads the last active thread. These two reads happen in parallel (Promise.all) during the root layout's initialisation phase.

### 5.6 Selectors

`src/store/selectors.ts` contains pure functions (not hooks) that derive data from store state.

```
filteredThreads(threads, searchQuery)
  → threads filtered by title or tag display name, case-insensitive substring

activeThread(threads, activeThreadId)
  → the Thread object for the active id, or null

threadMessages(messages, threadId)
  → messages[threadId] or []

activeCategory(threads, activeThreadId)
  → the CategoryTag of the active thread, or null
```

These are used inside components via `useThreadStore(state => filteredThreads(state.threads, searchQuery))` patterns — Zustand's selector argument handles re-render optimisation.

---

## 6. Navigation Architecture

### 6.1 Expo Router Layout

Expo Router uses a file system convention. The file tree inside `app/` maps directly to routes and layout nesting.

**Route tree:**
```
/                           → app/index.tsx
                              Redirects: if lastActiveThreadId exists → /(app)/thread/[id]
                              else → /(app)/index

/(app)/                     → app/(app)/_layout.tsx
                              Renders AppShell (sidebar + main area slot)

/(app)/index                → app/(app)/index.tsx
                              Renders EmptyState in the main area slot

/(app)/thread/[id]          → app/(app)/thread/[id].tsx
                              Renders thread view in the main area slot
```

The `(app)` group layout (`_layout.tsx`) renders `AppShell`, which is the persistent chrome: the sidebar on desktop, the drawer on mobile, and a `<Slot />` for the current child route (empty state or thread). The sidebar never unmounts — it is part of the layout, not part of individual screens.

### 6.2 Navigation Actions

```
Navigate to thread:
  router.push('/(app)/thread/' + threadId)
  OR router.replace if already on a thread route

Navigate to empty state:
  router.replace('/(app)/')

Open sidebar (mobile):
  uiStore.openSidebar()   — no route change, pure state

Thread deletion while active:
  threadStore.deleteThread(id)
  router.replace('/(app)/')
```

### 6.3 Back Handling (Mobile)

On mobile, the hardware/gesture back button or swipe-back gesture should open the sidebar rather than navigate back (since there is only one level of depth in the navigation stack — the thread screen). Override the default back handler in the thread screen to call `uiStore.openSidebar()` instead.

---

## 7. Component Architecture

### 7.1 Component Principles

- Every component is a pure function. No class components.
- Props are typed with explicit interfaces, never `any`.
- No component fetches data directly from the DB. Components read from stores; stores talk to the DB.
- No component manages toast or modal state directly. They call store actions.
- Components are split at the boundary of concern: a component either manages layout/structure or renders leaf UI, not both. E.g. `ChatArea` manages the list and scroll logic; `MessageBubble` just renders a single bubble.

### 7.2 AppShell

`AppShell` is the root layout component. It renders differently based on platform/screen width.

```
PROPS: none (reads from router/store)

RENDER (mobile, width < 768):
  View (flex: 1, flexDirection: column)
    SidebarDrawer       ← animated, overlays main content
    View (flex: 1)      ← main content area
      ThreadHeader      ← shown only if activeThreadId is set
      Slot              ← current screen (EmptyState or thread view)

RENDER (desktop/tablet, width >= 768):
  View (flex: 1, flexDirection: row)
    Sidebar (width: 280, fixed)
    View (flex: 1, flexDirection: column)
      ThreadHeader      ← shown only if activeThreadId is set
      Slot              ← current screen
```

The breakpoint check uses a custom hook `usePlatformLayout()` that reads from `useWindowDimensions()` and returns `{ isMobile: boolean, isDesktop: boolean }`. This hook is called once in `AppShell` and the result is passed down via a `LayoutContext` so child components don't each re-query dimensions.

### 7.3 Sidebar

`Sidebar` is the always-rendered thread list component. On mobile it is wrapped by `SidebarDrawer`; on desktop it renders directly into the row layout.

```
PROPS: none (reads from store)

RENDERS:
  SidebarHeader         (app name, new chat button)
  SearchBar             (controlled input, updates uiStore.searchQuery)
  ThreadList            (FlatList, data = filteredThreads selector)
  [empty state message] if no threads
```

`ThreadList` uses React Native's `FlatList` with `keyExtractor={item => item.id}`. Never use `ScrollView` + `map` for lists — `FlatList` virtualises long lists. For this app, thread counts are unlikely to exceed a few hundred, but `FlatList` is still correct practice.

Each `ThreadItem` is wrapped in `Swipeable` from `react-native-gesture-handler` on native. On Web, the swipe gesture is not applicable — desktop uses hover-revealed action icons instead.

### 7.4 ChatArea

`ChatArea` renders the list of messages for the active thread. It is the most performance-sensitive component.

```
PROPS:
  threadId: string

DATA:
  messages = messageStore.messages[threadId] or []

RENDERS:
  FlatList (inverted: false, scroll to bottom on new message)
    ListHeaderComponent = ConversationStart
    data = enrichedMessages  (messages with date separator markers injected)
    renderItem = renderRow
    ref = listRef

renderRow(item):
  IF item.type === 'date-separator': return DateSeparator
  IF item.type === 'system':         return SystemBubble
  IF item.type === 'user':           return MessageBubble
```

**Enriched message list construction:** Before passing to `FlatList`, transform the raw `Message[]` into a `Row[]` where `Row` is `Message | DateSeparatorRow`. This transformation is memoised (recomputed only when `messages` reference changes). It works as follows:

```
FUNCTION enrichMessages(messages):
  result = [{ type: 'conversation-start' }]
  lastDate = null

  FOR each message in messages:
    messageDate = toDateOnly(message.sentAt)
    IF messageDate !== lastDate:
      result.append({ type: 'date-separator', date: messageDate })
      lastDate = messageDate
    result.append(message)

  RETURN result
```

**Scroll to bottom:** A `ref` on the `FlatList` is used to call `scrollToEnd({ animated: true })` when the messages array length increases (new message sent) or `scrollToEnd({ animated: false })` when the thread first loads.

**Auto-scroll suppression:** If the user has scrolled up, new messages should not force-scroll to the bottom. Track `isAtBottom` state using the `onScroll` event. Only auto-scroll if `isAtBottom` is true.

```
isAtBottom = (contentHeight - scrollOffset - layoutHeight) < 80
```

### 7.5 MessageBubble

```
PROPS:
  text:    string
  sentAt:  number

RENDERS:
  View (alignSelf: flex-end, maxWidth: '70%')
    ParsedText      ← inline markdown rendered
    Text (timestamp, right-aligned)
```

The right-hand bubble tail effect (bottom-right corner has smaller border radius) is achieved by setting individual corner radii: `borderBottomRightRadius: 4`, all others `18`.

### 7.6 AutoGrowInput

The textarea that grows with its content. This is platform-specific in its implementation.

```
PROPS:
  value:        string
  onChangeText: (text) => void
  onSend:       () => void
  placeholder:  string
  disabled:     boolean

STATE:
  inputHeight: number    starts at MIN_HEIGHT (36)

ON CONTENT SIZE CHANGE (native):
  newHeight = min(event.contentSize.height, MAX_HEIGHT)
  setInputHeight(newHeight)

ON WEB:
  Use a hidden div with same styling to mirror text content,
  measure its scrollHeight, set the textarea height to match
  (the "shadow div" technique, handled inside the hook useAutoGrow)
```

`MIN_HEIGHT = 36`, `MAX_HEIGHT = 120`. When `inputHeight >= MAX_HEIGHT`, set `scrollEnabled = true` on native and `overflow-y: auto` on web.

### 7.7 InputBar

```
PROPS: none (reads from store, dispatches store actions)

READS:
  activeThreadId         from threadStore
  activeCategory         from selectors
  keyboard height        from useKeyboardHeight hook

RENDERS:
  Animated.View (bottom offset = keyboard height, via Reanimated)
    AutoGrowInput
    SendButton

ON SEND:
  text = trim(inputValue)
  IF text is empty: return
  messageStore.sendMessage(activeThreadId, text)
  setInputValue('')
  reset input height
```

### 7.8 Modals

Both modals are rendered in the root layout (`app/_layout.tsx`) as siblings to the router `Slot`, not inside individual screens. This ensures they can overlay everything including the sidebar and are never clipped by a screen container.

```
app/_layout.tsx RENDERS:
  ThemeProvider
    SafeAreaProvider
      GestureHandlerRootView
        KeyboardProvider          ← from react-native-keyboard-controller
          Slot                    ← router-managed screen content
          RenameModal             ← always mounted, visibility from uiStore
          DeleteModal             ← always mounted, visibility from uiStore
          ToastContainer          ← always mounted
```

Each modal reads `renameTarget` / `deleteTarget` from `uiStore`. When the target is non-null, the modal is visible. The modal content is derived from the target thread id looked up in `threadStore`.

**Modal animation:** Use Reanimated's `useAnimatedStyle` with a scale (0.96 → 1.0) and opacity (0 → 1) transition. Duration: 180ms, easing: ease-out. Dismissal: 140ms, ease-in.

---

## 8. Platform Adaptation Layer

### 8.1 Platform Detection

Never use string-matching on `Platform.OS` scattered throughout components. Instead, abstract platform checks into a single `src/utils/platform.ts` module and the `usePlatformLayout` hook.

```
platform.ts exports:
  IS_IOS      = Platform.OS === 'ios'
  IS_ANDROID  = Platform.OS === 'android'
  IS_NATIVE   = IS_IOS || IS_ANDROID
  IS_WEB      = Platform.OS === 'web'
```

`usePlatformLayout` hook:
```
reads: useWindowDimensions()
returns:
  isMobile:   IS_NATIVE or (IS_WEB and width < 768)
  isTablet:   IS_WEB and width >= 768 and width < 1024
  isDesktop:  IS_WEB and width >= 1024
```

### 8.2 Platform-Specific Behaviour Table

| Behaviour | iOS | Android | Web |
|---|---|---|---|
| Sidebar | Drawer (slides from left) | Drawer (slides from left) | Fixed column (≥1024px) or Drawer (<1024px) |
| Keyboard handling | `react-native-keyboard-controller` | `react-native-keyboard-controller` | `window.visualViewport` via keyboard-controller's web adapter |
| Thread item actions | Swipe left to reveal | Swipe left to reveal | Hover to reveal icons |
| Back gesture | Intercept → open sidebar | Hardware back → open sidebar | Browser back not overridden (no history stack) |
| Auto-focus input | NO (prevents keyboard pop on load) | NO | YES (keyboard doesn't pop on desktop) |
| Enter key sends | N/A (virtual keyboard) | N/A | Yes (Shift+Enter = newline) |
| Haptic on send | Light impact feedback | Light impact feedback | None |
| Storage | SQLite (native) | SQLite (native) | SQLite via sql.js WASM |

### 8.3 Haptic Feedback

Wrap haptic calls in a utility that no-ops on web:

```
FUNCTION triggerSendHaptic():
  IF IS_NATIVE:
    expo-haptics: impactAsync(ImpactFeedbackStyle.Light)
  ELSE:
    no-op
```

Call `triggerSendHaptic()` in `InputBar.onSend` after the message is saved.

### 8.4 Safe Areas

Every screen's content must respect safe areas (iPhone notch, Dynamic Island, Android status bar, home indicator). Use `useSafeAreaInsets()` from `react-native-safe-area-context`. Apply `paddingTop` from insets to the `ThreadHeader` and `SidebarHeader`. Apply `paddingBottom` from insets to the `InputBar`'s bottom padding (not to the keyboard offset — these are additive only when keyboard is closed).

---

## 9. Keyboard Handling

This is the most technically complex part of the app and the area most likely to behave differently across platforms if not implemented carefully.

### 9.1 Architecture

Use `react-native-keyboard-controller`. This library provides `KeyboardProvider` (wrap at root), `useReanimatedKeyboardAnimation()` hook (returns animated `height` shared value), and `KeyboardAwareScrollView` (optional, not used here — we manage scroll manually).

### 9.2 InputBar Positioning

The `InputBar` uses Reanimated's `useAnimatedStyle` with the keyboard height shared value:

```
keyboardAnimation = useReanimatedKeyboardAnimation()

animatedStyle = useAnimatedStyle(() => {
  return {
    transform: [{ translateY: -keyboardAnimation.height.value }]
  }
})

RENDER:
  Animated.View style=animatedStyle
    InputBar content
```

This translates the InputBar upward by exactly the keyboard height as the keyboard animates in. Because this runs on the UI thread (Reanimated worklet), the translation is frame-perfect with the keyboard animation — no lag, no jump.

### 9.3 Chat Area Compression

The chat area's bottom padding is derived from the keyboard height:

```
chatAreaAnimatedStyle = useAnimatedStyle(() => {
  return {
    paddingBottom: keyboardAnimation.height.value + INPUT_BAR_MIN_HEIGHT + 8
  }
})
```

This ensures that the last message is never hidden behind the InputBar+keyboard stack.

### 9.4 Keyboard Dismissal

```
ON tap on chat area background:
  Keyboard.dismiss()

ON scroll begin in chat area (onScrollBeginDrag):
  Keyboard.dismiss()
```

Use `keyboardDismissMode="on-drag"` on the FlatList as a fallback, but the explicit `Keyboard.dismiss()` on scroll begin is more reliable across platforms.

### 9.5 Web Keyboard Handling

On web, `react-native-keyboard-controller` internally uses `window.visualViewport` events to detect the virtual keyboard (for mobile web). On desktop web, the keyboard does not push the viewport, so the `height` value remains 0 and the layout is unaffected.

For desktop web: the input bar is statically positioned at the bottom of the flex column. No keyboard offset needed.

### 9.6 Android `windowSoftInputMode`

Set `android:windowSoftInputMode="adjustResize"` in `app.json` under `android.softwareKeyboardLayoutMode: "resize"` (Expo config). This is required for the `KeyboardProvider` to receive correct keyboard height values on Android. The default `adjustPan` causes the system to pan the entire window, which conflicts with manual keyboard handling.

---

## 10. Storage Implementation

### 10.1 Initialisation Sequence

```
app/_layout.tsx mounts
  ↓
initDatabase() is called
  creates threads table if not exists
  creates messages table if not exists
  creates app_state table if not exists
  creates indexes
  ↓
PARALLEL:
  threadStore.loadThreads()
  appState = getAppState('lastActiveThreadId')
  ↓
BOTH complete
  IF appState.lastActiveThreadId exists AND thread exists in threads[]:
    router.replace('/(app)/thread/' + lastActiveThreadId)
  ELSE:
    router.replace('/(app)/')
  ↓
Render gating removed, app is interactive
```

During initialisation, render a minimal loading view (app background colour, no content). This prevents a flash of unstyled content.

### 10.2 Web SQLite (sql.js WASM)

`expo-sqlite` on web uses sql.js (SQLite compiled to WebAssembly). The WASM file must be served as a static asset. Expo handles this automatically for managed workflow via the `expo-sqlite` web build config.

**Persistence on web:** sql.js in-memory database is not persistent by default. `expo-sqlite` on web persists via the Origin Private File System (OPFS) API when available (Chrome, Edge), and falls back to IndexedDB serialisation on Safari. This is handled automatically by the library. No additional configuration needed.

### 10.3 Write Patterns

All DB writes are fire-and-forget from the UI's perspective. The store state is updated immediately (optimistic), and the DB write happens asynchronously. Since this is a local-only app with no sync, there is no risk of state divergence between the store and DB.

```
FUNCTION sendMessage(threadId, text):
  message = buildMessage(threadId, text)
  messageStore.messages[threadId].push(message)    ← immediate, UI updates
  db.insertMessage(message)                         ← async, background
  threadStore.bumpThread(threadId)                  ← immediate state update
  db.updateThreadMeta(threadId, ...)                ← async, background
```

### 10.4 Read Patterns

Reads are not optimistic — they are awaited before updating state:

```
FUNCTION loadMessages(threadId):
  IF messages[threadId] already in store: return   ← cache hit
  messages = AWAIT db.getMessagesByThreadId(threadId)
  messageStore.set(threadId, messages)
```

Thread list is loaded once at startup and kept in sync via the store (no re-reads after mutations).

---

## 11. Theming System

### 11.1 Token Structure

All visual constants live in `src/theme/`. Components never hardcode colour strings or spacing numbers — they reference tokens.

`src/theme/tokens.ts`:
```
COLOURS:
  background.app          '#F7F6F3'
  background.sidebar      '#EFEDE9'
  surface.default         '#FFFFFF'
  surface.system          '#F0EEE9'
  ink.primary             '#1A1917'
  ink.secondary           '#6B6864'
  ink.tertiary            '#A8A5A1'
  border.default          '#E2DED8'
  ... (all colours from design doc section 3.1)

CATEGORY:
  captured.background     '#E8F4F0'
  captured.text           '#2A9D8F'
  blocked.background      '#FDF0EE'
  blocked.text            '#E76F51'
  idea.background         '#FEF8EC'
  idea.text               '#B68D2A'
  daily.background        '#EEF2FB'
  daily.text              '#4A7BC8'
  state.background        '#F4EEF8'
  state.text              '#9B72CF'
```

`src/theme/typography.ts`:
```
TEXT_STYLES:
  threadTitle      { fontSize: 14, fontWeight: '500' }
  threadMeta       { fontSize: 12, fontWeight: '400', color: ink.tertiary }
  headerTitle      { fontSize: 16, fontWeight: '600' }
  messagePrimary   { fontSize: 15, fontWeight: '400', lineHeight: 22.5 }
  messageSystem    { fontSize: 14, fontWeight: '400', lineHeight: 20 }
  timestamp        { fontSize: 11, fontWeight: '400', color: ink.tertiary }
  badge            { fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 }
  categoryPill     { fontSize: 13, fontWeight: '500' }
  placeholder      { fontSize: 15, fontWeight: '400', color: ink.tertiary }
  dateSeparator    { fontSize: 11, fontWeight: '500', textTransform: 'uppercase', letterSpacing: 0.5 }
  appName          { fontSize: 18, fontWeight: '700' }   ← serif font applied here
```

`src/theme/index.ts` exports a single `theme` object that aggregates tokens and typography. All components import from `src/theme`.

### 11.2 Theme Context

Wrap the app in a `ThemeContext.Provider` at the root. The theme is static in v1 (no dark mode). Components consume `useTheme()` for token access. This makes future dark mode addition a single context value change.

### 11.3 Category Colour Lookup

A utility function in `src/constants/categories.ts`:

```
FUNCTION getCategoryStyle(tag):
  RETURN {
    background: COLOURS.CATEGORY[tag].background,
    text:       COLOURS.CATEGORY[tag].text,
    label:      CATEGORY_META[tag].label,
    prompt:     CATEGORY_META[tag].prompt
  }
```

Used by `Badge`, `CategoryPills`, and `SystemBubble`.

---

## 12. Markdown Rendering

### 12.1 Scope

Only inline markdown is supported. No block elements. The supported syntax:

```
**bold**       → weight 600
*italic*       → italic style
~~strike~~     → line-through decoration
`code`         → monospace, tinted background
```

### 12.2 Parser

Implemented as a pure function in `src/utils/markdownParser.ts`. No third-party markdown library — the full parser is about 60 lines of logic for this limited grammar.

```
TYPE Token:
  { type: 'text', content: string }
  { type: 'bold', content: string }
  { type: 'italic', content: string }
  { type: 'strike', content: string }
  { type: 'code', content: string }

FUNCTION parseInlineMarkdown(raw: string) → Token[]:
  Walk the string with a cursor.
  At each position, check for opening delimiters in priority order:
    '**'  → scan for closing '**', emit bold token
    '~~'  → scan for closing '~~', emit strike token
    '*'   → scan for closing '*' (not preceded by *), emit italic token
    '`'   → scan for closing '`', emit code token
  If no delimiter matches, accumulate characters into a text token.
  Delimiters with no matching close are treated as literal text.
  Return array of tokens.
```

### 12.3 Renderer

`ParsedText` component takes a `text: string` prop, runs `parseInlineMarkdown`, and renders a `Text` component with nested `Text` spans for styling.

```
FUNCTION renderToken(token, theme):
  IF type === 'text':   return Text with default style
  IF type === 'bold':   return Text with fontWeight 600
  IF type === 'italic': return Text with fontStyle italic
  IF type === 'strike': return Text with textDecorationLine line-through
  IF type === 'code':   return Text with fontFamily monospace,
                                backgroundColor surface.system,
                                borderRadius 3, paddingHorizontal 4
```

React Native's `Text` nesting is efficient for this — nested `Text` components with different styles render as inline spans, exactly like HTML.

---

## 13. Animation System

All animations use Reanimated 3. No `Animated` from core React Native — consistency requires a single animation API.

### 13.1 Duration and Easing Constants

`src/constants/animation.ts`:
```
SIDEBAR_IN         { duration: 220, easing: Easing.out(Easing.cubic) }
SIDEBAR_OUT        { duration: 200, easing: Easing.in(Easing.cubic) }
BACKDROP_IN        { duration: 200, easing: Easing.linear }
TOAST_IN           { duration: 220, easing: Easing.out(Easing.cubic) }
TOAST_OUT          { duration: 200, easing: Easing.linear }
MODAL_IN           { duration: 180, easing: Easing.out(Easing.cubic) }
MODAL_OUT          { duration: 140, easing: Easing.in(Easing.cubic) }
SEND_BUTTON_PRESS  { duration: 100, easing: Easing.linear }
ICON_HOVER         { duration: 150, easing: Easing.linear }
SCROLL_TO_BOTTOM   { duration: 200, easing: Easing.out(Easing.quad) }
```

`prefers-reduced-motion` support: all durations are multiplied by 0 (instant) when the system reduces motion preference is set. Implement this by reading the preference in `useReducedMotion()` and exporting a `getAnimDuration(key)` utility that returns 0 or the constant value.

### 13.2 Sidebar Animation (Mobile)

The sidebar translates from `-sidebarWidth` to `0` on the X axis using a Reanimated shared value driven by `uiStore.sidebarOpen`.

```
translateX shared value:
  sidebarOpen = true  → withTiming(0, SIDEBAR_IN)
  sidebarOpen = false → withTiming(-SIDEBAR_WIDTH, SIDEBAR_OUT)

backdrop opacity shared value:
  sidebarOpen = true  → withTiming(1, BACKDROP_IN)
  sidebarOpen = false → withTiming(0, BACKDROP_IN)
```

The sidebar and backdrop are always mounted. Visibility is controlled by the animated values, not by conditional rendering. This avoids mount/unmount overhead.

### 13.3 Modal Animation

Scale + opacity transition.

```
ON open:
  scale:   withTiming(1, MODAL_IN),   starting from 0.96
  opacity: withTiming(1, MODAL_IN),   starting from 0

ON close:
  scale:   withTiming(0.96, MODAL_OUT)
  opacity: withTiming(0, MODAL_OUT)
  THEN (after MODAL_OUT.duration): set invisible/unmounted flag
```

The modal is always rendered in the DOM/layout tree, but when `opacity = 0` and `scale = 0.96` with `pointerEvents: 'none'`, it is not visible or interactive.

### 13.4 Toast Animation

Each toast enters from `translateX(toast width + 20)` to `translateX(0)`. On dismiss, it fades out via `opacity: 0`. Multiple toasts stack — each `Toast` component manages its own animation independently.

### 13.5 Send Button Press

```
ON press in:  scale → withTiming(0.92, SEND_BUTTON_PRESS)
ON press out: scale → withTiming(1.0,  SEND_BUTTON_PRESS)
```

Use `Pressable` with `onPressIn` and `onPressOut` callbacks.

---

## 14. Accessibility Implementation

### 14.1 ARIA / Accessibility Props

React Native maps accessibility props to native APIs (iOS VoiceOver, Android TalkBack) and ARIA on web.

```
COMPONENT: ThreadItem
  accessible={true}
  accessibilityRole="button"
  accessibilityLabel="{title}, {category}, {count} messages"
  accessibilityState={{ selected: isActive }}

COMPONENT: ChatArea (FlatList wrapper)
  accessibilityRole="log"       ← web only (via accessibilityRole mapping)
  aria-live="polite"            ← web only

COMPONENT: SendButton
  accessible={true}
  accessibilityLabel="Send message"
  accessibilityState={{ disabled: isDisabled }}

COMPONENT: CategoryPill
  accessible={true}
  accessibilityRole="button"
  accessibilityLabel="{label} category"

COMPONENT: RenameModal / DeleteModal
  accessibilityViewIsModal={true}    ← traps focus on native
  aria-modal={true}                  ← web
```

### 14.2 Focus Management

On modal open: use `ref.current.focus()` on the first focusable element inside the modal after the open animation completes (use a `setTimeout(0)` delay to ensure the element is visible before focusing).

On modal close: store the `ref` of the triggering element and call `.focus()` on it after the close animation completes.

On sidebar close (mobile): focus the hamburger button in the thread header.

### 14.3 Touch Targets

All interactive elements have a minimum `hitSlop` of `{ top: 8, bottom: 8, left: 8, right: 8 }` or explicit `minHeight: 44, minWidth: 44` in their container style. Visual size may be smaller.

---

## 15. Build & Deployment

### 15.1 Expo Application Services (EAS)

Use EAS Build for iOS and Android binary production. EAS Submit for App Store and Google Play delivery.

### 15.2 app.json Configuration (key fields)

```
{
  "expo": {
    "name": "Chat Notes",
    "slug": "chatnotes",
    "version": "1.0.0",
    "orientation": "portrait",
    "newArchEnabled": true,
    "ios": {
      "bundleIdentifier": "com.yourname.chatnotes",
      "supportsTablet": false
    },
    "android": {
      "package": "com.yourname.chatnotes",
      "softwareKeyboardLayoutMode": "resize",
      "adaptiveIcon": { ... }
    },
    "web": {
      "bundler": "metro",
      "output": "static"
    },
    "plugins": [
      "expo-router",
      "expo-sqlite",
      "react-native-keyboard-controller"
    ]
  }
}
```

`supportsTablet: false` on iOS to enforce phone-only layout in App Store. The web version handles tablet/desktop layouts responsively.

### 15.3 Web Deployment

`expo export --platform web` produces a static site in the `dist/` directory. Deploy to any static host (Vercel, Netlify, Cloudflare Pages). No server required — all data is client-side.

Set appropriate cache headers: HTML files `no-cache`, JS/CSS assets `immutable` (they have content-hashed filenames via Metro bundler).

### 15.4 TypeScript Configuration

`tsconfig.json`:
```
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true,
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

`strict: true` is non-negotiable. All `any` types are banned. Path alias `@/` maps to `src/` for clean imports.

---

## 16. Testing Strategy

### 16.1 Unit Tests: `jest` + `@testing-library/react-native`

Test targets:
- `titleDeriver.ts`: all edge cases (empty, short, long, markdown-heavy, whitespace-only input)
- `markdownParser.ts`: all token types, nested delimiters, unclosed delimiters, empty string
- `dateFormatter.ts`: today, yesterday, same week, older, cross-year
- `selectors.ts`: filteredThreads (empty query, no matches, partial match, tag match)
- `threadStore` actions: createThread, deleteThread, bumpThread (state transitions)

No tests for components in v1 — UI testing effort is better spent on manual cross-platform QA.

### 16.2 Platform QA Checklist

Run against each platform before any release:

```
KEYBOARD:
  [ ] Input bar sits above keyboard with no gap or overlap
  [ ] Chat area scrolls while keyboard is open
  [ ] Tapping chat background dismisses keyboard
  [ ] Scroll gesture dismisses keyboard
  [ ] Input bar does not jump when keyboard opens/closes

LAYOUT:
  [ ] Safe areas respected (notch, home indicator, status bar)
  [ ] Sidebar drawer slides from correct edge
  [ ] Backdrop closes drawer on tap
  [ ] Desktop sidebar is always visible at ≥1024px

THREADING:
  [ ] New thread created correctly (title derived from first message)
  [ ] Thread appears at top of list after first message
  [ ] Thread title updates after first message
  [ ] Switching threads loads correct messages, scrolls to bottom
  [ ] Last active thread restored on app relaunch

MODALS:
  [ ] Rename modal focuses input, text pre-selected
  [ ] Delete modal names thread in quotes
  [ ] Modal repositions above keyboard on mobile
  [ ] Escape key closes modal (web/desktop)
  [ ] Backdrop closes modal

EDGE CASES:
  [ ] Thread with 1 message shows "1 message" (singular)
  [ ] Deleting active thread shows empty state
  [ ] Sending empty message is blocked
  [ ] Very long message wraps correctly in bubble
  [ ] Very short message bubble minimum width respected
```

---

## 17. Implementation Order

Build in this sequence. Each phase produces something runnable.

**Phase 1: Foundation (non-visual)**
1. Expo project init with Expo Router, TypeScript strict mode
2. Database init (schema, tables, indexes)
3. All DB query functions (threads.ts, messages.ts)
4. Zustand stores (threadStore, messageStore, uiStore) — no DB integration yet, just in-memory
5. Wire stores to DB functions
6. App state persistence (lastActiveThreadId)
7. Unit tests for all utility functions

**Phase 2: Core UI Shell**
8. Theme tokens and typography system
9. Category constants
10. AppShell with platform-aware layout (mobile flex column vs desktop row)
11. Sidebar (static, no animation yet)
12. ThreadHeader
13. Empty state screen with category pills (navigation wired)

**Phase 3: Thread View**
14. ChatArea with FlatList and date separator injection
15. MessageBubble and SystemBubble
16. ConversationStart and DateSeparator components
17. AutoGrowInput and SendButton
18. InputBar (no keyboard handling yet)
19. Full send flow: type → send → message appears → thread list updates

**Phase 4: Keyboard Handling**
20. react-native-keyboard-controller integration
21. InputBar animated positioning
22. Chat area bottom padding animation
23. Keyboard dismissal on tap and scroll
24. Test thoroughly on iOS Simulator, Android Emulator, Chrome mobile

**Phase 5: Sidebar & Navigation**
25. SidebarDrawer with Reanimated slide animation and backdrop
26. Edge swipe gesture to open sidebar
27. Thread switching (load messages, scroll to bottom)
28. Search filtering (real-time, selector-driven)
29. Thread item swipe actions (native) and hover actions (web)

**Phase 6: Modals & Toasts**
30. RenameModal with animation and focus management
31. DeleteModal with animation
32. Toast system (queue, auto-dismiss, animations)

**Phase 7: Polish**
33. Haptic feedback on send
34. Scroll-to-bottom floating button
35. Reduced motion support
36. Accessibility props and focus traps
37. All edge state handling (empty list, single thread, etc.)

**Phase 8: Build & QA**
38. EAS Build configuration (iOS + Android)
39. Web static export configuration
40. Full platform QA checklist pass
41. App Store / Play Store metadata and screenshots

---

## Appendix A — Key Third-Party Package Versions (Minimum)

| Package | Minimum version | Notes |
|---|---|---|
| expo | 51.x | SDK 51 |
| react-native | 0.74.x | Bundled with Expo 51 |
| expo-router | 3.x | File-based routing |
| expo-sqlite | 14.x | Includes web OPFS support |
| zustand | 4.x | Hooks-based store |
| react-native-reanimated | 3.x | Required for UI-thread animations |
| react-native-gesture-handler | 2.x | Required for swipe gestures |
| react-native-keyboard-controller | 1.12.x | Minimum for stable web support |
| react-native-safe-area-context | 4.x | Required by Expo Router |
| date-fns | 3.x | Date formatting utilities |

---

## Appendix B — Forbidden Patterns

These patterns are explicitly banned. Any code following these patterns should be treated as a bug.

```
BANNED: Platform.OS === 'ios' string comparison outside of platform.ts
BANNED: AsyncStorage for thread or message data
BANNED: ScrollView + map() for thread list or message list
BANNED: Animated from 'react-native' (use Reanimated)
BANNED: KeyboardAvoidingView (use react-native-keyboard-controller)
BANNED: Hardcoded colour strings in component files
BANNED: Hardcoded spacing numbers in component files
BANNED: Direct DB calls from components (must go through stores)
BANNED: useState for data that should be in a store
BANNED: Any type annotation
BANNED: Default exports from store files (use named exports)
BANNED: useEffect for deriving state (use Zustand selectors or useMemo)
```

---

*End of document.*