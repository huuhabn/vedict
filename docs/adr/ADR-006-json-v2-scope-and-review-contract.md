# ADR-006: Canonical JSON v2.0 & Closed-Loop Review Contract

- **Status**: Accepted
- **Date**: 2026-12-14

## Context
Exports, settings, extension payloads, and community/AI contributions must remain consistent across 6 target languages and 5 domains without schema drift between Rust and TypeScript.

## Decision
Freeze `schemaVersion: "2.0"` in `packages/schemas/schema-v2.json` mirrored by Zod (`packages/schemas`) and Serde (`crates/vedict-core`). Route all Not-Found and AI Explain submissions into the `contributions` queue (`new_term` or `translation_edit`) and merge atomically into FTS5 upon reviewer approval.

## Consequences
- Predictable import/export interoperability and clean audit trail for community and AI-assisted edits.
