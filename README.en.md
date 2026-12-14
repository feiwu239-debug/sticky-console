# Sticky Console

**English** | [简体中文](README.md)

A compact desktop sticky-note and task console for Windows 10/11 (single card with multiple tabs), featuring a **borderless frosted-glass UI, three-cycle task linkage (Today / Short-term / Long-term), four priority levels, edge-docking collapse into a capsule, and custom board colors**.

## Key Features

- **Borderless Frosted Desktop Card**: Defaults to `340×480`, supports dragging from the top bar, always-on-top pin toggle, opacity adjustment (`60% ~ 100%`), compact collapse (`34px`), and an embedded close button.
- **Edge-Docking Capsule Collapse**:
  - Dragging the window near the left or right screen edge automatically snaps and collapses it into a `52×148` vertical capsule while hiding the taskbar button (keeping it in the system tray).
  - Clicking **Minimize (`—`)** on the top bar also docks it immediately into a capsule; clicking the capsule restores the card.
- **Three-Cycle Tabs & Cross-Cycle Linkage** (switch quickly with `Alt+1` / `Alt+2` / `Alt+3`):
  - **Today**: Aggregates today's tasks and short-term/long-term tasks promoted to today; supports one-click carryover of unfinished tasks from yesterday.
  - **Short-term**: Supports setting due dates with live countdown badges (`Due Today`, `X Days Left`, `X Days Overdue`), hover `↑ Today` promotion to sync with Today's list, and optional auto-promotion when due.
  - **Long-term**: Supports breaking goals into sub-steps with automatic completion ratio and progress bar calculation; sub-steps can also be checked off and promoted to Today.
- **Four Priority Levels & Quick Capture**:
  - Prefixing input with `!`, `!!`, or `!!!` on Enter automatically sets **Low (Blue) / Medium (Yellow) / High (Red)** priority and strips the leading exclamation marks.
  - Unfinished tasks sort automatically by priority descending, completed tasks collapse to the bottom, clicking the left dot cycles priority, and double-clicking a title enables inline editing.
- **Boards & Custom Background Colors**: Create and switch between multiple workspace boards, each with its own choice of 10 frosted presets or a custom color.
- **System Tray & Global Hotkey**: Supports global show/hide via `Alt + Space` and toggle visibility by left-clicking the tray icon.

---

## Project Structure

```text
sticky-console/
├── src/                        # React + TypeScript + Tailwind frontend source
│   ├── components/
│   │   ├── HeaderBar.tsx       # Top bar (boards, pin, color, settings, collapse, capsule, close)
│   │   ├── CycleTabs.tsx       # Three-cycle tab bar [Today / Short-term / Long-term]
│   │   ├── QuickInput.tsx      # Quick entry (! / !! / !!! priority parsing & due date picker)
│   │   ├── TaskList.tsx        # Task list (auto-sorting, carryover banner, completed section)
│   │   └── TaskItemRow.tsx     # Task row (countdown badge, long-term sub-steps & progress bar)
│   ├── store/useTaskStore.ts   # State store & dual storage adapter (SQLite / localStorage)
│   └── types/task.ts           # Data models & bridge types
├── src-tauri/                  # Tauri v2 + Rust + SQLite backend source & icons
├── portable/                   # Local portable desktop shell (borderless Electron runtime)
├── release/                    # Packaged portable bundle (StickyConsole-Portable.zip)
├── 启动便签控制台.bat           # One-click local portable launcher
└── DEVELOPMENT_PLAN.md         # Architecture & development plan
```

---

## Quick Start

### 1. Local Portable Mode (Run Without Building)
Double-click `启动便签控制台.bat` in the project root to launch the desktop console (data is stored in `portable/profile-data/`).

### 2. Portable Distribution Archive
`release/StickyConsole-Portable.zip` is a standalone portable package without personal data or dev dependencies. Share it with other Windows 10/11 users, extract it, and double-click `启动便签控制台.bat` inside—no runtime installation required.

### 3. Dev Preview & Frontend Build
```powershell
npm install
npm run dev     # Start frontend dev server (http://localhost:1420)
npm run build   # Build production bundle to dist/
```

### 4. Build Native Tauri Installers (Optional)
To build lightweight Tauri `.msi` / `.exe` installers, install **Visual Studio C++ Build Tools** and **Rust (`rustup`)** first, then run:
```powershell
npm run tauri build
```
Build artifacts are output to `src-tauri/target/release/bundle/`.
