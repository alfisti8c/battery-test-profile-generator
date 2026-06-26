# Battery Test Profile Generator — Project Guide

This document describes the **current behaviour and features** of the application as implemented in this repository. It is separate from the root `README.md` (which remains the generic Vite/React template notes).

---

## Purpose

A web tool to **define**, **visualise**, and **export** EV battery pack test profiles: electrical load shapes, environment setpoints, timing, and generated **Markdown** test procedures. All core logic runs in the browser (React + Vite).

---

## Tech Stack

| Area | Technology |
|------|------------|
| UI | React 19, TypeScript, Tailwind CSS v4 |
| Build | Vite 8 |
| Charts | Plotly.js (`react-plotly.js`) |
| Markdown | `marked` (HTML export, Word pipeline) |
| Word export | `docx` (`.docx` generation) |
| Other | `uuid`, `papaparse` (CSV), local version history |

---

## Application Layout

1. **Header** — Profile name, version, last-updated timestamp; content width aligned with main column (~1280px max).
2. **Global Settings** — Electrical mode, repeat cycles, test description.
3. **Main row** — **Left:** ordered list of test sub-categories (accordion). **Right:** interactive time-series visualiser.
4. **Procedure section** — Generate button, export controls, Markdown preview/editor.
5. **Version History** — Save/load snapshots of profile + procedure text.

---

## Global Settings

| Control | Behaviour |
|---------|-----------|
| **Electrical Mode** | **Power (kW)** or **Current (A)**. Default for new profiles: **Current (A)**. |
| **Repeat Cycles** | Integer ≥ 1; full sequence repeats this many times in the generated procedure. |
| **Test Description** | Free text; included in context for the profile. |

**Removed from UI:** global **SOC Mode** dropdown. The profile model still stores `socMode` (default `'soc'`) for procedure text and internal consistency; it is not editable in Global Settings.

---

## Default Test Sequence (New Profiles)

Six sub-categories, in order:

| # | Internal name | Default display name |
|---|----------------|----------------------|
| 1 | `pre_test_conditioning` | Pre-Test Conditioning |
| 2 | `pre_test_thermal_stabilisation` | Pre-Test Thermal Stabilisation |
| 3 | `charge_profile` | Charge Profile |
| 4 | `thermal_stabilisation` | Thermal Stabilisation |
| 5 | `discharge_profile` | Discharge Profile |
| 6 | `post_test_thermal_stabilisation` | Post-Test Thermal Stabilisation |

Legacy category names (`charging_profile`, `discharging_profile`, `post_test_conditioning`, etc.) remain in the type system for older saved data.

---

## Sub-Category Panel (Left)

Each step shows: drag handle, step number, **display name**, duration (min), enable checkbox, **Rename** (pencil), **Duplicate**, **Delete**, expand chevron.

### Tabs per sub-category

- **Electrical** — Load profile configuration (see below).
- **Environment** — Ambient temp, fluid temp, fluid flowrate (each: enable, start/end, tolerance, profile type, CSV where applicable).
- **Timing** — Duration (min), timing-critical flag, **End Condition** (free text) with helper examples.

**Removed from UI:** **SOC / Voltage** tab. SOC data still exists on the model for procedure generation defaults; there is no separate SOC configuration UI per step.

### Category actions

| Action | Behaviour |
|--------|-----------|
| **Drag handle** | Reorder steps; order is persisted. |
| **Rename** | Edits `displayName` (used in UI, plot labels, procedure). |
| **Duplicate** | Inserts a deep copy with a new `id` immediately after the source. |
| **Delete** | Removes step; **blocked** if only one step remains. |
| **Enable checkbox** | Disabled steps are greyed on the plot and skipped in enabled-only procedure logic where applicable. |

---

## Electrical Load — Profile Types

Available in the **Profile Type** dropdown:

| Type | Summary |
|------|---------|
| **Constant** | Flat start → end value over the phase (typically same value for a true hold). |
| **CC-Dch** | “Box” shape: start value → constant discharge current → return to **0** at phase end; **end condition** (Min-cell V, Min-pack V, SOC threshold) + threshold value for documentation/plot context. |
| **Linear Ramp** | Start/end with optional ramp rate. |
| **CSV Import** | Time/value points within the phase. |
| **CC-CV Charge** | CC segment, CC→CV transition, CV taper; draggable handles when the step is selected. |
| **WLTP Template** | Electrical points from built-in WLTP template scaled to phase duration. |

**Removed from dropdown:** **Piecewise** (piecewise point lists are not offered as a profile type in the electrical UI).

### Current sign convention (defaults & intent)

- **CC-CV Charge:** charging current defaults **positive** (> 0); UI copy reflects “positive = charging into pack”.
- **CC-Dch:** discharge current defaults **negative** (< 0); summaries often show magnitude (e.g. “150 A”).

### Thermal stabilisation — electrical defaults

For **Pre-Test Thermal Stabilisation**, **Thermal Stabilisation**, and **Post-Test Thermal Stabilisation**:

- **Profile type:** **Constant**
- **Electrical values:** **0** (start/end); no CC-Dch block by default.

Charge step defaults to **CC-CV**; discharge-related steps default to **CC-Dch** (non-thermal).

---

## Environment

- **Ambient** and **fluid** temperature: °C, constant/linear/piecewise/CSV as configured.
- **Fluid flowrate:** stays under **Environment**; **Unit** selector **kg/h** or **l/min** (stored on `fluidFlowrate.units`).

---

## Visualiser Plot (Right)

### Axes

- **Electrical** — Bottom band; unit from global mode (kW or A).
- **Fluid Flow Rate** — Middle band; title includes unit from first category’s flowrate setting (default kg/h).
- **Env** — Top band; ambient + fluid temperature traces (no separate SOC trace).

**Removed:** dedicated **SOC / voltage** Y-axis and SOC line on the plot.

### X-axis

- Title: **Time (s)**.
- **Tick labels hidden** (no 0, 2k, 4k, …); grid may still show.

### Phase boundaries

- **Vertical dashed lines** between sub-categories at fixed time boundaries; **not draggable** (`editable: false` on line shapes).
- **No coloured background “windows”** per phase (rectangular fills removed).

### Annotations

- **CC-CV:** CC, CC→CV, CV End callouts (styled boxes + arrows to curve).
- **Timing End Condition** (free text): rendered **above** the plot with **top margin** when present; **green-bordered** bubble, **arrow** toward the phase; annotations are **editable** in Plotly when config allows; when timing annotations exist, default **drag mode is off** so dragging does not pan the plot (use mode bar for pan/zoom).

**Not present:** separate **CC-Dch end-condition** bubble on the plot (that feature was reverted per product request).

### Interaction

- **Shapes:** draggable electrical/CC-CV handles when category selected (`shapePosition` + related edits).
- **Plot config:** `editable: true`, `annotationPosition: true` for repositioning timing annotations where supported.

---

## Timing — End Condition Text

- Replaces former **Min / Max duration** inputs in the UI.
- Free text (e.g. fluid temperature, cell balance conditions).
- Shown on the **visualiser** as described above and woven into **generated procedure** text when present.

---

## Generate Test Procedure & Exports

- **Generate Test Procedure** builds Markdown from the current profile (simulated / template-based content today; structured for future LLM hook-up).
- **Export** (when procedure text exists):

| Format | Notes |
|--------|--------|
| **Markdown** | `.md` download. |
| **HTML** | Styled single-page HTML via `marked`. |
| **Plain Text** | Stripped Markdown. |
| **Word (.docx)** | Markdown → structured Word (headings, paragraphs, **bold**/*italic*, tables, lists, code, blockquotes) via `docx` + `wordExport.ts`. |

---

## Data Model (High Level)

- **`TestProfile`:** id, name, description, `categories[]`, `electricalMode`, `socMode`, `repeatCycleCount`, timestamps, `version`.
- **`TestCategoryConfig`:** id, `name` (enum), `displayName`, order, `electrical`, `soc`, `environment`, `timing`, `enabled`.
- **`CategoryTiming`:** `estimatedDurationMinutes`, `isTimingCritical`, optional legacy `minDurationMinutes` / `maxDurationMinutes`, **`endConditionText`**.
- Electrical **`InputWindowConfig`** may carry **`ccCvConfig`** and/or **`ccDchConfig`** depending on profile source.

---

## Key Source Files (Orientation)

| Path | Role |
|------|------|
| `src/App.tsx` | Page composition (layout, plot + accordion row). |
| `src/context/TestProfileContext.tsx` | Reducer: profile updates, duplicate/delete/reorder/rename. |
| `src/types/testProfile.ts` | Types, `CATEGORY_ORDER`, display names. |
| `src/data/defaults.ts` | `createDefaultProfile`, per-category electrical/SOC/timing defaults. |
| `src/data/domainConstants.ts` | Domains, colours, default timing map. |
| `src/components/plot/plotUtils.ts` | Traces, layout, shapes, annotations. |
| `src/components/plot/TestProfilePlot.tsx` | Plotly wrapper, relayout handlers. |
| `src/components/config/*` | Global settings, accordion, electrical/env/timing editors. |
| `src/services/procedureGenerator.ts` | Markdown procedure text. |
| `src/services/exportService.ts` | MD/HTML/txt/Word download helpers. |
| `src/services/wordExport.ts` | Markdown → `docx` conversion. |

---

## Development Commands

```bash
npm install          # use npm install --legacy-peer-deps if peer conflicts appear
npm run dev          # http://localhost:5173
npm run build        # Typecheck + Vite production build → dist/
npm run preview      # Serve dist locally
npm run lint         # ESLint
```

---

## Deployment Note

Production artifact is the **`dist/`** folder after **`npm run build`**. Host it as a **static site** over **HTTPS**. If the app is served from a **subpath**, set Vite `base` in `vite.config.ts` accordingly and rebuild.

---

*Last aligned with repository features as of this guide’s addition. For generic Vite/React template documentation, see `README.md`.*
