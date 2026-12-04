# DeExtension

<p align="center">
  <img src="public/icon.svg" width="100" height="100" alt="DeExtension Logo" />
</p>

<p align="center">
  <strong>Universal Browser Extension Source Viewer, Decompiler, Downloader &amp; Marketplace</strong>
</p>

<p align="center">
  <a href="https://github.com/tech-anupam/DeExtension"><img src="https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js" alt="Next.js" /></a>
  <a href="https://github.com/tech-anupam/DeExtension"><img src="https://img.shields.io/badge/React-19-blue?style=flat-square&logo=react" alt="React 19" /></a>
  <a href="https://github.com/tech-anupam/DeExtension"><img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" /></a>
  <a href="https://github.com/tech-anupam/DeExtension"><img src="https://img.shields.io/badge/Design-Material_3-6750A4?style=flat-square" alt="Material Design 3" /></a>
  <a href="https://github.com/tech-anupam/DeExtension/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="License" /></a>
  <a href="https://github.com/tech-anupam/DeExtension/stargazers"><img src="https://img.shields.io/github/stars/tech-anupam/DeExtension?style=flat-square&color=yellow" alt="Stars" /></a>
</p>

---

## Overview

DeExtension is a high-performance web platform engineered to discover, inspect, decompile, and extract the complete source code of any browser extension. It eliminates the need for manual CRX binary stripping or external decompiler tooling.

Users can browse an integrated cross-store Marketplace (Chrome Web Store, Firefox Add-ons, Edge Add-ons), search extensions live, or provide custom store URLs and package files (.crx, .xpi, .zip) to access an in-browser code viewer with real-time syntax highlighting, regex searching, and in-file find & replace.

---

## Key Capabilities

| Feature | DeExtension | Legacy crxviewer |
|---|---|---|
| User Interface | Material Design 3 (M3) | Legacy HTML4 / Web 1.0 Table |
| Extension Marketplace | Curated + Live Mozilla AMO Search | None |
| Direct Store Fetching | Server-side CORS bypass | Fragmented XHR proxy |
| Responsive / Mobile-First | Native bottom sheet & FAB layout | Broken viewport |
| Package Support | CRX3, CRX2, XPI, ZIP, NEX | CRX2, Partial CRX3 |
| Stores Supported | Chrome, Firefox, Edge, Opera | Chrome, Firefox AMO |
| Code Formatting | Integrated AST-aware Beautifier | External JSBeautifier dependency |
| In-File Search | Regex, match counter, find & replace | Basic browser search |
| Theme Support | System-aware Light & Dark tokens | Fixed dark contrast |
| Export | Normalized ZIP archive | Uncompressed stream |

---

## Marketplace Features

- **Categorized Discovery:** Developer Tools, Security & Privacy, Productivity, Utilities, AI & Automation.
- **Store Filtering:** Toggle between Chrome Web Store, Firefox Add-ons, Microsoft Edge Add-ons, or view All.
- **Real-Time Search:** Live queries across local catalog and Mozilla Add-ons (AMO) search API.
- **One-Click Actions:**
  - **View Source:** Instantly unpacks and renders the extension source tree in DeExtension.
  - **Download Package:** Directly downloads the upstream CRX/XPI binary.
  - **Store Link:** Opens the official store listing.

---

## Supported Input Sources

1. **Chrome Web Store**
   - URL: `https://chromewebstore.google.com/detail/<name>/<id>`
   - Direct 32-character Extension ID (e.g., `cjpalhdlnbpafiamejdnhcphjbkeiagm`)
   - Configurable target OS, architecture, and Chrome channel version

2. **Firefox Add-ons (AMO)**
   - URL: `https://addons.mozilla.org/en-US/firefox/addon/<slug>/`
   - Direct addon slug with manifest version resolution

3. **Microsoft Edge Add-ons**
   - URL: `https://microsoftedge.microsoft.com/addons/detail/<name>/<id>`

4. **Opera Add-ons**
   - URL: `https://addons.opera.com/extensions/details/<slug>/`

5. **Local Package Files**
   - Drag and drop `.crx`, `.xpi`, `.zip`, `.nex` directly into the web application

---

## Architecture

```
deextension/
├── public/
│   ├── favicon.svg              # SVG application favicon
│   └── icon.svg                 # Vector branding icon
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── fetch-extension/
│   │   │   │   └── route.ts     # Edge/Server proxy fetching CRX/XPI binaries
│   │   │   └── search-extensions/
│   │   │       └── route.ts     # Live search across catalog and Mozilla AMO
│   │   ├── globals.css          # M3 design token system and component styling
│   │   ├── layout.tsx           # Base HTML layout and theme initialization
│   │   └── page.tsx             # Root page entry
│   ├── components/
│   │   ├── AppBar.tsx           # Header bar with navigation, tabs, theme toggle, and star action
│   │   ├── HomePage.tsx         # Primary state controller and view orchestrator
│   │   ├── LandingView.tsx      # URL intake, store query builder, drop zone, and history
│   │   ├── MarketplaceView.tsx  # Interactive extension store browser with filters
│   │   ├── ViewerView.tsx       # Split view tree, code viewer, search, and find-replace
│   │   ├── LoadingOverlay.tsx   # Asynchronous loading indicator
│   │   └── Toast.tsx            # Transient notification system
│   └── lib/
│       ├── beautifier.ts        # In-browser script and stylesheet un-minifier
│       ├── crx-parser.ts        # Binary CRX2/CRX3 header stripper and ZIP unpacker
│       ├── file-icons.ts        # MIME type mapping, file categories, and icons
│       ├── highlighter.ts       # Zero-dependency token-level syntax highlighter
│       ├── marketplace-data.ts  # Curated popular extensions database
│       └── store-urls.ts        # Store URL validator and query string builder
├── next.config.ts
├── package.json
├── postcss.config.mjs
└── tsconfig.json
```

---

## API Reference

### `GET /api/fetch-extension`

Fetches and streams the raw extension binary package from upstream web store distribution endpoints.

| Parameter | Type | Required | Description |
|---|---|---|---|
| `store` | `string` | Yes | Target store: `chrome`, `firefox`, `edge`, or `opera` |
| `id` | `string` | Yes | Extension ID or slug |
| `os` | `string` | No | Target platform (`win`, `mac`, `linux`, `cros`, `android`). Default: `win` |
| `arch` | `string` | No | Target architecture (`x86-64`, `arm64`, `arm`, `x86-32`). Default: `x86-64` |
| `prodversion`| `string` | No | Target Chromium version string. Default: `130.0.0.0` |

### `GET /api/search-extensions`

Searches extensions across the curated catalog and queries live Mozilla AMO endpoints.

| Parameter | Type | Required | Description |
|---|---|---|---|
| `q` | `string` | No | Search query text (name, author, keyword) |
| `store` | `string` | No | Store filter (`all`, `chrome`, `firefox`, `edge`). Default: `all` |
| `category` | `string` | No | Category filter (`all`, `devtools`, `security`, `productivity`, `utilities`, `ai`). Default: `all` |

---

## Development Setup

### Prerequisites

- Node.js 18.18.0 or newer
- pnpm 9.0.0 or newer

### Installation

Clone the repository:

```bash
git clone https://github.com/tech-anupam/DeExtension.git
cd DeExtension
```

Install project dependencies:

```bash
pnpm install
```

Start the local development server:

```bash
pnpm dev
```

The application will be accessible at `http://localhost:3000`.

### Production Build

Compile and optimize the Next.js production build:

```bash
pnpm build
pnpm start
```

---

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

Developed and maintained by [tech-anupam](https://github.com/tech-anupam).
