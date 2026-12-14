# ADR-004: Localhost Loopback Bridge for Desktop <-> Extension Sync

- **Status**: Accepted
- **Date**: 2026-12-14

## Context
The Browser Extension needs live access to offline SQLite FTS5 terms, Settings defaults (`defaultTargetLang`, `defaultDomain`), AI BYOK execution, and the Contribution Review Queue without duplicating databases or exposing API keys to browser storage.

## Decision
Expose a localhost-only `axum` HTTP/JSON bridge inside `src-tauri` bound strictly to `127.0.0.1:47821`, authenticated with a per-install pairing token and Extension `Origin` check. Fall back to read-only IndexedDB cache when Desktop is closed.

## Consequences
- Zero cloud infrastructure required for MVP.
- Single source of truth for offline packs, Settings scope, AI BYOK Keychain, and Review Queue.
