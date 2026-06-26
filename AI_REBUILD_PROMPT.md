# Master Prompt: Rebuild “Battery Test Profile Generator” (Feature-Equivalent)

**Instructions for the AI receiving this prompt:**  
Implement a **single-page web application** that matches the functional and UX specification below. You may choose any modern stack (e.g. React, Vue, Svelte, Angular, Blazor, Flutter Web, etc.) and any charting library (Plotly, ECharts, uPlot, etc.) as long as the **behaviour and data model** are equivalent. Deliver runnable code, clear file structure, and brief setup instructions.

---

## 1. Product summary

Build **Battery Test Profile Generator**: a tool for **battery pack test engineers** to:

1. Configure a **multi-phase test profile** (electrical load, environment, timing per phase).
2. **Visualise** all phases on a shared **time axis** (seconds) with multiple stacked Y-axes.
3. **Generate** a **Markdown** test procedure document from the profile (template-based interpolation today; structure should allow plugging in an LLM later).
4. **Export** the procedure as **Markdown, HTML, plain text, and Word (.docx)**.
5. **Save/load version snapshots** of profile + procedure text in **browser local storage** (or equivalent).

All heavy logic should run **client-side** unless the chosen platform makes a minimal backend unavoidable (prefer pure SPA).

---

## 2. Global application layout

- **Header (full width background, content max ~1280px centred):**
  - App title: “Battery Test Profile Generator”.
  - **Editable profile name** (text field).
  - Display **profile version** and **last updated** datetime (ISO or locale string).

- **Main content column (max width ~1280px, centred, comfortable padding):**
  1. **Global Settings** card.
  2. **Two-column row (responsive: stack on small screens):**
     - **Left column (~320–384px fixed on large screens):** vertical list of test **sub-categories** (accordion).
     - **Right column (flexible):** **time-series visualiser** (full width of column).
  3. **Procedure** card: generate button, export buttons, large text area or split view for Markdown (editable).
  4. **Version history** panel: list saved versions, load selected version into app state.

---

## 3. Global settings (profile-level)

| Field | Type | Default | Notes |
|-------|------|---------|--------|
| `electricalMode` | enum `power` \| `current` | `current` | Controls electrical axis label and procedure wording (kW vs A). |
| `repeatCycleCount` | int ≥ 1 | `1` | Entire enabled sequence repeats this many times in procedure narrative. |
| `description` | string | `""` | Optional test description. |
| **Do NOT expose in UI:** global SOC/voltage mode selector. | | | Keep `socMode` in data model default `'soc'` for procedure text only. |

When switching `electricalMode`, update per-category electrical **units** and sensible min/max/tolerance domains for power vs current.

---

## 4. Test profile data model

### 4.1 `TestProfile`

- `id`: UUID string  
- `name`: string (display in header)  
- `description`: string  
- `categories`: ordered array of `TestCategoryConfig`  
- `electricalMode`: `power` | `current`  
- `socMode`: `soc` | `voltage` (default `soc`, not in Global Settings UI)  
- `repeatCycleCount`: number  
- `createdAt`, `updatedAt`: ISO strings  
- `version`: incrementing or monotonic number on meaningful saves (as implemented in reference)

### 4.2 `TestCategoryConfig`

- `id`: UUID  
- `name`: enum (see default sequence + legacy aliases below)  
- `displayName`: string (user-visible; **renamable**)  
- `orderIndex`: number (keep in sync with array order)  
- `enabled`: boolean  
- `electrical`: `InputWindowConfig` (see §5)  
- `soc`: `InputWindowConfig` (defaults per phase type; **no dedicated SOC tab in UI**—still used for procedure generation)  
- `environment`: object with three `InputWindowConfig`: `ambientTemperature`, `fluidTemperature`, `fluidFlowrate`  
- `timing`: `CategoryTiming`

**Legacy `name` values** (for importing old data): `charging_profile`, `discharging_profile`, `post_test_conditioning`—map display names accordingly.

### 4.3 `CategoryTiming`

- `estimatedDurationMinutes`: number ≥ 1  
- `isTimingCritical`: boolean  
- `endConditionText`: optional string (free text; **primary** timing narrative—do not require min/max duration fields in UI)  
- Optionally keep `minDurationMinutes` / `maxDurationMinutes` in schema for backward compatibility but **hide from UI**.

### 4.4 `InputWindowConfig` (generic window)

Used for electrical, SOC, and each environment channel.

- `enabled`: boolean  
- `units`: string (e.g. `A`, `kW`, `%`, `°C`, `kg/h`, `l/min`)  
- `startValue`, `endValue`: numbers  
- `profileSource`: enum including at least: `constant`, `linear`, `csv_import`, `template_cc_cv`, `template_cc_dch`, `template_wltp` (and `piecewise` for **environment** only if needed)  
- Optional: `points[]` `{ timeSeconds, value }`, `rampRatePerMinute`, `tolerance`, `minBound`, `maxBound`  
- Optional: `ccCvConfig`, `ccDchConfig` (electrical only)

### 4.5 `CcCvConfig` (CC-CV charge)

- `ccCurrentSetpoint`: number (**positive** = charging in this product’s convention)  
- `ccEndConditionType`: `max_cell_voltage` | `max_pack_voltage` | `soc_threshold`  
- `ccEndConditionValue`, `ccEndConditionUnit`: number + string  
- `cvEndConditionType`: `min_current` | `c_rate`  
- `cvEndConditionValue`, `cvEndConditionUnit`: number + string  
- `ccPhaseFraction`: 0–1 (fraction of **phase duration** spent in CC before CV)

### 4.6 `CcDchConfig` (constant-current discharge template)

- `dischargeCurrentSetpoint`: number (**negative** = discharge in this product’s convention)  
- `endConditionType`: `min_cell_voltage` | `min_pack_voltage` | `soc_threshold`  
- `endConditionValue`, `endConditionUnit`: number + string  

Trace shape over phase `[t0, t1]` in seconds:

- Piecewise line: `(t0, startValue)` → `(t0, dischargeCurrentSetpoint)` → `(t1, dischargeCurrentSetpoint)` → `(t1, 0)`  
- So: step at start, flat discharge, step to zero at end.

### 4.7 Default category sequence (new profiles)

Exact order and default **display names**:

1. `pre_test_conditioning` → “Pre-Test Conditioning”  
2. `pre_test_thermal_stabilisation` → “Pre-Test Thermal Stabilisation”  
3. `charge_profile` → “Charge Profile”  
4. `thermal_stabilisation` → “Thermal Stabilisation”  
5. `discharge_profile` → “Discharge Profile”  
6. `post_test_thermal_stabilisation` → “Post-Test Thermal Stabilisation”  

**Default electrical per archetype:**

- **Charge** (`charge_profile`): `template_cc_cv`, positive CC defaults, `ccCvConfig` populated; `startValue`/`endValue` aligned with CC/CV story.  
- **Thermal stabilisation trio** (`pre_test_thermal_stabilisation`, `thermal_stabilisation`, `post_test_thermal_stabilisation`): `constant`, **0** A (or 0 kW if in power mode), **no** `ccDchConfig`.  
- **Other non-charge** phases (e.g. pre-test conditioning, discharge): default **`template_cc_dch`** with `ccDchConfig` (negative discharge current) except thermal trio above.  
- **Discharge** phase: CC-Dch with 0 start/end “hold” values as in reference (discharge level from `ccDchConfig`).

Provide sensible **default SOC** start/end per phase in data (for procedure only) even without SOC UI.

---

## 5. Sub-category UI (left panel)

Each row shows:

- Drag handle for **reorder** (update array order + `orderIndex`).  
- Step index (1-based).  
- **Display name** (click pencil → inline edit; persist `displayName`).  
- Duration summary: `timing.estimatedDurationMinutes` + “min”.  
- **Enabled** checkbox.  
- **Duplicate**: deep clone with new `id`, insert **after** current.  
- **Delete**: remove category; **disable delete** when only one category exists; clear “selected phase” if deleted.  
- Chevron to expand/collapse.

**Expanded content—three tabs only:**

1. **Electrical**  
2. **Environment**  
3. **Timing**  

**No “SOC” tab** (SOC remains in model for procedure).

### 5.1 Electrical tab

**Profile type dropdown** options:

- Constant  
- CC-Dch  
- Linear Ramp  
- CSV Import  
- CC-CV Charge  
- WLTP Template  

**Exclude “Piecewise”** from electrical dropdown (environment may still allow piecewise if you want parity with reference env config).

**Constant / Linear:** start value, end value, tolerance; linear shows ramp rate field.  
**CSV:** file upload → parse time/value columns into `points` scoped to phase duration.  
**CC-CV:** panel for CC current, CC phase %, CC end condition dropdown + threshold, CV end condition dropdown + threshold; helper summary text.  
**CC-Dch:** start value (often 0), discharge current magnitude field (store negative for A mode as per convention), end condition type (Min-cell V, Min-pack V, SOC threshold) + threshold; summary line using **absolute** current in copy where appropriate.

**Sign convention copy:**

- CC-CV: “Positive = charging into pack”.  
- CC-Dch: “Negative = discharge”.

### 5.2 Environment tab

Three blocks: **Ambient Temperature (°C)**, **Fluid Temperature (°C)**, **Fluid Flowrate**.

Each: Enabled, Start, End, Tolerance (±), Profile (constant / linear / piecewise / CSV as applicable).

**Fluid flowrate only:** extra **Unit** dropdown: **`kg/h`** or **`l/min`** (persist on `fluidFlowrate.units`).

### 5.3 Timing tab

- Duration (minutes), integer ≥ 1.  
- Checkbox “Timing-critical step”.  
- **End Condition**: multi-line free text + short examples under field (e.g. fluid inlet temp, cell delta, SOC).  
- If timing-critical checked, show short warning callout.

---

## 6. Time axis and phase timing

- Cumulative time: each category `i` occupies `[sum(durations of all categories before i), + duration_i)` in **seconds** (`estimatedDurationMinutes * 60`), **including disabled categories** (they still consume horizontal space; traces for disabled segments are greyed or broken).  
- **Click on plot** in an enabled region selects that category (highlight accordion + enable draggable handles for that phase).

---

## 7. Visualiser (plot) specification

### 7.1 Traces (enabled categories only; null gaps between separated enabled segments)

1. **Electrical** — colour red; lines+markers; **single** electrical Y-axis (bottom subpanel).  
2. **Fluid flowrate** — own **middle** Y-axis titled **“Fluid Flow Rate (unit)”** where unit comes from **first category’s** `fluidFlowrate.units` (default `kg/h`). Black/dark dotted line style in legend.  
3. **Ambient temperature** — top “Env” panel, blue solid.  
4. **Fluid temperature** — same Env panel, blue dashed.  

**Do not plot SOC** on any axis (SOC axis removed by design).

**Electrical trace construction:**

- `constant` / `linear`: line from `(t_start, startValue)` to `(t_end, endValue)`.  
- `template_cc_dch`: four-point polyline as in §4.6.  
- `template_cc_cv`: CC horizontal from phase start to `t_cc_end = t_start + fraction * (t_end - t_start)`; CV phase: **exponential decay** from CC current to `cvEndConditionValue` over remaining time (use smooth curve with ~20 points, decay constant chosen so curve approaches end value by phase end).  
- `csv_import` / `template_wltp`: use `points` mapped into absolute time.  
- **Disabled** categories: optional faint grey duplicate traces per channel for that interval only.

### 7.2 Layout

- **Three vertical Y domains** (bottom to top): Electrical (~35%), Fluid flow (~25%), Env (~40%)—approximate ratios OK.  
- Shared **X** from 0 to total test seconds; padding ~1–2% each side.  
- X-axis title: **“Time (s)”**; **hide numeric tick labels** (grid optional).  
- Legend horizontal below plot.

### 7.3 Phase demarcation

- **Vertical dashed lines** at **boundaries between categories** (not draggable).  
- **No** filled coloured background rectangles per phase.

### 7.4 CC-CV annotations

For each enabled CC-CV phase, three callouts anchored to electrical trace:

1. At CC start: “CC: {abs(ccCurrent)}A”  
2. At CC→CV transition: “CC→CV: {human CC end condition}”  
3. At phase end on CV current level: “CV End: {human CV end condition}”  

Style: small font, white/light background, coloured borders (grey / amber / green), arrow from box to point, `ay` offset so boxes sit above curve.

### 7.5 Timing end-condition annotations

For each enabled category with non-empty `trim(endConditionText)`:

- Place annotation **above** plot area (paper coordinates), centred on phase mid-time on X.  
- Green border, white background, arrow **down** toward plot/phase.  
- Increase **top margin** when any such annotation exists.  
- Prefer **annotation drag** support: when timing annotations exist, **disable default pan-on-drag** on plot background so users can drag annotations; provide pan/zoom via chart toolbar instead.

### 7.6 Draggable shapes (electrical editing)

When a category is **selected** and enabled:

- **CC-CV:** draggable markers at CC start, CC end (transition), CV end (on curve)—updating `ccCurrentSetpoint`, `ccPhaseFraction` (implicit via x position), `cvEndConditionValue`, and linked `startValue`/`endValue` as in reference behaviour.  
- **CC-Dch:** draggable points for start Y, discharge plateau Y (at mid-time anchor OK), end at 0—update `startValue` and `dischargeCurrentSetpoint`.  
- **Simple constant/linear:** draggable endpoints at phase start/end for start/end values.

Implement with your chart library’s shape/drag API or custom overlay; behaviour matters more than implementation detail.

**Category boundary lines must never move** with drag.

---

## 8. Procedure generation

- Button **“Generate Test Procedure”** runs async (~short delay acceptable) and fills Markdown.  
- Content must **interpolate real profile data**: phase names, durations, electrical descriptions (CC-CV, CC-Dch, constant, linear), environment table, timing notes including **endConditionText**, repeat cycles, equipment appendix row, SOC narrative (from hidden model), flowrate **units** per category, etc.  
- Structure: title, purpose, scope, preconditions, equipment table, step-by-step sections per **enabled** category in order, logging, completion criteria, safety, summary table.  
- Design the generator as a **pure function** `profile → markdown` with a commented placeholder showing where an **LLM API** could replace the template body later.

---

## 9. Exports

After procedure exists:

| Format | Behaviour |
|--------|-----------|
| Markdown | Download `.md` raw. |
| HTML | Render Markdown to HTML with basic print-friendly CSS; download `.html`. |
| Plain text | Strip `#`, `**`, table pipes simplified. |
| Word | Convert Markdown to `.docx` with headings, paragraphs, bold/italic, tables, lists, code, blockquotes (use platform-appropriate library). |

Filename: sanitised profile name + extension.

---

## 10. Version history

- **Save** current profile snapshot + procedure text + version number + timestamp (+ optional notes).  
- Persist in **localStorage** (or IndexedDB).  
- **Load** replaces in-memory profile and procedure editor.  
- List versions newest-first.

---

## 11. Non-functional requirements

- Accessible, readable UI (system font stack OK).  
- Responsive: accordion above plot on narrow viewports.  
- No hardcoded secrets.  
- Document how to build and deploy static output.

---

## 12. Acceptance checklist (must all pass)

- [ ] New profile has **6 default phases** in the order in §4.7 with correct default electrical modes (thermal trio = constant 0).  
- [ ] Reorder, rename, duplicate, delete (with single-phase guard) work.  
- [ ] Plot shows **3 Y regions** (elec, flow, env), **no SOC trace**, **no phase fill**, **fixed vertical dividers**, **X title only** without tick labels.  
- [ ] CC-CV and CC-Dch shapes match spec; CC-CV annotations present; **no** CC-Dch end-condition plot annotation.  
- [ ] Timing text appears on plot when set; pan vs annotation drag behaviour as specified.  
- [ ] Generate + all four exports work.  
- [ ] Version save/load works across refresh.

---

**End of prompt.** Paste everything from “Implement a **single-page**…” through the checklist into your target AI, optionally prefixing: *“Use [YOUR STACK] and [YOUR CHART LIBRARY].”*
