# Ad Generation Architecture Refactor Plan

## Objective

Refactor the creative generation system so that it produces high-quality ad creatives reliably across changing inputs.

Primary priority:
- **Quality**: layouts must be readable, on-brand, and structurally correct

Secondary priority:
- **Speed**: reduce retries, renderer fallbacks, and unnecessary model work once quality is stable

This plan assumes the generator must handle **variable user inputs** such as:
- different prompts / briefs
- different reference creatives
- different brand presets
- different logo assets
- different target products / offers
- different copy density
- different aspect ratios
- different levels of novelty desired

---

## Core Principle

The system should be:

**variable in selection, rigid in execution**

That means:
- the system should vary **which layout family, motif, copy mode, and asset treatment** it chooses based on the input
- once a layout is chosen, the system should execute it **deterministically**

The generator model should help interpret intent and propose structure.
It should not be the final authority on geometry, typography, or exact placement.

---

## Problem Statement

The current system has two generation modes:
1. React-to-image via model-generated React templates
2. AI image generation plus composited overlays

This creates two recurring failure modes:

### Failure mode A: low control
The image model produces assets that are visually plausible but structurally inconsistent.
Typical issues:
- text clipping
- mismatched headline sizing
- incorrect hierarchy
- UI drift
- poor alignment
- off-brand composition

### Failure mode B: low variety
The system overuses one safe layout or copy rhythm.
Typical issues:
- repeated compositions
- repeated headline structure
- rigid slot hierarchy across different briefs
- outputs feel samey even when input changes

### Root cause
The current architecture mixes these responsibilities:
- message interpretation
- layout invention
- layout execution
- rendering
- quality control

These need to be separated.

---

## Target Architecture

```text
Variable Input
(prompt / brief / reference / brand presets / assets)
    ->
Creative Interpreter
    ->
Constraint & Intent Model
    ->
Layout Family Selection
    ->
Scene Spec Generation
    ->
Optional Generative Asset Production
    ->
Deterministic Layout + Composition
    ->
Post-Render QA
    ->
Repair Loop (if needed)
    ->
Export
```

---

## Design Goals

### 1. Quality-first execution
- No clipped text
- No missing required elements
- No inconsistent linked typography
- No layout drift within a chosen template
- No free-form product UI hallucination for structured ads

### 2. Controlled variation
- Different inputs should be able to select different layout families
- The same layout family should support multiple variations
- Surface styling should vary without breaking structure

### 3. Clear division of labor
- LLM: interprets inputs, classifies creative intent, fills typed specs
- Image model: generates bounded visual ingredients only
- Layout engine: owns placement, sizing, and spacing
- Renderer: converts scene spec into pixels
- QA: verifies conformance

### 4. Speed after correctness
- Cache reused assets and presets
- Reduce retries via schema validation and deterministic render rules
- Use browser pools / page pools
- Use image generation only when it creates value

---

## Generator Model: Functional Role

The generator model must be reframed.

### The generator model should do
- interpret the variable input
- identify message structure
- classify creative type
- infer structure strictness
- choose among eligible layout families
- fill a typed scene spec
- propose optional decorative asset prompts
- generate constrained copy variants
- help score visual conformance in QA

### The generator model should not do
- write final JSX / TSX for layouts as the primary mechanism
- determine exact text box geometry
- perform final text fitting
- determine exact line breaks
- place critical UI elements freely
- invent product UI for structured ads without a component system
- directly render final marketing layouts without deterministic constraints

### Guiding rule
**The model decides intent and options. The system decides execution.**

---

## Inputs the System Must Handle

The architecture should be designed around variable inputs, not one fixed brief.

### Input categories

#### A. Strategic input
- campaign goal
- funnel stage
- audience
- product / offer
- desired action
- proof points

#### B. Creative input
- user prompt / brief
- reference creative(s)
- style cues
- desired novelty
- visual metaphor
- desired mood

#### C. Brand input
- colors
- typography
- logo rules
- voice / tone
- imagery rules
- forbidden treatments

#### D. Content input
- required copy
- optional copy
- product stats
- CTA text
- social proof
- legal text

#### E. Output constraints
- target dimensions
- aspect families
- platform constraints
- density constraints
- export formats

---

## New Concept: Structured Decision Pipeline

## Step 1: Interpret the input
Create a normalized representation of the incoming request.

### Output: `CreativeIntent`

```ts
interface CreativeIntent {
  campaignGoal: string;
  audience?: string;
  offer?: string;
  messageGrammar: 'problem-solution' | 'before-after' | 'proof-led' | 'product-led' | 'social-proof' | 'comparison' | 'other';
  tone: string[];
  visualMetaphor?: string;
  productUiRequired: boolean;
  textDensity: 'low' | 'medium' | 'high';
  structureStrictness: 'low' | 'medium' | 'high';
  noveltyTarget: 'low' | 'medium' | 'high';
  lockedContent: string[];
  optionalContent: string[];
  referenceSignals: string[];
}
```

### Notes
- `messageGrammar` is not layout
- `structureStrictness` determines how much the system is allowed to improvise
- `noveltyTarget` helps prevent repetitive outputs

---

## Step 2: Retrieve eligible layout families
Do not route directly from input to a single template.

Instead:
- classify the creative
- retrieve multiple eligible layout families
- rank them based on fit

### Example layout families
- split-screen comparison
- stacked transition
- proof-first hero
- product-card focus
- centered bridge / transformation
- testimonial + product
- stat-led with supporting UI
- minimal concept-led

### Output: `CandidateLayoutFamily[]`

```ts
interface CandidateLayoutFamily {
  familyId: string;
  name: string;
  supportedMessageGrammars: string[];
  supportsProductUi: boolean;
  supportedTextDensity: ('low' | 'medium' | 'high')[];
  aspectSupport: ('wide' | 'square' | 'tall')[];
  strictness: 'low' | 'medium' | 'high';
  noveltyProfile: 'safe' | 'balanced' | 'bold';
}
```

### Selection scoring
Rank families using:
- prompt / brief fit
- readability likelihood
- brand fit
- aspect compatibility
- product UI support
- novelty relative to recent outputs

---

## Step 3: Add diversity policy
Variation should not come from randomness alone.

Track recent outputs and penalize overuse of:
- same layout family
- same headline mode
- same card placement
- same CTA placement
- same motif type
- same density pattern

### Output: `VariationBudget`

```ts
interface VariationBudget {
  structureVariance: 'low' | 'medium' | 'high';
  skinVariance: 'low' | 'medium' | 'high';
  copyVariance: 'low' | 'medium' | 'high';
  decorativeVariance: 'low' | 'medium' | 'high';
}
```

### Rule
- high strictness ads should still vary in family and skin
- they should not vary in final placement once the family is chosen

---

## Step 4: Generate a typed scene spec
Replace free-form code generation with typed scene spec generation.

The model fills a schema. It does not author the final layout engine output.

### Output: `SceneSpec`

```ts
interface SceneSpec {
  version: '1.0';
  familyId: string;
  variantId: string;
  aspectFamily: 'wide' | 'square' | 'tall';
  content: {
    headline?: string;
    subheadline?: string;
    body?: string;
    cta?: string;
    statBlocks?: Array<{ label: string; value: string }>;
    badges?: string[];
    legal?: string;
  };
  locks: {
    literalCopy: boolean;
    linkedTypographyGroups: string[];
    protectedComponents: string[];
  };
  motifs: {
    primary?: string;
    secondary?: string;
    density?: 'sparse' | 'balanced' | 'dense';
  };
  styleTokens: {
    paletteId: string;
    typeScaleId: string;
    spacingScaleId: string;
    surfaceStyle?: string;
    iconStyle?: string;
  };
  components: Array<{
    id: string;
    type: string;
    slot: string;
    priority: 'primary' | 'secondary' | 'supporting';
    locked: boolean;
  }>;
  generativeZones: Array<{
    id: string;
    boundsRef: string;
    purpose: 'background' | 'texture' | 'illustration' | 'ornament';
    freedom: 'low' | 'medium' | 'high';
    promptSeed: string;
    allowText: false;
    allowUi: false;
  }>;
}
```

### Important rule
Each template family owns:
- slot definitions
- safe zones
- typography groups
- alignment logic
- responsive rules

The model can fill the slots.
It cannot redefine the layout system.

---

## Step 5: Restrict image generation to bounded zones
Use image generation as a subordinate tool.

### Good uses for the image model
- background textures
- abstract surfaces
- illustrations
- ambient visual motifs
- masked decorative layers
- supporting shapes

### Bad uses for the image model
- rendering final ad canvases for structured layouts
- generating text-heavy compositions directly
- generating product cards / UI for strict layouts
- deciding exact spacing or text balance

### Rule
**Generate ingredients, not the full ad.**

Each generative zone should include:
- bounds
- palette constraints
- prohibited content
- density limits
- no-text / no-UI requirement
- fallback if generation fails

---

## Step 6: Deterministic layout engine
This is the core change.

Build a proper layout engine around template families.

### The layout engine owns
- grid system
- region sizing
- responsive adaptation
- text box widths and heights
- line-breaking
- linked typography groups
- component anchoring
- overflow policy
- z-index / layering
- safe margins

### Requirements
- measure actual rendered text
- fit text using width / height constraints
- allow binary search font fitting where needed
- reject illegal overflow before export
- keep grouped text styles synchronized where required

### Engine rule
**If the content does not fit the selected template, fail deterministically and repair. Do not silently degrade.**

---

## Step 7: Single high-fidelity final renderer
Use one renderer as the final source of truth for quality mode.

### Recommendation
- browser rendering for final quality output
- optional fast preview renderer for drafts / development

### Why
Mixed rendering semantics increase layout variance.
Text-heavy structured ads need predictable typography behavior.

### Proposed rendering modes
- `preview`: fast renderer, lower confidence
- `quality`: browser-only final export

---

## Step 8: Post-render QA
QA should evaluate spec conformance, not just whether an image exists.

### Deterministic QA checks
- text clipping
- overlap detection
- off-canvas detection
- missing required components
- invalid color token usage
- invalid asset placement
- contrast floor
- lock violations
- dimension correctness

### Model-assisted QA checks
- visual hierarchy correctness
- message readability
- structure conformance to intended family
- whether generated zones overwhelm primary content
- whether design looks broken or incoherent

### Output: `QaReport`

```ts
interface QaReport {
  passed: boolean;
  errors: string[];
  warnings: string[];
  metrics: {
    overflowCount: number;
    overlapCount: number;
    contrastFailures: number;
    missingComponentCount: number;
    literalCopyFidelity: number;
  };
}
```

---

## Step 9: Repair loop
Repair should be limited and deterministic.

### Allowed repairs
- reduce font size within bounds
- rebalance spacing
- swap to alternate variant in same family
- choose fallback family
- regenerate bounded decorative zone
- swap copy variant if allowed

### Not allowed
- unconstrained full-regeneration loops
- silent copy removal
- untracked layout mutation

### Max repair strategy
- attempt repair within family
- fallback to a compatible alternate family
- fail explicitly if constraints cannot be satisfied

---

## Implementation Phases

## Phase 1: Stop the biggest quality failures

### Goals
- eliminate layout drift
- eliminate text clipping
- reduce renderer inconsistency

### Tasks
1. Replace model-authored final layout code with typed scene specs
2. Build 3-5 production template families
3. Implement deterministic text measurement and fitting
4. Standardize final render path on browser renderer
5. Add deterministic QA gates

### Deliverables
- `CreativeIntent` schema
- `SceneSpec` schema
- template family registry
- deterministic fit engine
- QA validator

---

## Phase 2: Add controlled variety

### Goals
- avoid single-layout collapse
- improve adaptation across variable prompts

### Tasks
1. Add layout-family retrieval and ranking
2. Add diversity penalty using recent-output history
3. Add copy layout modes
4. Add surface / motif variation controls
5. Add family-specific variant selection

### Deliverables
- family selector service
- variation budget calculator
- recent-output memory / scoring
- scene-spec generator updated for variant selection

---

## Phase 3: Add bounded generative assets

### Goals
- preserve dynamism without giving up structure

### Tasks
1. Add generative zone definitions to templates
2. Write bounded prompts for decorative asset generation
3. Add safety constraints: no text, no UI, no logos in generated zones
4. Add layer composition into deterministic renderer
5. Add fallback assets for generation failures

### Deliverables
- generative asset service
- compositing contract
- zone-level cache

---

## Phase 4: Optimize speed

### Goals
- reduce end-to-end latency once correctness is stable

### Tasks
1. Cache compiled brand tokens
2. Cache template family lookups
3. Keep browser pool warm
4. Parallelize copy generation, asset prep, and logo prep
5. Reduce retries by validating scene spec before render
6. Skip image generation for designs that do not need it

### Deliverables
- cache layer
- browser pool manager
- metrics dashboard

---

## What to Build First

### Priority order
1. Typed scene spec system
2. Template family registry
3. Deterministic layout + fit engine
4. Browser-only final quality renderer
5. QA validator
6. Layout family selector
7. Diversity policy
8. Generative zone asset pipeline
9. Speed optimizations

---

## Proposed Repository Structure

```text
src/
  core/
    intent/
      interpret-input.ts
      schemas.ts
    layout/
      template-registry.ts
      family-selector.ts
      fit-engine.ts
      scene-compiler.ts
      responsive-rules.ts
    render/
      browser-renderer.ts
      preview-renderer.ts
      compose-layers.ts
    qa/
      deterministic-checks.ts
      visual-review.ts
      repair-loop.ts
    variation/
      history-store.ts
      novelty-scorer.ts
      variation-budget.ts
    assets/
      generative-zones.ts
      generated-asset-service.ts
      asset-cache.ts
    orchestration/
      generate-creative.ts
      metrics.ts
      job-types.ts
```

---

## Template Family Design Contract

Each template family should define:

```ts
interface TemplateFamilyDefinition {
  familyId: string;
  supportedMessageGrammars: string[];
  supportedAspectFamilies: ('wide' | 'square' | 'tall')[];
  supportsProductUi: boolean;
  defaultStrictness: 'low' | 'medium' | 'high';
  slots: Array<{
    id: string;
    type: 'text' | 'stat' | 'cta' | 'logo' | 'image' | 'ui' | 'ornament';
    required: boolean;
    constraints: Record<string, unknown>;
  }>;
  typographyGroups: Array<{
    id: string;
    slotIds: string[];
    lockStyle: boolean;
    lockSize: boolean;
  }>;
  generativeZones: Array<{
    id: string;
    purpose: string;
    freedom: 'low' | 'medium' | 'high';
  }>;
  repairPolicy: {
    allowScaleDown: boolean;
    allowCopySwap: boolean;
    fallbackFamilyIds: string[];
  };
}
```

### Important
Template families should not be hand-written one-off ads.
They should be reusable structural systems.

---

## Copy Strategy Refactor

Current copy fitting based on character limits should be replaced.

### New copy pipeline
1. Generate multiple constrained copy candidates
2. Score them against slot limits and message clarity
3. Fit against actual measured bounds
4. If a candidate fails, choose another candidate or repair layout within policy

### Copy classes
- `locked`: must render exactly
- `constrained`: may be lightly shortened / swapped from approved variants
- `generative`: optional and freely varied within limits

---

## Quality Rules

The system should enforce these rules globally.

### Rule 1
Any element whose misplacement would be user-visible must be deterministic.

### Rule 2
Image generation may decorate, but it may not own layout for structured ads.

### Rule 3
Layout variation must come from family selection and controlled variants, not random drift.

### Rule 4
Final export is blocked if QA fails.

### Rule 5
Fallbacks must be explicit and observable in logs.

---

## Metrics to Track

### Quality metrics
- first-pass pass rate
- overflow failure rate
- overlap failure rate
- literal copy fidelity
- QA fail rate by family
- human approval rate

### Variety metrics
- family distribution across last N generations
- copy layout mode distribution
- average novelty score
- repetition rate by campaign / brand

### Speed metrics
- intent extraction time
- scene spec generation time
- generative asset time
- render time
- QA time
- total time
- retries per job
- fallback rate

---

## Minimal MVP Refactor

If implementation capacity is limited, start here:

### MVP scope
- build 3 template families
- introduce `CreativeIntent`
- introduce `SceneSpec`
- switch to deterministic browser final render
- add text measurement + fitting
- add deterministic QA
- restrict image model usage to background / texture zones only

This is enough to materially improve quality without fully rebuilding the system.

---

## Cursor Implementation Checklist

### Phase 1
- [ ] Add `CreativeIntent` schema
- [ ] Add `SceneSpec` schema
- [ ] Add `TemplateFamilyDefinition` schema
- [ ] Replace free-form template generation with spec generation
- [ ] Implement family registry
- [ ] Implement family selector
- [ ] Implement deterministic text measurement
- [ ] Implement linked typography groups
- [ ] Standardize browser final render
- [ ] Implement deterministic QA

### Phase 2
- [ ] Add variation budget logic
- [ ] Add recent-output history store
- [ ] Penalize repeated family usage
- [ ] Add copy layout modes
- [ ] Add family variants

### Phase 3
- [ ] Add generative zones to templates
- [ ] Implement bounded decorative asset generation
- [ ] Add asset caching
- [ ] Add layered composition
- [ ] Add regeneration fallback for failed zones

### Phase 4
- [ ] Add browser pool
- [ ] Cache brand token compilation
- [ ] Cache family rankings
- [ ] Parallelize pre-render steps
- [ ] Add metrics dashboard

---

## Final Decision Framework

When handling any incoming creative request:

1. Interpret intent
2. Infer strictness, text density, novelty target, and product UI requirement
3. Retrieve multiple eligible layout families
4. Score them for fit and diversity
5. Choose one family and one variant
6. Generate a typed scene spec
7. Generate only bounded visual ingredients where useful
8. Compose deterministically
9. Run QA
10. Repair or fallback if needed
11. Export

---

## Summary

The refactor should move the system from:

**model-led layout generation**

to:

**spec-led, model-assisted creative compilation**

This preserves responsiveness to changing inputs while eliminating the biggest causes of bad output:
- uncontrolled layout drift
- clipped text
- inconsistent hierarchy
- repeated safe layouts
- overuse of image generation where deterministic composition should win

The generator model remains important.
Its role simply becomes narrower and more useful:
- interpret
- choose
- fill
- decorate
- evaluate

Not:
- improvise the final layout.
