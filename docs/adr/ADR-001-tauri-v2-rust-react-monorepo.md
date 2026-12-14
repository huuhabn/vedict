# ADR-001: Tauri v2 (Rust Backend + Shared React UI) for Desktop App

- **Status**: Accepted
- **Date**: 2026-12-14

## Context
vedict requires a lightweight, native-feeling macOS desktop dictionary written in Rust (sub-millisecond offline search, macOS Keychain, Menu Bar Tray, Global Shortcut `Cmd+Shift+K`) alongside a React-based Browser Extension (Popup, Inline Popover, Side Panel) with identical visual identity and rapid MVP delivery.

## Decision
Use **Tauri v2** for the desktop application: all core indexing, `.vdict` pack loading, Keychain storage, AI BYOK HTTP requests, and local IPC run in Rust workspace crates (`crates/*` + `src-tauri`), while the UI layer uses React 19 sharing `@vedict/ui`, `@vedict/design-tokens`, and `@vedict/schemas` with `apps/extension`.

## Consequences
- 80–85% UI component and token reuse across Desktop and Extension.
- Small macOS bundle (~10–15 MB) using system WKWebView with Rust-grade backend performance.
- Single `pnpm` + `Cargo` monorepo reduces cognitive load and drift.

## Alternatives Rejected
- **Pure Rust UI (GPUI / iced / egui)**: 4–6x slower to implement 8 rich macOS screens, searchable dropdowns, diff viewer, and forces maintaining two separate UI systems.
- **Electron**: High RAM footprint, large binary, does not leverage Rust core directly.
