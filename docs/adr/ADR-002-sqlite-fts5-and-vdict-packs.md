# ADR-002: SQLite FTS5 (`rusqlite`) & Compressed `.vdict` Pack Format

- **Status**: Accepted
- **Date**: 2026-12-14

## Context
The app must search 150,000+ specialized multi-language terms offline in <1ms, handle Vietnamese queries with or without diacritics, and support importing/toggling third-party `.vdict` dictionary packs.

## Decision
Embed SQLite3 via `rusqlite` (`bundled` feature) with FTS5 (`tokenize='unicode61 remove_diacritics 2'`). Define `.vdict` packs as `zstd`-compressed archives containing `manifest.json` (id, name, author, version, domain, languages, sha256) and a read-only `pack.sqlite` attached on demand.

## Consequences
- Sub-millisecond prefix and full-text lookup with minimal RAM usage.
- Atomic pack install, toggle, and review-merge transactions.

## Alternatives Rejected
- **In-memory JSON files**: Poor scaling and slow startup as packs grow.
- **Tantivy**: Unnecessary operational complexity for relational dictionary + review workflows in MVP.
