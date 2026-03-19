# Creative Maker

Creative Maker is a full-stack ad generation app for producing branded image creatives across common ad sizes. The current pipeline uses a structured spec-led system: it interprets a brief, selects a reusable template family, compiles a typed scene spec, renders in the browser with Puppeteer, and runs deterministic QA before export.

## What It Does

- Generates multi-size ad creatives from a brand profile and brief
- Uses a spec-led template system instead of model-authored JSX on the active path
- Supports four initial template families:
  - `proof-hero`
  - `split-panel`
  - `testimonial-stack`
  - `product-card`
- Adds bounded decorative asset generation with cache and fallback behavior
- Streams generation progress over SSE

## Tech Stack

- React + Vite client
- Express + TypeScript server
- Puppeteer for final rendering
- Anthropic for brief interpretation and copy generation
- Gemini image generation for bounded decorative assets when configured

## Project Structure

```text
src/
  client/        React UI
  core/          Spec-led intent, layout, assets, QA, orchestration
  server/        API routes and job orchestration
  renderer/      Browser rendering helpers
  shared/        Shared types and constants
data/
  brands/        Brand profiles and assets
```

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in the keys you want to use:

```bash
cp .env.example .env
```

Required for model-backed generation:

- `ANTHROPIC_API_KEY`
- `GEMINI_API_KEY`

Optional:

- `CREATIVE_MAKER_PORT`
- `ANTHROPIC_MODEL`
- `GEMINI_IMAGE_MODEL`
- `GEMINI_IMAGE_TIMEOUT_MS`
- `GEMINI_DECORATIVE_TIMEOUT_MS`

If API keys are omitted, parts of the pipeline fall back to heuristics and local decorative assets where possible.

### 3. Run the app

```bash
npm run dev
```

Client:

- [http://localhost:5173](http://localhost:5173)

Server:

- [http://localhost:3101](http://localhost:3101)

## Available Scripts

```bash
npm run dev
npm run dev:server
npm run build
npm test
```

## GitHub Safety Notes

This repo is configured to avoid committing common local and sensitive artifacts:

- `.env` and other local env files
- `node_modules/`
- build output in `dist/`
- generated output in `output/`
- uploaded files in `uploads/`
- local runtime caches in `data/history/` and `data/generated-assets/`
- local Codex state in `.claude/`
- `.DS_Store`

## Before You Push

Run these checks locally:

```bash
npm test
npm run build
git status --short
```

Then confirm that no real secrets are present in tracked files and that `.env` is not staged.
