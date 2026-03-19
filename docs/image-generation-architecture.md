# Image Generation Architecture

This document describes how Creative Maker generates ad creatives from input to output.

## Overview

Creative Maker supports two distinct creative processes:

1. **React-to-Image** — Claude generates React template code that is rendered to images
2. **Nano-Banana** — Gemini generates AI backgrounds that are composited with text overlays

Both processes share common orchestration, copy generation, and output handling.

---

## High-Level Flow

```mermaid
flowchart TB
    subgraph Input
        A[User Request] --> B{Creative Process?}
        A --> C[Brand Profile]
        A --> D[Reference Image<br/>optional]
    end

    subgraph Orchestration["Generation Orchestrator"]
        B -->|react-to-image| E[React-to-Image Pipeline]
        B -->|nano-banana| F[Nano-Banana Pipeline]
    end

    subgraph Shared["Shared Services"]
        G[Creative Direction<br/>Claude] --> E
        G --> F
        H[Copy Variants<br/>Claude] --> E
        H --> F
    end

    E --> I[Output Images]
    F --> I

    style Input fill:#e1f5fe
    style Orchestration fill:#fff3e0
    style Shared fill:#f3e5f5
```

---

## React-to-Image Pipeline

This pipeline uses Claude to generate React/JSX templates that render across all ad sizes.

```mermaid
flowchart LR
    subgraph Generation["Template Generation"]
        A[Brand + Description] --> B[Claude<br/>Generate Template]
        B --> C[JSX/TSX Code]
    end

    subgraph Validation["Code Validation"]
        C --> D{Valid?}
        D -->|No| E[Auto-fix or Retry]
        E --> D
        D -->|Yes| F[Transpile to JS]
    end

    subgraph Rendering["Render Pipeline"]
        F --> G[Transform to<br/>React Element]
        G --> H{Satori<br/>Render}
        H -->|Success| I[PNG Buffer]
        H -->|Fail| J[Puppeteer<br/>Fallback]
        J --> I
    end

    I --> K[Save to Output]

    style Generation fill:#e8f5e9
    style Validation fill:#fff8e1
    style Rendering fill:#fce4ec
```

### Key Components

| Component | File | Description |
|-----------|------|-------------|
| Template Generator | `claude.ts` | Uses Claude to generate responsive React templates |
| Code Validator | `code-validator.ts` | Validates JSX syntax and auto-fixes common issues |
| Code Transformer | `code-transformer.ts` | Transpiles and instantiates React elements |
| Satori Renderer | `satori-renderer.ts` | Fast SVG-based rendering (primary) |
| Puppeteer Renderer | `puppeteer-renderer.ts` | Browser-based fallback rendering |

---

## Nano-Banana Pipeline

This pipeline uses Gemini to generate AI backgrounds, then composites text overlays.

```mermaid
flowchart LR
    subgraph Background["Background Generation"]
        A[Brand + Direction] --> B[Gemini API<br/>Image Generation]
        B --> C[AI Background<br/>per Aspect Family]
    end

    subgraph Copy["Copy Generation"]
        D[Brand + Description] --> E[Claude<br/>Copy Variants]
        E --> F[Headlines<br/>Subheadlines<br/>CTAs]
    end

    subgraph Composition["Image Composition"]
        C --> G[Puppeteer<br/>Composite Renderer]
        F --> G
        H[Brand Logo] --> G
        I[Copy Zones<br/>Layout] --> G
        G --> J[Luminance<br/>Analysis]
        J --> K[Adaptive<br/>Surfaces]
        K --> L[Final PNG]
    end

    L --> M[Save to Output]

    style Background fill:#e3f2fd
    style Copy fill:#f3e5f5
    style Composition fill:#e8f5e9
```

### Aspect-Family Strategy

Nano-Banana generates one master background per aspect-ratio family for consistency:

| Family | Aspect Ratio | Example Sizes |
|--------|--------------|---------------|
| Wide | > 1.4 | 728×90, 970×250, 320×50 |
| Square | 0.7 – 1.4 | 300×250, 336×280, 250×250 |
| Tall | < 0.7 | 160×600, 300×600, 120×600 |

---

## Shared Services

### Creative Direction Extraction

```mermaid
flowchart LR
    A[Description +<br/>Reference Image] --> B[Claude<br/>Vision API]
    B --> C[Creative Direction]

    C --> D[Copy Mode]
    C --> E[Visual Direction]
    C --> F[Copy Zones]
    C --> G[Surface Treatment]
    C --> H[Brand/CTA Placement]

    style C fill:#fff3e0
```

The creative direction guides both pipelines:
- **Copy zones**: Where text should be placed (anchor positions, width ratios)
- **Surface treatment**: gradient, glass, solid, or none
- **Density**: tight, balanced, or open spacing

### Copy Variant Generation

Claude generates multiple copy variants for A/B testing:

```mermaid
flowchart LR
    A[Brand Voice] --> D[Claude]
    B[Creative Direction] --> D
    C[Variation Count] --> D

    D --> E[Variant 1<br/>Headline + Sub + CTA]
    D --> F[Variant 2<br/>Headline + Sub + CTA]
    D --> G[Variant N<br/>...]

    E --> H[Fit Copy<br/>to Ad Size]
    F --> H
    G --> H

    style D fill:#e8eaf6
```

Copy is automatically trimmed to fit each ad size:
- Ultra-wide banners: 34 char headlines, no subheadline
- Wide formats: 42 char headlines, 52 char subheadlines
- Tall formats: 44 char headlines, 72 char subheadlines

---

## Render Queue Architecture

The render system uses bounded queues to prevent resource exhaustion:

```mermaid
flowchart TB
    subgraph Queues["Bounded Queues"]
        A[Satori Queue<br/>concurrency: 10]
        B[Puppeteer Queue<br/>concurrency: 2]
        C[Composition Queue<br/>concurrency: 3]
    end

    D[React-to-Image Jobs] --> A
    A -->|fallback| B

    E[Nano-Banana Jobs] --> C
    C --> F[Puppeteer Page Pool]

    style Queues fill:#fff8e1
```

---

## Output Structure

```
output/
└── {jobId}/
    ├── variation-001-300x250.png
    ├── variation-001-728x90.png
    ├── variation-002-300x250.png
    ├── variation-002-728x90.png
    └── ...
```

Each variation is named: `variation-{index}-{width}x{height}.png`

---

## Timing & Stats

The orchestrator tracks detailed timing for each phase:

| Metric | Description |
|--------|-------------|
| `creativeDirectionMs` | Time to extract creative direction |
| `templateValidationMs` | Time to generate and validate template (React-to-Image) |
| `backgroundGenerationMs` | Time to generate Gemini backgrounds (Nano-Banana) |
| `copyGenerationMs` | Time to generate copy variants |
| `renderingMs` | Total time for all renders |
| `totalMs` | End-to-end job time |

Renderer stats track which renderer was used:
- `satoriCount`: Successful Satori renders
- `puppeteerCount`: Puppeteer renders (fallback or composition)
- `failedCount`: Failed renders

---

## Technology Stack

| Layer | Technology |
|-------|------------|
| AI (Templates) | Claude claude-sonnet-4-6 via Anthropic API |
| AI (Backgrounds) | Gemini 3.1 Flash Image Preview |
| Template Rendering | Satori (SVG) → Resvg (PNG) |
| Browser Rendering | Puppeteer (Chromium headless) |
| Queue Management | p-queue |
| Event Streaming | Server-Sent Events (SSE) |
