# ADR-003: WXT + React 19 + Shadow DOM for Browser Extension

- **Status**: Accepted
- **Date**: 2026-12-14

## Context
The Browser Extension must deliver three surfaces (Popup, Floating Inline Popover on text selection, Side Panel) with exact macOS solid-surface parity and zero CSS collision with arbitrary host webpages.

## Decision
Use **WXT** (Manifest V3, Vite) with React 19. Mount the floating Inline Selection Popover inside an isolated Shadow DOM (`createShadowRootUi`) with scoped `tokens.css`, positioned dynamically with `@floating-ui/dom`.

## Consequences
- Complete CSS isolation from host pages; popover floats cleanly over content and flips automatically near viewport edges.
- Unified build pipeline targeting Chrome/Arc/Edge and Safari Web Extension.
