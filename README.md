# vedict — MVP Engineering Starter Kit

Bộ tài nguyên, quy tắc thiết kế/kỹ thuật, ADR, JSON Schema v2.0 và CSS Tokens đã chốt để khởi tạo ngay monorepo **vedict** (Rust Desktop Tauri v2 + React Browser Extension WXT).

## Cấu trúc gói tài nguyên

- `CLAUDE.md` / `AGENTS.md`: Quy tắc làm việc bắt buộc cho AI coding agents (Claude Code, Cursor, Codex, Antigravity).
- `.cursor/rules/`: 4 tệp rule tách miền (`01-design-system.mdc`, `02-rust-tauri.mdc`, `03-react-extension.mdc`, `04-data-and-ai-byok.mdc`).
- `docs/MVP_BLUEPRINT.md`: Tài liệu tổng hợp đầy đủ Resources, Rules, Tech Stack, ADRs và Kế hoạch MVP 4 tuần.
- `docs/adr/`: 6 Architecture Decision Records (`ADR-001` đến `ADR-006`).
- `packages/design-tokens/tokens.css`: Hệ biến màu v2.1 (Light Mode nền đặc, Dark Mode Graphite, Domain semantic tags, Shimmer skeleton trung tính).
- `packages/schemas/schema-v2.json`: Hợp đồng dữ liệu JSON Schema v2.0 cho Config, Saved Terms, Contributions và AI BYOK.

## Khởi động nhanh

1. Giải nén thư mục này vào gốc repository Git mới của `vedict`.
2. Sao chép các tệp biểu tượng từ `vedict_Brand_Assets.zip` vào `apps/desktop/src-tauri/icons/` và `apps/extension/public/icon/`.
3. Thực hiện tuần tự theo Sprint 1 → Sprint 4 trong `docs/MVP_BLUEPRINT.md`.
