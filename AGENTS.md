# vedict — Engineering & UI Guardrails

## 1. Architecture Summary
- **Monorepo**: `pnpm` workspaces + Turborepo + Cargo workspace.
- **Desktop App (Rust)**: Tauri v2 (`apps/desktop/src-tauri`) + Rust workspace crates (`crates/vedict-core`, `crates/vedict-packs`, `crates/vedict-ai`) + shared React 19 UI (`apps/desktop/src`).
- **Browser Extension (React)**: WXT (Manifest V3) + React 19 (`apps/extension`) reusing `packages/ui`, `packages/design-tokens`, and `packages/schemas`.
- **Offline Storage**: SQLite3 with FTS5 (`rusqlite`, bundled) and `.vdict` packs (zstd-compressed SQLite + `manifest.json`).
- **Desktop <-> Extension Sync**: Localhost `axum` bridge on `127.0.0.1:47821` with local pairing token and read-only IndexedDB cache fallback.

## 2. Non-Negotiable UI & Brand Rules
- **ZERO purple, indigo, violet, or dominant multi-color gradients** anywhere (including AI Explain cards, icons, buttons, badges, and Shimmer skeletons).
- **Solid macOS surfaces only**: Canvas `#FFFFFF` (Light) / `#181B20` (Dark), Sidebar `#F6F7F9` / `#1F2329`, Borders `#E4E7EC` / `#D0D5DD`. No `backdrop-filter`, no glassmorphism, no neon glow, no generic `shadow-xl`.
- **3 Elevation Tiers only**: `Flat` (`none`), `Popover`, `Window` via `--vd-elevation-*` tokens.
- **Icons & Text**: Monochrome stroke icons (`fill="none"`, `stroke="currentColor"`) with ZERO tinted box/circle icon containers. ZERO decorative emojis in UI, logs, CLI output, or code comments (use `[INFO]`, `[WARN]`, `[ERR]`).
- **Semantic Tokens only**: Always use `--vd-*` CSS custom properties from `packages/design-tokens/tokens.css`. Never scatter hardcoded hex or `dark:*` overrides.
- **Neutral Shimmer**: AI loading states MUST use `--vd-shimmer-base` and `--vd-shimmer-highlight` horizontal shimmer bars.
- **Native macOS Controls**: Flush `2px` underline tabs, neutral Finder row selection (`#E4E8EE` / `#2D333D`), searchable dropdowns for Language, Domain, AI Provider, Model, and UI Font (**Open Sans** default), plus `scrollbar-gutter: stable; scrollbar-width: thin;` across all scrollable areas.
- **Plain-Text Metadata (ZERO Pill / Chip / Badge Styling)**: NEVER render metadata (dimensions, languages, categories/domains, counts, status labels, specs, filenames, or eyebrow tags) as pills, chips, or tinted badges. Render metadata strictly as **plain, unbolded text** (`font-weight: 400`, `--vd-ink-secondary` / `--vd-ink-muted`), separated by `·` or subtle `1px` hairline borders ONLY when structural separation is needed. Avoid bolding inside body metadata runs; reserve bold strictly for primary headings and headwords.

## 3. Data, Localization & AI BYOK Rules
- **6 Target Languages**: `vi`, `ja`, `zh`, `ko`, `fr`, `de` (from `en`).
- **5 Domains**: `tech`, `medical`, `legal`, `finance`, `engineering`.
- **Settings Scope Inheritance**: Every lookup surface inherits `defaultTargetLang` and `defaultDomain` from Settings, allows inline temporary override, and exposes a 1-click reset to Settings defaults.
- **AI BYOK Security**: Store API keys ONLY in macOS Keychain via Rust `keyring` crate. Never persist plaintext API keys in SQLite, `localStorage`, `chrome.storage`, or JSON exports (`apiKeyMasked` only). All LLM requests go directly from Rust `vedict-ai` with zero proxy server.
- **Closed Contribution Loop**: Both Not-Found lookups and AI Explain results pre-fill the Contribution modal (`word`, `targetLang`, `domain`, AI content/source) and route into the Review Queue (`new_term` vs `translation_edit` auto-detected) before merging into SQLite FTS5.

## 4. SDLC Gate
- Always follow `Planner -> Developer -> Reviewer`. Before cross-crate or schema changes, draft a concise plan and wait for confirmation.
- Verify Rust with `cargo test` and TypeScript/React with `pnpm typecheck && pnpm test` before marking a task done.
