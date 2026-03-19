# Creative Maker — Implementation Plan

## Context

We need to rapidly iterate on ad creative for Google Display and Facebook campaigns across **multiple brands**. Currently, creating 50+ ad variations requires manual design work or AI image generators that produce inconsistent, hard-to-edit results.

**Creative Maker** solves this by using Claude Sonnet 4.6 to generate React component code for each ad variation, then rendering those components to PNG images using Satori + resvg-js. This gives full code-level control over every pixel — no AI image generation models, just programmatic rendering of structured layouts.

**Key behavior**: 50 unique creative concepts, each rendered at every selected ad size (e.g., 50 concepts x 3 sizes = 150 images).

**Multi-brand**: The app supports multiple brand profiles. Each brand has its own colors, fonts, customer research docs, messaging, and logo. Users switch between brands from the UI — nothing is hardcoded.

---

## Tech Stack

- **Frontend**: React + Vite + TypeScript + Tailwind CSS
- **Backend**: Node.js + Express (local server)
- **Image Rendering**: Satori + @resvg/resvg-js (primary), Puppeteer (fallback)
- **AI**: @anthropic-ai/sdk with Claude Sonnet 4.6 (`claude-sonnet-4-6`)
- **Fonts**: Inter (Regular, Bold, SemiBold) — loaded as .woff files for Satori; user can add custom fonts per brand
- **PDF parsing**: pdf-parse (for extracting text from uploaded PDF business docs)

---

## File Structure

```
Creative Maker/
├── package.json
├── tsconfig.json
├── tsconfig.server.json
├── vite.config.ts
├── tailwind.config.ts
├── postcss.config.js
├── .env                              # ANTHROPIC_API_KEY
├── .env.example
├── .gitignore
├── index.html                        # Vite entry HTML
│
├── fonts/
│   ├── Inter-Regular.woff            # Default fonts (always available)
│   ├── Inter-Bold.woff
│   └── Inter-SemiBold.woff
│
├── data/
│   └── brands/                       # One folder per brand profile
│       ├── together/
│       │   ├── brand.json            # Brand config (colors, name, tone, CTAs)
│       │   ├── docs/                 # Uploaded MD/PDF business docs
│       │   │   ├── customer-research.md
│       │   │   └── messaging.pdf
│       │   ├── fonts/                # Optional brand-specific fonts (.woff)
│       │   └── assets/               # Logo, brand images
│       │       └── logo.png
│       └── brand-two/
│           ├── brand.json
│           ├── docs/
│           ├── fonts/
│           └── assets/
│
├── uploads/                          # User-uploaded reference images (per generation job)
├── output/                           # Generated images by job ID
│   └── {jobId}/
│       ├── variation-001-300x250.png
│       └── ...
│
├── src/
│   ├── client/
│   │   ├── main.tsx
│   │   ├── App.tsx
│   │   ├── components/
│   │   │   ├── Layout.tsx
│   │   │   ├── UploadPanel.tsx        # Drag-drop image + text description
│   │   │   ├── AdSizeSelector.tsx     # Checkbox groups for ad sizes
│   │   │   ├── BrandSwitcher.tsx      # Dropdown to select active brand profile
│   │   │   ├── BrandEditor.tsx        # Edit brand config: colors, name, tone, CTAs
│   │   │   ├── DocUploader.tsx        # Upload MD/PDF files for business context
│   │   │   ├── GenerationControls.tsx # Generate button + variation count
│   │   │   ├── ProgressTracker.tsx    # SSE-driven progress bar
│   │   │   ├── PreviewGrid.tsx        # Responsive grid of rendered ads
│   │   │   ├── PreviewCard.tsx        # Single ad thumbnail + actions
│   │   │   └── VariationDetail.tsx    # Full-size modal with code view
│   │   ├── hooks/
│   │   │   ├── useGeneration.ts       # SSE connection + progress state
│   │   │   └── useBrand.ts            # Load/save/switch brand profiles
│   │   └── utils/
│   │       └── api.ts                 # Fetch helpers
│   │
│   ├── server/
│   │   ├── index.ts                   # Express app setup + Vite proxy
│   │   ├── routes/
│   │   │   ├── generation.ts          # POST /api/generate, GET /api/generate/:id/status (SSE)
│   │   │   ├── brands.ts             # CRUD for brand profiles + doc uploads
│   │   │   ├── uploads.ts             # POST /api/upload (reference images)
│   │   │   └── output.ts             # GET /api/output/:jobId/:filename, /download (ZIP)
│   │   ├── services/
│   │   │   ├── claude.ts              # Claude API calls + prompt construction
│   │   │   ├── generation-orchestrator.ts  # Two-phase pipeline coordinator
│   │   │   ├── code-validator.ts      # AST-based validation against Satori constraints
│   │   │   └── code-transformer.ts    # Transpile JSX → React elements via sandboxed eval
│   │   └── middleware/
│   │       └── upload.ts              # Multer config
│   │
│   ├── renderer/
│   │   ├── satori-renderer.ts         # Satori + resvg-js → PNG
│   │   ├── puppeteer-renderer.ts      # Headless Chrome fallback → PNG
│   │   ├── font-loader.ts            # Load .woff files as ArrayBuffers
│   │   └── render-queue.ts           # p-queue with concurrency limits
│   │
│   ├── templates/
│   │   ├── satori-constraints.ts      # Allowed CSS properties + elements whitelist
│   │   ├── ad-size-definitions.ts     # All supported dimensions + metadata
│   │   └── example-components/        # Few-shot examples for Claude prompts
│   │       ├── google-300x250.tsx
│   │       ├── google-728x90.tsx
│   │       ├── facebook-1080x1080.tsx
│   │       └── facebook-1080x1350.tsx
│   │
│   └── shared/
│       ├── types.ts                   # BrandProfile, AdSize, GenerationJob, etc.
│       └── constants.ts              # Ad size definitions (brand data lives in data/brands/)
```

---

## Core Architecture: Two-Phase Generation Pipeline

### Phase 1: Concept Generation (1 Claude API call)
- Input: business data + reference image (via vision API) + text description + selected ad sizes
- Output: JSON array of 50 concept objects, each containing: headline, subheadline, CTA text, color scheme, layout direction, visual elements description, tone
- ~10-15 seconds

### Phase 2: Component Expansion (50 parallel Claude API calls, throttled)
- For each concept, call Claude to expand it into a Satori-compatible JSX component
- Run with concurrency of 5 (respects API rate limits)
- Each response: one self-contained React component (~500-1500 tokens)
- Pipeline directly into rendering — don't wait for all 50 before starting renders

### Phase 3: Rendering (pipelined with Phase 2)
- As each component is generated + validated, it enters a render queue
- Render once per selected ad size (adapt layout via width/height props)
- Satori concurrency: 10 (fast, CPU-bound)
- Puppeteer fallback concurrency: 2 (memory-heavy)

### Multi-Size Handling
Each concept's JSX component receives `{ width, height }` as props. The same component renders at every selected size. For dramatically different aspect ratios (e.g., 728x90 vs 1080x1920), Claude generates the component with responsive flexbox logic that adapts to the dimensions.

### Estimated Time
- Phase 1: ~10-15s
- Phase 2+3 pipelined: ~60-100s
- **Total for 50 concepts: ~1.5-2 minutes**
- For 50 concepts x 3 sizes = 150 images: ~2-3 minutes

---

## Claude Prompt Strategy

### System Prompt (Phase 2 — Component Generation)
Strict constraints for Satori compatibility:
- **Flexbox only** — no CSS Grid, no `display: block`
- **Inline styles only** — no className, no CSS-in-JS
- **Element whitelist**: div, span, p, img, svg, path, circle, rect
- **CSS property whitelist**: all supported flexbox, box model, position, visual, and text properties enumerated explicitly
- **Banned features**: z-index, calc(), CSS variables, animations, pseudo-selectors, hooks, dangerouslySetInnerHTML
- **Output format**: single default-exported function accepting `{ width, height }`, returning JSX
- **Fonts**: Inter family only (or brand-specific fonts if configured)
- **Brand colors**: Dynamically injected from the active brand profile (not hardcoded)

### Code Validation Pipeline
1. **Parse** with esbuild/babel — catch syntax errors
2. **AST walk** — verify only allowed elements + CSS properties
3. **Auto-fix** common issues (e.g., `display: 'block'` → `display: 'flex'`)
4. **Sandboxed eval** via Node `vm.createContext` — extract React element tree
5. **Render attempt** with Satori, fallback to Puppeteer
6. **Retry with error feedback** (max 2 retries per variation)
7. **Graceful degradation** — failed variations show error badge, not job failure

---

## Brand Profiles (Multi-Brand System)

Each brand is a folder under `data/brands/{slug}/` containing:

### `brand.json` — Brand configuration
```typescript
interface BrandProfile {
  slug: string;              // URL-safe identifier, e.g. "together"
  name: string;              // Display name, e.g. "Together Platform"
  description: string;       // Company overview
  logoPath: string;          // Relative path to logo in assets/
  colors: {
    primary: string;         // Main brand color (hex)
    secondary: string;       // Secondary color
    accent: string;          // Accent / CTA color
    background: string;      // Default background
    text: string;            // Default text color
  };
  fonts: string[];           // Font family names available (default: ["Inter"])
  tone: string;              // e.g. "Professional, approachable, innovative"
  callsToAction: string[];   // Preferred CTAs: ["Get Started", "Learn More"]
}
```

### `docs/` — Uploaded business documents (MD and PDF)
- Users upload `.md` or `.pdf` files containing customer research, ICP definitions, messaging/positioning, competitive intel, etc.
- On generation, the server reads all docs in this folder, extracts text (pdf-parse for PDFs, raw read for MD), and concatenates them into the Claude prompt as business context
- No rigid schema — users just drop in whatever docs they have

### `fonts/` — Optional brand-specific .woff font files
- If present, these are loaded by the Satori renderer alongside the default Inter fonts
- Brand.json `fonts` array tells Claude which font families to use

### `assets/` — Logo and brand images
- Logo file referenced in brand.json for use in ad creative
- Converted to base64 and injected into Claude prompts so generated components can reference it

### How it works in the UI
1. **Brand Switcher** (top of sidebar) — dropdown showing all brand profiles. Selecting a brand loads its config and docs.
2. **Brand Editor** — edit colors (color pickers), name, tone, CTAs directly in the UI. Saves to `brand.json`.
3. **Doc Uploader** — drag-drop area for MD/PDF files. Shows list of uploaded docs with delete buttons. Files saved to `docs/`.
4. **Create New Brand** — button to create a blank brand profile with a name and slug.

### Why this approach
- File-system based = no database, easy to inspect/edit manually, works with git
- Docs are free-form (MD/PDF) rather than structured fields — accommodates whatever business intelligence the user has
- Brand switching is instant — just load a different folder's config
- Easy to add a third or fourth brand later

---

## UI Layout

```
+------------------------------------------------------------------+
|  CREATIVE MAKER                                                   |
+------------------------------------------------------------------+
|  SIDEBAR (360px)  |  MAIN AREA                                   |
|                   |                                               |
|  BRAND: [Together ▼]  [+ New Brand]                              |
|  ● #0C1B54 ● #00AEEF ● #FFA440     (color dots from profile)    |
|                   |                                               |
|  [Upload Image]   |  PROGRESS: [========>        ] 24/50         |
|  [Image Preview]  |  Generating variation 25...                   |
|                   |                                               |
|  [Description     |  +------+ +------+ +------+ +------+         |
|   textarea]       |  | Ad 1 | | Ad 2 | | Ad 3 | | Ad 4 |         |
|                   |  +------+ +------+ +------+ +------+         |
|  AD SIZES:        |  +------+ +------+ +------+ +------+         |
|  Google Display   |  | Ad 5 | | Ad 6 | | Ad 7 | | ...  |         |
|  ☑ 300x250        |  +------+ +------+ +------+ +------+         |
|  ☑ 728x90         |                                               |
|  ☐ 160x600        |  (cards appear progressively via SSE)         |
|  Facebook         |                                               |
|  ☑ 1080x1080      |  Click card → full-size modal with           |
|  ☐ 1080x1350      |  preview + generated code view                |
|                   |                                               |
|  BRAND CONFIG ▼   |                                               |
|  [Edit Colors]    |                                               |
|  [Edit Tone/CTAs] |                                               |
|                   |                                               |
|  BUSINESS DOCS ▼  |                                               |
|  📄 customer-research.md  [×]                                    |
|  📄 messaging.pdf         [×]                                    |
|  [+ Upload MD/PDF]|                                               |
|                   |                                               |
|  [GENERATE 50 ADS]|                                               |
+------------------------------------------------------------------+
```

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| **Brands** | | |
| GET | `/api/brands` | List all brand profiles |
| POST | `/api/brands` | Create new brand profile `{ name, slug }` |
| GET | `/api/brands/:slug` | Get brand config (brand.json) |
| PUT | `/api/brands/:slug` | Update brand config (colors, tone, CTAs) |
| DELETE | `/api/brands/:slug` | Delete a brand profile |
| POST | `/api/brands/:slug/docs` | Upload MD/PDF doc to brand's docs/ folder |
| GET | `/api/brands/:slug/docs` | List uploaded docs for a brand |
| DELETE | `/api/brands/:slug/docs/:filename` | Remove a doc |
| POST | `/api/brands/:slug/assets` | Upload logo/brand image |
| **Generation** | | |
| POST | `/api/upload` | Upload reference image for a generation job |
| POST | `/api/generate` | Start job `{ brandSlug, uploadId?, description, adSizes[], count }` |
| GET | `/api/generate/:jobId/status` | SSE stream of progress events |
| GET | `/api/generate/:jobId` | Final job results with all image paths |
| POST | `/api/generate/:jobId/retry/:index` | Retry a failed variation |
| **Output** | | |
| GET | `/api/output/:jobId/:filename` | Serve a generated PNG |
| GET | `/api/output/:jobId/download` | Download all as ZIP |

---

## Supported Ad Sizes

**Google Display**: 300x250, 728x90, 160x600, 320x50, 320x100, 970x250
**Facebook/Meta**: 1080x1080 (feed), 1080x1350 (feed portrait), 1080x1920 (stories)

---

## Dependencies

**Runtime**: @anthropic-ai/sdk, satori, @resvg/resvg-js, express, multer, p-queue, puppeteer, archiver, cors, dotenv, esbuild, react, react-dom, pdf-parse (for extracting text from uploaded PDFs)
**Dev**: typescript, vite, @vitejs/plugin-react, tailwindcss, postcss, autoprefixer, tsx, concurrently, @types/*

---

## Implementation Order

### Step 1: Project Scaffolding
- Initialize package.json, install all dependencies
- Configure Vite + Express + TypeScript + Tailwind
- Set up directory structure, .env, .gitignore
- Download Inter font .woff files into `/fonts/`

### Step 2: Shared Types & Constants
- `src/shared/types.ts` — BrandProfile, AdSize, GenerationJob, Variation interfaces
- `src/shared/constants.ts` — ad size definitions (no hardcoded brand colors)
- `src/templates/satori-constraints.ts` — CSS property whitelist
- `src/templates/ad-size-definitions.ts` — dimension metadata
- Seed `data/brands/together/brand.json` with Together Platform defaults as a starter profile

### Step 3: Rendering Pipeline
- `src/renderer/font-loader.ts` — load Inter fonts
- `src/renderer/satori-renderer.ts` — Satori + resvg → PNG
- Test with a hardcoded JSX component to confirm PNG output
- `src/renderer/puppeteer-renderer.ts` — fallback renderer
- `src/renderer/render-queue.ts` — p-queue orchestration

### Step 4: Code Validation & Transformation
- `src/server/services/code-validator.ts` — AST-based validation
- `src/server/services/code-transformer.ts` — transpile + sandboxed eval
- `src/templates/example-components/` — few-shot examples for prompts

### Step 5: Claude Integration
- `src/server/services/claude.ts` — prompt construction + API calls
- Phase 1 prompt (concept generation)
- Phase 2 prompt (component expansion with Satori constraints)
- Rate limit handling + retry logic

### Step 6: Generation Orchestrator
- `src/server/services/generation-orchestrator.ts` — two-phase pipeline
- SSE event streaming
- Wire together: Claude → Validate → Transform → Render → Save

### Step 7: Express API Server
- `src/server/index.ts` — Express setup with Vite dev proxy
- All route handlers (generation, business-data, uploads, output)
- Multer middleware for image uploads

### Step 8: React Frontend
- App shell with sidebar + main layout
- **BrandSwitcher** — dropdown to select/create brand profiles
- **BrandEditor** — color pickers, name, tone, CTAs editor
- **DocUploader** — drag-drop MD/PDF upload with file list
- UploadPanel — drag-drop reference image + description textarea
- AdSizeSelector — checkbox groups
- GenerationControls — generate button
- ProgressTracker — SSE-driven progress bar
- PreviewGrid + PreviewCard — progressive rendering of results
- VariationDetail — full-size modal with code tab

### Step 9: Polish & Edge Cases
- ZIP download of all images
- Retry individual failed variations
- Error states and loading states
- Auto-fix logic in code-transformer
- PDF text extraction for uploaded business docs (pdf-parse)

---

## Verification

1. **Rendering pipeline**: Create a hardcoded JSX ad component, render it with Satori at 300x250, confirm valid PNG output
2. **Code validation**: Test with known-bad JSX (CSS Grid, hooks, className) — confirm rejection
3. **Claude integration**: Generate 5 concepts + expand 1 to JSX → validate → render → confirm image
4. **Full flow**: Upload a reference image + description → generate 50 variations at 2 sizes → confirm ~100 PNGs in output folder
5. **UI**: Start dev server, walk through the full flow in the browser, verify SSE progress updates render cards progressively
