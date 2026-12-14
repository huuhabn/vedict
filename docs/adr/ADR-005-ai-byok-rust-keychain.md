# ADR-005: Direct-from-Rust AI Provider (BYOK) with macOS Keychain

- **Status**: Accepted
- **Date**: 2026-12-14

## Context
Users bring their own API keys across OpenAI, Anthropic, Google Gemini, OpenRouter, and OpenAI-compatible local servers (Ollama/LM Studio/vLLM), customize prompts with template variables, expect a neutral Shimmer loading state, and want 1-click contribution of AI outputs.

## Decision
Implement `crates/vedict-ai` with a unified `AiProviderClient` trait using `reqwest` (rustls) directly from Rust and store keys exclusively in macOS Keychain (`keyring`). Interpolate `{{word}}`, `{{targetLang}}`, `{{domain}}`, `{{standard}}` before dispatch and return structured fields (`meaning`, `summary`, `exampleEn`, `exampleLoc`, `caution`, `latencyMs`, `tokensUsed`) to drive the React `AiExplainCard` and Contribution pre-fill.

## Consequences
- Zero proxy server cost or privacy liability; zero browser CORS restrictions.
- Plaintext keys never touch disk configs, SQLite, or JSON exports.
