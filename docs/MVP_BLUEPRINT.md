# vedict — Engineering Blueprint, Resources, Rules, ADRs & MVP Plan

Tài liệu tổng hợp toàn bộ quyết định thương hiệu, giao diện, quy chuẩn kỹ thuật, kiến trúc (ADR), tech stack và lộ trình triển khai MVP nhanh nhất cho **vedict** — ứng dụng từ điển thuật ngữ chuyên ngành cho macOS (Rust) kèm tiện ích mở rộng trình duyệt (React).

## 1. Tài nguyên đã chốt (Locked Resources)

### 1.1 Bộ nhận diện & Tài nguyên hình ảnh (`vedict_Brand_Assets.zip` — 58 tệp)

| Nhóm tài nguyên | Đường dẫn trong gói | Mục đích tích hợp trực tiếp vào Repo |
| :--- | :--- | :--- |
| Logo & Wordmark SVG | `01_logo_svg/logo-*.svg` (10 tệp) | Splash screen, Header, Extension Popup, Dark/Light lockups |
| Bộ 8 icon UI đơn sắc | `01_logo_svg/ui_icons/icon-*.svg` | Search, Book Open, Bookmark, Command, Copy, Layers, Offline, Volume |
| Biểu tượng macOS | `02_desktop_app_icons/macos/vedict.icns`, `AppIcon.iconset/` | Gắn trực tiếp vào `apps/desktop/src-tauri/icons/` |
| Biểu tượng Windows & Web | `windows/vedict.ico`, `web_favicon/`, `png/icon-*.png` | Extension manifest icons (`16/32/48/128`), Web favicon |
| Menu Bar Tray | `tray/trayTemplate.png`, `trayTemplate@2x.png` | macOS status bar template icon tự thích nghi Light/Dark |
| Visual đóng gói | `03_brand_visuals/dmg-installer-bg-660x400*.png`, `splash-screen-1280x720.png` | Nền bộ cài `.dmg` và màn hình khởi động |
| Design Tokens | `04_design_tokens/{tokens.css,tokens.json,theme.ts,tailwind.brand.js}` | Nguồn chuẩn cho `packages/design-tokens` |
| Tài liệu thương hiệu | `05_brand_guidelines/vedict_Brand_Guidelines.pdf` | Quy chuẩn màu sắc, khoảng cách an toàn, độ tương phản |

### 1.2 Ma trận 8 màn hình & Chế độ tương tác (`vedict_UI_Showcase.html`)

| STT | Màn hình / Bề mặt | Phạm vi chức năng đã chốt |
| :--- | :--- | :--- |
| 00 | **Trang Main** (`#screen-home`) | Điều hướng trái nền đặc, thanh tra cứu hợp nhất có dropdown tìm kiếm ngôn ngữ đích và chuyên ngành |
| 01 | **Tra cứu chính** (`#screen-main`) | Cửa sổ Master–Detail cao cố định; danh sách và vùng đọc cuộn độc lập; thẻ **AI Explain (BYOK)** kèm Shimmer loading; bản dịch cộng đồng có nút Like; trạng thái không tìm thấy hỗ trợ đóng góp nhanh và chạy AI Explain |
| 02 | **Tra nhanh nổi** (`#screen-spotlight`) | Modal nổi gọi bằng phím tắt toàn cục (`⌘⇧K`), đóng bằng `ESC`, click nền hoặc nút `×`; hỗ trợ đóng góp nhanh khi không có kết quả |
| 03 | **So sánh song song** (`#screen-compare`) | Đối chiếu 2 thuật ngữ dễ nhầm lẫn song song trên cả desktop và mobile |
| 04 | **Kho từ & Gói** (`#screen-library`) | Tab từ đã lưu (bảng desktop, thẻ mobile, xuất JSON v2.0) và tab Gói từ điển `.vdict` (tác giả, lượt tải, nút Like, bật/tắt gói, tải gói `.vdict` lên) |
| 05 | **Duyệt từ** (`#screen-review`) | Hàng chờ kiểm duyệt 2 cột (Pending / Approved / Rejected), lọc tìm kiếm theo ngôn ngữ và chuyên ngành, xem diff song song cho đề xuất cải thiện bản dịch, nút duyệt hợp nhất thẳng vào kho từ |
| 06 | **Browser Extension** (`#screen-extension`) | 3 bề mặt đồng bộ: **Toolbar Popup**, **Tra trực tiếp khi bôi đen** (popover nổi định vị động theo vùng chọn, có chọn ngôn ngữ đích và chuyên ngành tại chỗ) và **Side Panel** (quét thuật ngữ trong trang + tra toàn kho) |
| 07 | **Cài đặt** (`#screen-settings`) | Tab **General** (giao diện, ngôn ngữ ứng dụng, ngôn ngữ đích và chuyên ngành mặc định), **AI Provider (BYOK)** (bật/tắt, Provider/Model tìm kiếm, API Key ẩn/hiện + kiểm tra kết nối, Base URL, Temperature, Auto-Explain, Custom Prompts + biến ngữ cảnh), Chung & Menu Bar, Phím tắt, Hiển thị & Đọc, Âm thanh, Dữ liệu ngoại tuyến (xuất JSON v2.0) |

### 1.3 Phạm vi dữ liệu & Ngôn ngữ đã chốt

- **6 ngôn ngữ đích** (từ nguồn `EN`): Tiếng Việt (`vi`), Tiếng Nhật (`ja`), Tiếng Trung (`zh`), Tiếng Hàn (`ko`), Tiếng Pháp (`fr`), Tiếng Đức (`de`).
- **5 chuyên ngành cốt lõi**: CNTT (`tech`), Y khoa (`medical`), Pháp lý (`legal`), Tài chính (`finance`), Kỹ thuật (`engineering`).
- **5 nhóm AI Provider BYOK**: `OpenAI`, `Anthropic Claude`, `Google Gemini`, `OpenRouter`, `Custom OpenAI-Compatible` (Ollama, LM Studio, vLLM).
- **4 biến ngữ cảnh Custom Prompt**: `{{word}}`, `{{targetLang}}`, `{{domain}}`, `{{standard}}`.
- **Hợp đồng dữ liệu JSON v2.0 (`schemaVersion: "2.0"`)**: Áp dụng thống nhất cho xuất Kho từ đã lưu, Cấu hình hệ thống (có `aiByok` ẩn khóa `apiKeyMasked`), Dữ liệu Extension và Hàng chờ Duyệt từ.

---

## 2. Quy tắc bắt buộc (Design, Security & Engineering Rules)

### 2.1 Quy tắc Giao diện & Design System (Không thỏa hiệp)

1. **Cấm tuyệt đối màu tím / chàm / violet và gradient đa sắc**: Toàn bộ UI (kể cả thẻ AI Explain, nút AI và Shimmer) chỉ dùng hệ màu trung tính macOS + Classic Mac Blue (`#0A58CA` sáng / `#4D94FF` tối) + Signal Terracotta (`#C2410C` sáng / `#EA6A2B` tối).
2. **Bề mặt đặc (Solid Surfaces), không Glassmorphism**: Không dùng `backdrop-filter`, không dùng glow phát sáng, không dùng `shadow-xl` chung chung. Chỉ dùng đúng 3 bậc độ nổi:
   - `Flat`: `none` + viền hairline `1px solid var(--vd-border-subtle)`
   - `Popover`: `0 2px 8px rgba(20, 23, 26, 0.06), 0 0 0 1px rgba(20, 23, 26, 0.08)`
   - `Window`: `0 8px 24px rgba(20, 23, 26, 0.09), 0 0 0 1px rgba(20, 23, 26, 0.10)`
3. **Token ngữ nghĩa duy nhất (Semantic CSS Tokens)**: Mọi màu sắc, viền, chữ và Shimmer phải đi qua biến `--vd-*` cho cả Light và Dark mode; cấm hardcode mã màu rải rác hoặc nền đen tuyệt đối `#000000` kèm chữ `#FFFFFF`.
4. **Shimmer loading trung tính**: Khi gọi API AI Explain, hiển thị khung xương Shimmer dùng `--vd-shimmer-base` (`#EAECEF` sáng / `#232830` tối) và `--vd-shimmer-highlight` (`#F7F8FA` sáng / `#313844` tối), chạy chuyển động ngang mượt mà, không phát sáng màu.
5. **Icon đơn sắc không khung nền, không Emoji**: Chỉ dùng icon nét đơn sắc (`stroke="currentColor"`, `fill="none"`) đặt trực tiếp không có hộp vuông/tròn tô màu nền phía sau. Cấm hoàn toàn emoji trang trí trong UI, log CLI và comment mã nguồn (log chỉ dùng `[INFO]`, `[WARN]`, `[ERR]`).
6. **Quy chuẩn thành phần macOS**: Tab gạch chân phẳng `2px`, danh sách chọn nền xám Finder (`#E4E8EE` sáng / `#2D333D` tối), thẻ nhãn bo góc `4px` kèm chấm màu ngữ nghĩa `6px`, mọi dropdown chọn ngôn ngữ/chuyên ngành/provider/model đều hỗ trợ tìm kiếm nhanh.
7. **Bố cục theo luồng công việc**: Ưu tiên Master–Detail, thanh công cụ 1 dòng không tràn trên màn hình lớn, bảng chi tiết ngang hoặc thẻ gọn trên di động; cấm lặp lại lưới 3 cột căn giữa kiểu landing page.

### 2.2 Quy tắc Scope Ngôn ngữ, Đóng góp & AI BYOK

1. **Kế thừa Settings Scope mặc định**: Mọi bề mặt tra cứu (Desktop và Extension) lấy `defaultTargetLang` và `defaultDomain` từ Cài đặt làm mặc định; khi người dùng đổi tạm trên thanh công cụ phải hiển thị trạng thái ghi đè và cung cấp nút 1 chạm quay về mặc định Settings.
2. **Luồng đóng góp khép kín**:
   - Tìm không thấy → Hiện nút đóng góp tự điền sẵn từ khóa, ngôn ngữ đích và chuyên ngành hiện tại.
   - Có kết quả AI Explain → Hiện nút `Đóng góp kết quả AI này` tự điền nghĩa, định nghĩa, ví dụ và gắn nguồn `AI BYOK · <Provider> (<Model>)`.
   - Khi gửi form đóng góp: tự phát hiện từ đã tồn tại trong từ điển (`translation_edit` để hiển thị diff song song) hay từ mới hoàn toàn (`new_term`), đẩy vào hàng chờ `Duyệt từ` trước khi hợp nhất vào kho chính.
3. **Bảo mật khóa BYOK (Zero-Proxy, Local Keychain)**:
   - API Key trên macOS bắt buộc lưu bằng **macOS Keychain** (Rust `keyring` crate), không lưu plaintext trong SQLite hay file JSON cấu hình.
   - Mọi request tới OpenAI/Anthropic/Gemini/OpenRouter/Custom đi trực tiếp từ tầng Rust (`reqwest`), không qua server trung gian.
   - Khi xuất JSON cấu hình chỉ xuất chuỗi đã che (`apiKeyMasked`), không bao giờ xuất key thật.

### 2.3 Quy tắc Kỹ thuật & Quy trình Agent (SDLC)

1. **Cổng kiểm soát `Planner → Developer → Reviewer`**: Trước khi thay đổi kiến trúc hoặc thêm crate/package mới, lập kế hoạch ngắn gọn và xác nhận ranh giới module trước khi sinh mã.
2. **Hợp đồng kiểu chặt chẽ Rust ↔ TypeScript**: Mọi payload IPC và JSON v2.0 phải định nghĩa schema rõ ràng bằng `serde` (Rust) + `Zod` (TypeScript), kèm unit test kiểm chứng tương thích.
3. **Cô lập DOM cho Extension**: Giao diện **Tra trực tiếp (Bôi đen)** bắt buộc render trong **Shadow DOM** riêng để không bao giờ xung đột CSS với trang web đang đọc và luôn nổi trên nội dung với `z-index` kiểm soát chặt.

---

## 3. Tech Stack đã chốt (Tối ưu tốc độ ra MVP)

Mục tiêu cốt lõi là dùng **Rust cho ứng dụng Desktop**, **React cho Extension UI**, đồng thời **tái sử dụng tối đa 80–85% mã nguồn giao diện, token và schema** để không phải viết lại 2 bộ UI song song.

| Tầng hệ thống | Công nghệ chốt | Lý do chọn cho tốc độ MVP |
| :--- | :--- | :--- |
| **Monorepo & Build** | `pnpm` Workspaces + `Turborepo` + Cargo Workspace | Quản lý chung Rust crates, React Desktop, React Extension và gói UI/Tokens trong 1 repo |
| **Desktop App Shell (Rust)** | **Tauri v2** (`rust` 1.82+, `tokio`, `serde`) | Nhẹ (~10–15 MB RAM/bundle gốc), tận dụng toàn bộ sức mạnh Rust cho FTS5, Keychain, Tray, Global Shortcut (`⌘⇧K`), đồng thời dùng chung component React với Extension |
| **Core Search Engine (Rust)** | `rusqlite` (bundled SQLite3 + **FTS5**) | Tra cứu full-text + prefix dưới `1 ms` cho 150.000+ thuật ngữ hoàn toàn ngoại tuyến, không cần dịch vụ tìm kiếm ngoài |
| **Pack Format (`.vdict`)** | SQLite read-only database nén `zstd` + manifest JSON v2.0 | Tải/gắn gói tức thì bằng `ATTACH DATABASE`, kiểm tra chữ ký SHA-256 đơn giản, không cần parse JSON lớn vào RAM |
| **AI BYOK Client (Rust)** | `reqwest` (rustls) + `keyring` (macOS Keychain) + streaming SSE | Tránh lỗi CORS của WebView/Extension, bảo mật key chuẩn macOS, dùng chung 1 adapter cho 5 provider |
| **Desktop ↔ Extension Bridge** | Localhost HTTP/JSON server nội bộ (`axum` trên `127.0.0.1:47821`) | Extension gọi thẳng SQLite FTS5, AI BYOK và hàng chờ Duyệt từ của app Desktop mà không phải lưu API Key trong trình duyệt |
| **Browser Extension (React)** | **WXT** (Manifest V3, Vite) + **React 19** + TypeScript | Hỗ trợ sẵn Popup, Side Panel, Content Script bọc **Shadow DOM** (cho Popover bôi đen), HMR tức thì và build được cả Chrome lẫn Safari |
| **Styling & Shared UI** | **Tailwind CSS v4** + `@vedict/design-tokens` (`tokens.css`) + `lucide-react` | Khóa cứng màu `--vd-*`, bỏ hoàn toàn style trùng lặp, dùng chung component giữa Desktop và Extension |
| **State & Validation** | **Zustand** + **TanStack Query** + **Zod** | Nhẹ, dễ quản lý trạng thái loading Shimmer, cache AI Explain và validate chặt JSON v2.0 |
| **Testing & Quality** | `cargo test` + **Vitest** + Biome (lint/format) | Kiểm thử tự động nhanh cho FTS5, `.vdict` loader, AI prompt template và Zod schema |

### Cấu trúc Monorepo đề xuất

```text
vedict/
├── CLAUDE.md
├── AGENTS.md
├── Cargo.toml                        # Cargo workspace (core, ai, packs, desktop)
├── pnpm-workspace.yaml               # pnpm workspace (apps/*, packages/*)
├── turbo.json
├── crates/
│   ├── vedict-core/                  # SQLite FTS5 engine, term/i18n/review queries, schema types
│   ├── vedict-packs/                 # .vdict pack manifest, zstd unpack, SHA-256 verify, import/export
│   └── vedict-ai/                    # BYOK provider adapters (OpenAI/Claude/Gemini/OpenRouter/Custom), prompt renderer, Keychain
├── apps/
│   ├── desktop/
│   │   ├── src-tauri/                # Tauri v2 commands, Tray, Global Shortcut (Cmd+Shift+K), local axum bridge
│   │   └── src/                      # React 19 desktop app (8 screens dùng @vedict/ui)
│   └── extension/                    # WXT + React 19 (entrypoints: popup, sidepanel, content-popover Shadow DOM, background)
├── packages/
│   ├── design-tokens/                # tokens.css, tokens.json, theme.ts (từ vedict_Brand_Assets)
│   ├── schemas/                      # Zod v2.0 schemas (Config, Term, Pack, Contribution, AI BYOK)
│   └── ui/                           # Shared components (SearchableDropdown, TermDetail, AiExplainCard + Shimmer, ContributionModal)
└── docs/
    ├── RESOURCES.md
    ├── TECH_STACK.md
    ├── MVP_PLAN.md
    └── adr/
```

---

## 4. Architecture Decision Records (ADRs)

### ADR-001: Chọn Tauri v2 (Rust Backend + React UI dùng chung) cho Desktop App
- **Bối cảnh**: Cần ứng dụng macOS hiệu năng cao viết bằng Rust (tra cứu ngoại tuyến <1ms, Menu Bar Tray, Global Shortcut, Keychain) đồng thời xây dựng Browser Extension bằng React trong thời gian MVP ngắn nhất.
- **Quyết định**: Dùng **Tauri v2** với lõi nghiệp vụ hoàn toàn bằng Rust (`crates/*` + `src-tauri`) và lớp giao diện React 19 dùng chung qua `packages/ui`.
- **Hệ quả**: Tái sử dụng trực tiếp `SearchableDropdown`, `AiExplainCard` (kèm Shimmer), `TermDetail`, `ContributionModal` và `tokens.css` giữa Desktop và Extension; dung lượng bản cài macOS nhỏ (~10–15 MB) nhờ WKWebView hệ thống.
- **Phương án đã loại**:
  - *GPUI / iced / egui thuần Rust*: Mất gấp 4–6 lần thời gian để dựng lại 8 màn hình, dropdown tìm kiếm, diff review và phải bảo trì 2 hệ UI khác hoàn toàn với React Extension.
  - *Electron*: Tốn RAM, gói cài lớn (>100 MB), không tận dụng được Rust thuần như yêu cầu.

### ADR-002: SQLite FTS5 (`rusqlite` bundled) và định dạng gói `.vdict`
- **Bối cảnh**: Ứng dụng phải tra cứu ngoại tuyến hàng trăm nghìn thuật ngữ đa ngôn ngữ (6 ngôn ngữ đích, 5 chuyên ngành), hỗ trợ bật/tắt và tải gói từ điển lên.
- **Quyết định**: Lưu kho từ và chỉ mục bằng **SQLite FTS5** (tokenizer `unicode61 remove_diacritics 2` để gõ tiếng Việt không dấu vẫn ra kết quả chính xác). Mỗi gói `.vdict` là tệp nén `zstd` chứa `manifest.json` (tác giả, phiên bản, chuyên ngành, ngôn ngữ, checksum) và `pack.sqlite`.
- **Hệ quả**: Tìm kiếm ổn định dưới `1 ms`, thêm/bật/tắt gói tức thì mà không cần đọc toàn bộ JSON vào bộ nhớ.
- **Phương án đã loại**: *JSON phẳng nạp RAM* (tốn RAM khi mở rộng nhiều gói), *Tantivy* (dư thừa độ phức tạp cho MVP từ điển có cấu trúc quan hệ).

### ADR-003: WXT + React 19 + Shadow DOM cho Browser Extension
- **Bối cảnh**: Extension cần 3 giao diện (Popup, Floating Inline Popover khi bôi đen, Side Panel) giữ nguyên chuẩn hình ảnh macOS đặc và không bị vỡ CSS trên mọi trang web.
- **Quyết định**: Dùng framework **WXT** (Manifest V3) với React 19. Bề mặt **Tra trực tiếp (Bôi đen)** được mount qua `createShadowRootUi` kèm bản sao `tokens.css` và định vị động bằng Floating UI (`@floating-ui/dom`) để tự động lật lên/xuống theo mép màn hình.
- **Hệ quả**: Cô lập CSS 100%, phát triển cực nhanh nhờ Vite HMR, đóng gói được cho Chrome/Arc/Edge và xuất được đích Safari Web Extension.
- **Phương án đã loại**: *Webpack/Rollup cấu hình tay* (tốn thời gian boilerplate MV3 và Shadow DOM).

### ADR-004: Localhost Loopback Bridge giữa Rust Desktop và Browser Extension
- **Bối cảnh**: Extension cần đồng bộ ngữ cảnh Settings (`defaultTargetLang`, `defaultDomain`), kho từ ngoại tuyến, tính năng AI Explain (BYOK) và gửi đóng góp về hàng chờ `Duyệt từ`.
- **Quyết định**: Tauri Desktop chạy một server `axum` cục bộ chỉ lắng nghe trên `127.0.0.1:47821`, bảo vệ bằng cặp token ghép nối cục bộ + kiểm tra `Origin` của extension ID. Extension gọi cầu nối này làm nguồn chính; khi Desktop chưa bật, Extension tự động chuyển về bộ nhớ đệm IndexedDB cục bộ (chỉ đọc) và hiển thị trạng thái ngoại tuyến rõ ràng.
- **Hệ quả**: Không cần máy chủ đám mây ở giai đoạn MVP, khóa API BYOK không bao giờ phải lưu trong trình duyệt, dữ liệu đồng bộ tức thì 100%.
- **Phương án đã loại**: *Chrome Native Messaging ngay từ đầu* (phức tạp khi cài manifest native trên nhiều trình duyệt macOS khác nhau; có thể bổ sung ở v1.1).

### ADR-005: Kiến trúc AI Provider (BYOK) trực tiếp từ Rust + macOS Keychain
- **Bối cảnh**: Người dùng cần tự nhập khóa API cho 5 nhóm Provider, tùy biến Custom Prompt, xem hiệu ứng Shimmer trong lúc chờ phản hồi và đóng góp kết quả AI vào từ điển.
- **Quyết định**: Tập trung hóa logic gọi LLM trong `crates/vedict-ai` với trait `AiProviderClient` (chuẩn hóa 2 giao thức: OpenAI-compatible cho OpenAI/OpenRouter/Custom, và native adapter cho Anthropic + Gemini). Khóa API lưu qua crate `keyring` vào macOS Keychain. Frontend kích hoạt trạng thái `isLoading` hiển thị Shimmer skeleton trung tính trong lúc chờ Tauri invoke trả về kết quả có cấu trúc JSON (`meaning`, `summary`, `exampleEn`, `exampleLoc`, `caution`).
- **Hệ quả**: Không lộ khóa API ra ngoài máy, không vướng CORS, dễ thêm streaming SSE ở bản nâng cấp mà không đổi hợp đồng UI.

### ADR-006: Hợp đồng dữ liệu JSON v2.0 & Quy trình Duyệt từ khép kín
- **Bối cảnh**: Hệ thống cần hỗ trợ đa ngôn ngữ, kế thừa phạm vi Settings và kiểm soát chất lượng thuật ngữ đóng góp (từ tìm không thấy, cải thiện bản dịch hoặc AI Explain).
- **Quyết định**: Đóng băng `schemaVersion: "2.0"` trong `packages/schemas` (Zod) và `crates/vedict-core` (Serde). Mọi đóng góp tạo bản ghi `contributions` trạng thái `pending` (`new_term` hoặc `translation_edit`); khi duyệt (`approved`), Rust thực hiện transaction SQLite hợp nhất nguyên tử vào bảng `terms` / `term_translations` và cập nhật lại chỉ mục FTS5 ngay lập tức.

---

## 5. Kế hoạch triển khai MVP nhanh nhất (4 Tuần / 4 Sprint)

Chiến lược **Vertical Slice**: mỗi tuần đều cho ra bản chạy thật trên macOS để kiểm thử ngay.

### Tuần 1 — Nền tảng Monorepo, Design System & Core Tra cứu Rust (Offline <1ms)
- **Mục tiêu**: Khởi tạo workspace `pnpm` + `Cargo`, tích hợp toàn bộ `vedict_Brand_Assets` và `tokens.css`, chạy được cửa sổ macOS **Tra cứu chính** với dữ liệu SQLite FTS5 thật.
- **Hạng mục chính**:
  1. Khởi tạo monorepo (`packages/design-tokens`, `packages/schemas`, `packages/ui`, `crates/vedict-core`, `apps/desktop`).
  2. Thiết lập schema SQLite (`terms`, `term_translations`, `packs`, `contributions`, `settings`) + bảng ảo `terms_fts` (FTS5 hỗ trợ không dấu) + bộ dữ liệu seed 5 chuyên ngành × 6 ngôn ngữ.
  3. Xây dựng `packages/ui`: `SearchableDropdown`, `TermList`, `TermDetail`, `ScopeBar` (kế thừa mặc định Settings + nút đặt lại).
  4. Dựng **Tra cứu chính** (Master–Detail cuộn độc lập), **Trang Main**, **Cài đặt → General** (Light/Dark, ngôn ngữ đích & chuyên ngành mặc định).
- **Tiêu chí nghiệm thu (Exit Criteria)**: Gõ tìm kiếm (có dấu/không dấu) trả kết quả `< 5 ms`; đổi ngôn ngữ/chuyên ngành mặc định trong Settings tự động áp dụng toàn app; pass `cargo test` & `vitest`.

### Tuần 2 — Phím tắt Tra nhanh (`⌘⇧K`), Kho từ `.vdict` & Luồng Đóng góp / Duyệt từ
- **Mục tiêu**: Hoàn thiện trải nghiệm tra cứu hằng ngày trên macOS và vòng lặp cộng đồng khép kín.
- **Hạng mục chính**:
  1. Tích hợp Menu Bar Tray (`trayTemplate.png`) và Global Shortcut `⌘⇧K` mở cửa sổ **Tra nhanh nổi** (đóng chuẩn bằng `ESC` / click ngoài).
  2. Xây dựng `crates/vedict-packs`: bật/tắt gói `.vdict`, tải gói `.vdict` từ máy, hiển thị tác giả/lượt tải/Like, xuất JSON v2.0.
  3. Hoàn thiện màn hình **So sánh song song** và các bản dịch cộng đồng (Like + sắp xếp theo lượt thích).
  4. Dựng **Modal Đóng góp** (tự điền ngữ cảnh khi tìm không thấy) và màn hình **Duyệt từ** (lọc trạng thái/ngôn ngữ/chuyên ngành, diff song song, duyệt hợp nhất trực tiếp vào SQLite FTS5).
- **Tiêu chí nghiệm thu**: Tìm 1 từ chưa có → bấm Đóng góp → sang Duyệt từ duyệt → tìm lại trong Tra cứu chính & `⌘⇧K` thấy ngay lập tức.

### Tuần 3 — AI Provider (BYOK), Shimmer Loading & Đóng góp từ AI
- **Mục tiêu**: Hoàn thiện toàn bộ luồng AI Explain an toàn cục bộ theo đúng thiết kế đã chốt.
- **Hạng mục chính**:
  1. Xây dựng `crates/vedict-ai`: lưu/đọc/xóa khóa API qua macOS Keychain (`keyring`), adapter cho OpenAI, Anthropic, Gemini, OpenRouter và Custom OpenAI-Compatible.
  2. Dựng màn hình **Cài đặt → AI Provider (BYOK)**: bật/tắt, dropdown tìm kiếm Provider/Model, ô nhập key ẩn/hiện + nút Kiểm tra kết nối, Base URL, Temperature, Auto-Explain và trình sửa **Custom Prompts** kèm chip chèn `{{word}}`, `{{targetLang}}`, `{{domain}}`, `{{standard}}`.
  3. Tích hợp `AiExplainCard` vào **Tra cứu chính** (cả từ có sẵn lẫn từ tìm không thấy) với đầy đủ 4 trạng thái (Chưa bật/Thiếu Key, Sẵn sàng, **Loading Shimmer trung tính**, Đã có kết quả).
  4. Gắn nút **Đóng góp kết quả AI này** mở Modal Đóng góp đã điền sẵn nghĩa/định nghĩa/ví dụ/nguồn `AI BYOK` và tự phân loại `translation_edit` hoặc `new_term`.
- **Tiêu chí nghiệm thu**: Kiểm tra gọi API thật với ít nhất 2 provider (OpenAI/Gemini hoặc Ollama local), xác nhận Key nằm trong Keychain (không lọt ra file JSON export), Shimmer hiển thị mượt ở cả Light/Dark mode.

### Tuần 4 — Browser Extension (React + WXT), Localhost Bridge & Đóng gói MVP
- **Mục tiêu**: Kết nối hoàn chỉnh Extension với Desktop App và đóng gói bản phát hành MVP đầu tiên.
- **Hạng mục chính**:
  1. Mở Localhost Bridge `axum` (`127.0.0.1:47821`) trong `src-tauri` cung cấp endpoints: `/health`, `/search`, `/scope`, `/ai/explain`, `/contributions`.
  2. Dựng `apps/extension` bằng WXT + React 19 tái sử dụng `@vedict/ui`:
     - **Toolbar Popup**: tra nhanh, đồng bộ Settings scope, đóng góp khi không thấy.
     - **Tra trực tiếp (Bôi đen)**: Content Script bọc **Shadow DOM**, popover nổi định vị động bằng Floating UI, chọn ngôn ngữ đích và chuyên ngành ngay trong popover.
     - **Side Panel**: quét thuật ngữ nổi bật trên trang đang đọc + tab tra toàn kho.
  3. Chế độ fallback đọc cache cục bộ khi Desktop app tắt.
  4. Đóng gói `.dmg` macOS (gắn `vedict.icns` + `dmg-installer-bg-660x400@2x.png`) và gói `.zip` Chrome Extension + kiểm thử hồi quy giao diện Light/Dark và responsive.
- **Tiêu chí nghiệm thu**: Bôi đen thuật ngữ trên trang web bất kỳ → Popover nổi đúng vị trí, đổi ngôn ngữ đích trực tiếp, lưu từ hoặc mở thẳng trong ứng dụng macOS; bộ cài `.dmg` và Extension chạy ổn định trên máy sạch.

---

## 6. Ranh giới ngoài phạm vi MVP (Post-MVP v1.1+)

Để giữ đúng tiến độ 4 tuần, các hạng mục sau **chủ động đẩy sang v1.1**:
- Đồng bộ tài khoản đám mây (Cloud Sync / Multi-device auth) và kho gói cộng đồng trực tuyến (Marketplace server).
- Phát hành chính thức bản Windows / Linux (dù Tauri v2 đã sẵn sàng biên dịch chéo).
- OCR tra từ trực tiếp trên ảnh chụp màn hình và tích hợp dịch toàn văn đoạn dài.
- Safari App Store notarization (MVP ưu tiên Chrome/Arc/Edge unpacked + Safari developer build cục bộ).


---

## 7. Bản cập nhật v2.2 — Hệ thống Theme, Open Sans, Extension Settings & Store Publishing Kit

Bản tổng hợp `vedict_v2` bổ sung đầy đủ các nâng cấp giao diện và tài nguyên xuất bản trình duyệt:

1. **Typography & Chống giật bố cục Scrollbar (`tokens.css` v2.2)**:
   - Font giao diện mặc định: **Open Sans** (`--font-ui`), hỗ trợ bộ chọn tìm kiếm 4 phông chữ (`Open Sans`, `SF Pro`, `Inter`, `System UI`) trong `Cài đặt → General`.
   - Áp dụng đồng bộ `scrollbar-gutter: stable; scrollbar-width: thin;` cùng thanh cuộn WebKit `6px` trên toàn bộ vùng cuộn để bật/tắt scrollbar không bao giờ làm co bề ngang nội dung.
2. **Hệ thống Theme & Giao diện (`Cài đặt → Theme & Giao diện`)**:
   - 3 chế độ màu: `Sáng đặc`, `Graphite tối`, `Theo hệ thống`.
   - 6 bộ giao diện nền đặc không tím (`macOS Classic`, `Warm Paper`, `Nordic Slate`, `Clinical Sage`, `High Contrast`, `Neutral Mono`), 5 màu nhấn (`Mac Blue`, `Clinical Teal`, `Terracotta`, `Amber`, `Graphite`), 3 mật độ hiển thị (`Thoáng / Tiêu chuẩn / Gọn`) và 3 bán kính bo góc (`4px / 6px / 10px`), đồng bộ hoàn toàn vào schema JSON v2.0.
3. **Trang Cài đặt Extension (`options.html` trong `vedict_UI_Showcase.html`)**:
   - Thiết kế nhất quán kiểu macOS Settings 2 cột với 4 nhóm cấu hình: `General & Phạm vi`, `Bôi đen & Quét trang` (kèm Domain Blocklist tương tác), `Desktop Bridge & AI` (`127.0.0.1:47291` / cấu hình localhost), và `Quyền & Dữ liệu` (xóa cache & xuất JSON v2.0).
4. **Bộ tài nguyên xuất bản Browser Store (`vedict_Store_Screenshot_Studio.html` + `store_resources/`)**:
   - Ứng dụng Web UI **Screenshot Studio** cho phép tùy biến song ngữ VI/EN, đổi 6 Theme Presets + 5 màu nhấn và xuất PNG chuẩn pixel cho Chrome Web Store, Edge Add-ons, Firefox AMO và Safari.
   - Bộ tài nguyên dựng sẵn: 5 ảnh chụp màn hình `1280×800`, `promo_small_440x280.png`, `promo_marquee_1400x560.png`, gói biểu tượng `vedict_Store_Icons.zip` (`16/32/48/128/256/512`) và tài liệu `STORE_LISTING_COPY.md` kèm giải trình quyền Manifest V3.


### Bản cập nhật v2.3 — Quy tắc hiển thị siêu dữ liệu (Plain-Text Metadata Rule cho AI Agent)
- **Cấm dùng Pill / Chip / Badge cho siêu dữ liệu**: Không bao giờ bọc dimensions, ngôn ngữ (`EN → VI`), chuyên ngành (`CNTT`, `Y học`, `Tài chính`, `Pháp lý`), bộ đếm (`18`, `4`, `+84`), nhãn trạng thái hay tên tệp trong các khung bo tròn/nền màu (dấu hiệu điển hình của giao diện sinh tự động bằng AI).
- **Hiển thị văn bản đơn giản, không in đậm**: Mọi siêu dữ liệu trong phần nội dung đều dùng `font-weight: 400`, màu chữ phụ (`--vd-ink-secondary` / `--vd-ink-muted`), phân tách bằng dấu `·` hoặc đường kẻ mảnh `1px solid var(--vd-border-subtle)` khi cần ranh giới cấu trúc.
- **Phạm vi áp dụng**: Đã ghi thành quy tắc bắt buộc trong `.cursor/rules/01-design-system.mdc`, `CLAUDE.md`, `AGENTS.md`, `tokens.css` (v2.3), đồng thời chuẩn hóa đồng bộ trên `vedict_UI_Showcase.html`, `vedict_Store_Screenshot_Studio.html` và toàn bộ 7 ảnh Browser Store PNG.
