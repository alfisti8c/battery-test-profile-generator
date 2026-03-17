import type { TestProfile, TestCategoryConfig, InputWindowConfig, CcCvConfig, CcDchConfig } from '../../types/testProfile.ts';
import { PLOT_COLORS } from '../../data/domainConstants.ts';

type PlotlyData = Record<string, unknown>;
type PlotlyLayout = Record<string, unknown>;
type PlotlyAnnotation = Record<string, unknown>;

interface ShapeBase {
  type?: string;
  xref?: string;
  yref?: string;
  x0?: number;
  x1?: number;
  y0?: number;
  y1?: number;
  fillcolor?: string;
  line?: { color?: string; width?: number; dash?: string };
  layer?: string;
  editable?: boolean;
}

interface CategoryTimeRange {
  categoryId: string;
  categoryName: string;
  displayName: string;
  startSeconds: number;
  endSeconds: number;
  enabled: boolean;
}

/**
 * Compute time ranges for ALL categories (including disabled ones).
 * Disabled categories still occupy their time slot on the x-axis
 * so they appear greyed out rather than vanishing.
 */
export function getCategoryTimeRanges(profile: TestProfile): CategoryTimeRange[] {
  const ranges: CategoryTimeRange[] = [];
  let cumulative = 0;

  for (const cat of profile.categories) {
    const durationSec = cat.timing.estimatedDurationMinutes * 60;
    ranges.push({
      categoryId: cat.id,
      categoryName: cat.name,
      displayName: cat.displayName,
      startSeconds: cumulative,
      endSeconds: cumulative + durationSec,
      enabled: cat.enabled,
    });
    cumulative += durationSec;
  }

  return ranges;
}

/**
 * Generate the exponential decay curve points for the CV phase.
 * Current decays from ccCurrent toward cvEndCurrent following
 * I(t) = cvEnd + (ccCurrent - cvEnd) * exp(-k*t) where k is chosen
 * so the curve reaches ~95% of the way to cvEnd by the end.
 */
function generateCvDecayCurve(
  tStart: number,
  tEnd: number,
  ccCurrent: number,
  cvEndCurrent: number,
  numPoints: number = 20,
): { x: number[]; y: number[] } {
  const duration = tEnd - tStart;
  if (duration <= 0) return { x: [tStart], y: [ccCurrent] };

  const k = 3.0 / duration;
  const x: number[] = [];
  const y: number[] = [];

  for (let i = 0; i <= numPoints; i++) {
    const t = (i / numPoints) * duration;
    const current = cvEndCurrent + (ccCurrent - cvEndCurrent) * Math.exp(-k * t);
    x.push(tStart + t);
    y.push(Math.round(current * 100) / 100);
  }

  return { x, y };
}

function getTracePoints(
  config: InputWindowConfig,
  startSec: number,
  endSec: number,
): { x: number[]; y: number[] } {
  if (config.profileSource === 'template_cc_cv' && config.ccCvConfig) {
    const ccCv = config.ccCvConfig;
    const totalDuration = endSec - startSec;
    const ccEndTime = startSec + totalDuration * ccCv.ccPhaseFraction;

    const ccX = [startSec, ccEndTime];
    const ccY = [ccCv.ccCurrentSetpoint, ccCv.ccCurrentSetpoint];
    const cv = generateCvDecayCurve(ccEndTime, endSec, ccCv.ccCurrentSetpoint, ccCv.cvEndConditionValue);

    return {
      x: [...ccX, ...cv.x],
      y: [...ccY, ...cv.y],
    };
  }

  if (config.profileSource === 'template_cc_dch' && config.ccDchConfig) {
    const dch = config.ccDchConfig;
    const startVal = config.startValue ?? 0;
    // Box: start at startVal, drop to discharge current, hold, rise to 0 at end
    return {
      x: [startSec, startSec, endSec, endSec],
      y: [startVal, dch.dischargeCurrentSetpoint, dch.dischargeCurrentSetpoint, 0],
    };
  }

  if (config.points && config.points.length > 0 &&
    (config.profileSource === 'csv_import' || config.profileSource === 'template_wltp')) {
    const x = config.points.map((p) => startSec + p.timeSeconds);
    const y = config.points.map((p) => p.value);
    return { x, y };
  }

  return {
    x: [startSec, endSec],
    y: [config.startValue, config.endValue],
  };
}

/**
 * Build traces with null-gap markers so that lines break at disabled
 * category boundaries. Each enabled category's points are added to
 * the main trace arrays, and a null is inserted whenever a disabled
 * category separates two enabled ones. Disabled categories get their
 * own per-category greyed-out traces (isolated, no cross-connection).
 */
export function buildTraces(profile: TestProfile): PlotlyData[] {
  const ranges = getCategoryTimeRanges(profile);
  const traces: PlotlyData[] = [];

  // Nullable arrays: null entries create line gaps in Plotly (SOC axis removed)
  const elecX: (number | null)[] = [];
  const elecY: (number | null)[] = [];
  const ambX: (number | null)[] = [];
  const ambY: (number | null)[] = [];
  const fluidX: (number | null)[] = [];
  const fluidY: (number | null)[] = [];
  const flowX: (number | null)[] = [];
  const flowY: (number | null)[] = [];

  let prevWasEnabled = false;

  for (let i = 0; i < ranges.length; i++) {
    const range = ranges[i];
    const cat = profile.categories.find((c) => c.id === range.categoryId)!;

    if (range.enabled) {
      if (!prevWasEnabled && elecX.length > 0) {
        elecX.push(null); elecY.push(null);
        ambX.push(null);  ambY.push(null);
        fluidX.push(null); fluidY.push(null);
        flowX.push(null); flowY.push(null);
      }

      const ep = getTracePoints(cat.electrical, range.startSeconds, range.endSeconds);
      elecX.push(...ep.x); elecY.push(...ep.y);

      const at = getTracePoints(cat.environment.ambientTemperature, range.startSeconds, range.endSeconds);
      ambX.push(...at.x); ambY.push(...at.y);

      const ft = getTracePoints(cat.environment.fluidTemperature, range.startSeconds, range.endSeconds);
      fluidX.push(...ft.x); fluidY.push(...ft.y);

      const fr = getTracePoints(cat.environment.fluidFlowrate, range.startSeconds, range.endSeconds);
      flowX.push(...fr.x); flowY.push(...fr.y);

      prevWasEnabled = true;
    } else {
      prevWasEnabled = false;
    }
  }

  const elecUnit = profile.electricalMode === 'power' ? 'kW' : 'A';
  const flowUnit = profile.categories[0]?.environment.fluidFlowrate.units ?? 'kg/h';
  const GREY = '#d1d5db';

  traces.push({
    x: elecX, y: elecY,
    type: 'scatter', mode: 'lines+markers',
    name: `Electrical (${elecUnit})`,
    connectgaps: false,
    line: { color: PLOT_COLORS.electrical.line, width: 2 },
    marker: { color: PLOT_COLORS.electrical.line, size: 5 },
    yaxis: 'y',
    hovertemplate: `%{y:.1f} ${elecUnit} at %{x:.0f}s<extra></extra>`,
  });
  traces.push({
    x: flowX, y: flowY,
    type: 'scatter', mode: 'lines+markers',
    name: `Flowrate (${flowUnit})`,
    connectgaps: false,
    line: { color: PLOT_COLORS.flowrate.line, width: 2, dash: 'dot' },
    marker: { color: PLOT_COLORS.flowrate.line, size: 4 },
    yaxis: 'y4',
    hovertemplate: `%{y:.1f} ${flowUnit} at %{x:.0f}s<extra></extra>`,
  });
  traces.push({
    x: ambX, y: ambY,
    type: 'scatter', mode: 'lines+markers',
    name: 'Ambient Temp (°C)',
    connectgaps: false,
    line: { color: PLOT_COLORS.ambientTemp.line, width: 2 },
    marker: { color: PLOT_COLORS.ambientTemp.line, size: 4 },
    yaxis: 'y3',
    hovertemplate: '%{y:.1f} °C at %{x:.0f}s<extra></extra>',
  });
  traces.push({
    x: fluidX, y: fluidY,
    type: 'scatter', mode: 'lines+markers',
    name: 'Fluid Temp (°C)',
    connectgaps: false,
    line: { color: PLOT_COLORS.fluidTemp.line, width: 2, dash: 'dash' },
    marker: { color: PLOT_COLORS.fluidTemp.line, size: 4 },
    yaxis: 'y3',
    hovertemplate: '%{y:.1f} °C at %{x:.0f}s<extra></extra>',
  });

  for (const range of ranges) {
    if (range.enabled) continue;
    const cat = profile.categories.find((c) => c.id === range.categoryId)!;

    const ep = getTracePoints(cat.electrical, range.startSeconds, range.endSeconds);
    const at = getTracePoints(cat.environment.ambientTemperature, range.startSeconds, range.endSeconds);
    const fr = getTracePoints(cat.environment.fluidFlowrate, range.startSeconds, range.endSeconds);

    traces.push({
      x: ep.x, y: ep.y,
      type: 'scatter', mode: 'lines',
      line: { color: GREY, width: 1, dash: 'dot' },
      yaxis: 'y', showlegend: false, hoverinfo: 'skip',
    });
    traces.push({
      x: fr.x, y: fr.y,
      type: 'scatter', mode: 'lines',
      line: { color: GREY, width: 1, dash: 'dot' },
      yaxis: 'y4', showlegend: false, hoverinfo: 'skip',
    });
    traces.push({
      x: at.x, y: at.y,
      type: 'scatter', mode: 'lines',
      line: { color: GREY, width: 1, dash: 'dot' },
      yaxis: 'y3', showlegend: false, hoverinfo: 'skip',
    });
  }

  return traces;
}

export interface DraggableShape extends ShapeBase {
  shapeId: string;
}

export function buildDraggableShapes(
  profile: TestProfile,
  selectedCategoryId: string | null,
): DraggableShape[] {
  const ranges = getCategoryTimeRanges(profile);
  const shapes: DraggableShape[] = [];

  for (const range of ranges) {
    if (!range.enabled) continue;
    const cat = profile.categories.find((c) => c.id === range.categoryId)!;
    const isSelected = cat.id === selectedCategoryId;
    const markerSize = isSelected ? 12 : 8;

    const addPoint = (
      x: number,
      y: number,
      yref: string,
      field: string,
      color: string,
    ) => {
      const id = `${cat.id}|${field}`;
      shapes.push({
        shapeId: id,
        type: 'circle',
        xref: 'x',
        yref: yref,
        x0: x - markerSize * 15,
        x1: x + markerSize * 15,
        y0: y - (markerSize * 0.3),
        y1: y + (markerSize * 0.3),
        fillcolor: isSelected ? color : 'rgba(255,255,255,0.8)',
        line: { color, width: isSelected ? 2.5 : 1.5 },
        editable: isSelected,
      });
    };

    if (cat.electrical.profileSource === 'template_cc_cv' && cat.electrical.ccCvConfig) {
      const ccCv = cat.electrical.ccCvConfig;
      const totalDuration = range.endSeconds - range.startSeconds;
      const ccEndTime = range.startSeconds + totalDuration * ccCv.ccPhaseFraction;

      addPoint(range.startSeconds, ccCv.ccCurrentSetpoint, 'y', 'ccCv.ccStart', PLOT_COLORS.electrical.line);
      addPoint(ccEndTime, ccCv.ccCurrentSetpoint, 'y', 'ccCv.ccEnd', '#f59e0b');
      addPoint(range.endSeconds, ccCv.cvEndConditionValue, 'y', 'ccCv.cvEnd', '#22c55e');
    } else if (cat.electrical.profileSource === 'template_cc_dch' && cat.electrical.ccDchConfig) {
      const dch = cat.electrical.ccDchConfig;
      const startVal = cat.electrical.startValue ?? 0;
      const midSec = (range.startSeconds + range.endSeconds) / 2;
      addPoint(range.startSeconds, startVal, 'y', 'ccDch.start', PLOT_COLORS.electrical.line);
      addPoint(midSec, dch.dischargeCurrentSetpoint, 'y', 'ccDch.discharge', PLOT_COLORS.electrical.line);
      addPoint(range.endSeconds, 0, 'y', 'ccDch.end', '#22c55e');
    } else {
      addPoint(range.startSeconds, cat.electrical.startValue, 'y', 'electrical.startValue', PLOT_COLORS.electrical.line);
      addPoint(range.endSeconds, cat.electrical.endValue, 'y', 'electrical.endValue', PLOT_COLORS.electrical.line);
    }
  }

  return shapes;
}

export function buildCategoryRegionShapes(profile: TestProfile): ShapeBase[] {
  const ranges = getCategoryTimeRanges(profile);
  const shapes: ShapeBase[] = [];

  // Fixed vertical demarcation lines between sub-categories (no background fills, not draggable)
  for (let i = 1; i < ranges.length; i++) {
    const range = ranges[i];
    shapes.push({
      type: 'line',
      xref: 'x',
      yref: 'paper',
      x0: range.startSeconds,
      x1: range.startSeconds,
      y0: 0,
      y1: 1,
      line: { color: '#9ca3af', width: 1, dash: 'dash' },
      layer: 'below',
      editable: false,
    });
  }

  return shapes;
}

function ccEndConditionLabel(ccCv: CcCvConfig): string {
  const typeLabels: Record<string, string> = {
    max_cell_voltage: 'Vcell',
    max_pack_voltage: 'Vpack',
    soc_threshold: 'SOC',
  };
  return `${typeLabels[ccCv.ccEndConditionType] ?? 'V'} ≥ ${ccCv.ccEndConditionValue}${ccCv.ccEndConditionUnit}`;
}

function cvEndConditionLabel(ccCv: CcCvConfig): string {
  if (ccCv.cvEndConditionType === 'c_rate') {
    return `I < C/${ccCv.cvEndConditionValue}`;
  }
  return `|I| < ${Math.abs(ccCv.cvEndConditionValue)}${ccCv.cvEndConditionUnit}`;
}

export function buildCcCvAnnotations(profile: TestProfile): PlotlyAnnotation[] {
  const ranges = getCategoryTimeRanges(profile);
  const annotations: PlotlyAnnotation[] = [];

  for (const range of ranges) {
    if (!range.enabled) continue;
    const cat = profile.categories.find((c) => c.id === range.categoryId)!;
    if (cat.electrical.profileSource !== 'template_cc_cv' || !cat.electrical.ccCvConfig) continue;

    const ccCv = cat.electrical.ccCvConfig;
    const totalDuration = range.endSeconds - range.startSeconds;
    const ccEndTime = range.startSeconds + totalDuration * ccCv.ccPhaseFraction;

    // Point 1: CC Start
    annotations.push({
      x: range.startSeconds,
      y: ccCv.ccCurrentSetpoint,
      xref: 'x',
      yref: 'y',
      text: `CC: ${Math.abs(ccCv.ccCurrentSetpoint)}A`,
      showarrow: true,
      arrowhead: 0,
      arrowwidth: 1,
      arrowcolor: '#9ca3af',
      ax: 0,
      ay: -28,
      font: { size: 9, color: '#374151' },
      bgcolor: 'rgba(255,255,255,0.85)',
      bordercolor: '#d1d5db',
      borderwidth: 1,
      borderpad: 2,
    });

    // Point 2: CC→CV transition
    annotations.push({
      x: ccEndTime,
      y: ccCv.ccCurrentSetpoint,
      xref: 'x',
      yref: 'y',
      text: `CC→CV: ${ccEndConditionLabel(ccCv)}`,
      showarrow: true,
      arrowhead: 0,
      arrowwidth: 1,
      arrowcolor: '#9ca3af',
      ax: 0,
      ay: -28,
      font: { size: 9, color: '#374151' },
      bgcolor: 'rgba(255,255,255,0.85)',
      bordercolor: '#f59e0b',
      borderwidth: 1,
      borderpad: 2,
    });

    // Point 3: CV End
    annotations.push({
      x: range.endSeconds,
      y: ccCv.cvEndConditionValue,
      xref: 'x',
      yref: 'y',
      text: `CV End: ${cvEndConditionLabel(ccCv)}`,
      showarrow: true,
      arrowhead: 0,
      arrowwidth: 1,
      arrowcolor: '#9ca3af',
      ax: 0,
      ay: -28,
      font: { size: 9, color: '#374151' },
      bgcolor: 'rgba(255,255,255,0.85)',
      bordercolor: '#22c55e',
      borderwidth: 1,
      borderpad: 2,
    });
  }

  return annotations;
}

export function buildTimingEndConditionAnnotations(profile: TestProfile): PlotlyAnnotation[] {
  const ranges = getCategoryTimeRanges(profile);
  const annotations: PlotlyAnnotation[] = [];

  for (const range of ranges) {
    if (!range.enabled) continue;
    const cat = profile.categories.find((c) => c.id === range.categoryId)!;
    const text = cat.timing.endConditionText?.trim();
    if (!text) continue;

    const midX = (range.startSeconds + range.endSeconds) / 2;
    annotations.push({
      x: midX,
      y: 1.03,
      xref: 'x',
      yref: 'paper',
      text,
      showarrow: true,
      arrowhead: 0,
      arrowwidth: 1,
      arrowcolor: '#9ca3af',
      ax: 0,
      ay: 48,
      font: { size: 9, color: '#4b5563' },
      bgcolor: 'rgba(255,255,255,0.95)',
      bordercolor: '#22c55e',
      borderwidth: 1,
      borderpad: 4,
      xanchor: 'center',
      editable: true,
    });
  }

  return annotations;
}

export function buildLayout(
  profile: TestProfile,
  _selectedCategoryId: string | null,
  regionShapes: ShapeBase[],
  draggableShapes: DraggableShape[],
): PlotlyLayout {
  const ranges = getCategoryTimeRanges(profile);
  const totalTime = ranges.length > 0 ? ranges[ranges.length - 1].endSeconds : 3600;

  const elecUnit = profile.electricalMode === 'power' ? 'kW' : 'A';
  const flowUnit = profile.categories[0]?.environment.fluidFlowrate.units ?? 'kg/h';

  const ccCvAnnotations = buildCcCvAnnotations(profile);
  const timingAnnotations = buildTimingEndConditionAnnotations(profile);
  const hasTimingAnnotations = timingAnnotations.length > 0;

  const allShapes: ShapeBase[] = [
    ...regionShapes,
    ...draggableShapes.map(({ shapeId: _id, ...rest }) => rest),
  ];

  return {
    height: 480,
    margin: { t: hasTimingAnnotations ? 56 : 8, b: 50, l: 52, r: 12 },
    showlegend: true,
    legend: {
      orientation: 'h' as const,
      x: 0.5,
      xanchor: 'center',
      y: -0.15,
      font: { size: 9 },
    },
    hovermode: 'closest',
    dragmode: hasTimingAnnotations ? false : 'pan',
    annotations: [...ccCvAnnotations, ...timingAnnotations],
    shapes: allShapes,
    xaxis: {
      title: { text: 'Time (s)', font: { size: 10 }, standoff: 6 },
      range: [-totalTime * 0.01, totalTime * 1.02],
      showgrid: true,
      gridcolor: '#f3f4f6',
      zeroline: false,
      showticklabels: false,
      tickfont: { size: 9 },
    },
    yaxis: {
      title: { text: `Elec (${elecUnit})`, font: { size: 10, color: PLOT_COLORS.electrical.line } },
      domain: [0, 0.35],
      showgrid: true,
      gridcolor: '#f3f4f6',
      zeroline: true,
      zerolinecolor: '#111827',
      zerolinewidth: 1,
      tickfont: { size: 9 },
    },
    yaxis4: {
      title: { text: `Fluid Flow Rate (${flowUnit})`, font: { size: 10, color: PLOT_COLORS.flowrate.line } },
      domain: [0.35, 0.6],
      showgrid: true,
      gridcolor: '#f3f4f6',
      zeroline: false,
      tickfont: { size: 9 },
    },
    yaxis3: {
      title: { text: 'Env', font: { size: 10, color: PLOT_COLORS.ambientTemp.line } },
      domain: [0.6, 1.0],
      showgrid: true,
      gridcolor: '#f3f4f6',
      zeroline: false,
      tickfont: { size: 9 },
    },
    plot_bgcolor: 'white',
    paper_bgcolor: 'white',
  };
}

export function parseShapeId(shapeId: string): { categoryId: string; field: string } | null {
  const parts = shapeId.split('|');
  if (parts.length !== 2) return null;
  return { categoryId: parts[0], field: parts[1] };
}

export function getValueFromRelayoutShape(
  shapeData: Record<string, unknown>,
  draggableShapes: DraggableShape[],
  profile: TestProfile,
): { categoryId: string; field: string; value: number } | null {
  for (const key of Object.keys(shapeData)) {
    const match = key.match(/^shapes\[(\d+)\]\.(y0|y1)$/);
    if (!match) continue;

    const regionShapeCount = buildCategoryRegionShapes(profile).length;
    const draggableIndex = parseInt(match[1]) - regionShapeCount;
    if (draggableIndex < 0 || draggableIndex >= draggableShapes.length) continue;

    const shape = draggableShapes[draggableIndex];
    const parsed = parseShapeId(shape.shapeId);
    if (!parsed) continue;

    const yMid = ((shapeData[`shapes[${match[1]}].y0`] as number) +
      (shapeData[`shapes[${match[1]}].y1`] as number)) / 2;

    return { categoryId: parsed.categoryId, field: parsed.field, value: Math.round(yMid * 10) / 10 };
  }

  return null;
}

export function getCumulativeTimeForCategory(
  profile: TestProfile,
  cat: TestCategoryConfig,
): { startSeconds: number; endSeconds: number } {
  let cumulative = 0;
  for (const c of profile.categories) {
    if (c.id === cat.id) {
      return {
        startSeconds: cumulative,
        endSeconds: cumulative + c.timing.estimatedDurationMinutes * 60,
      };
    }
    cumulative += c.timing.estimatedDurationMinutes * 60;
  }
  return { startSeconds: 0, endSeconds: 3600 };
}
