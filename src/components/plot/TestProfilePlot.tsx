import { useMemo, useCallback } from 'react';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
import PlotModule from 'react-plotly.js';
const Plot: any = (PlotModule as any).default ?? PlotModule;
import { useTestProfile } from '../../context/TestProfileContext.tsx';
import {
  buildTraces,
  buildDraggableShapes,
  buildCategoryRegionShapes,
  buildLayout,
  getValueFromRelayoutShape,
  getCategoryTimeRanges,
} from './plotUtils.ts';

const SHORT_NAMES: Record<string, string> = {
  'Pre-Test Conditioning': 'Pre-Test',
  'Pre-Test Thermal Stabilisation': 'Pre-Test Therm.',
  'Charge Profile': 'Charge',
  'Charging Profile': 'Charging',
  'Thermal Stabilisation': 'Thermal Stab.',
  'Discharge Profile': 'Discharge',
  'Discharging Profile': 'Discharging',
  'Post-Test Conditioning': 'Post-Test',
  'Post-Test Thermal Stabilisation': 'Post-Test',
};

function EyeOpenIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeClosedIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

interface Props {
  selectedCategoryId: string | null;
  onSelectCategory: (id: string | null) => void;
}

export default function TestProfilePlot({ selectedCategoryId, onSelectCategory }: Props) {
  const { profile, dispatch } = useTestProfile();

  const ranges = useMemo(() => getCategoryTimeRanges(profile), [profile]);
  const totalTime = ranges.length > 0 ? ranges[ranges.length - 1].endSeconds : 1;

  const traces = useMemo(() => buildTraces(profile), [profile]);
  const regionShapes = useMemo(() => buildCategoryRegionShapes(profile), [profile]);
  const draggableShapes = useMemo(
    () => buildDraggableShapes(profile, selectedCategoryId),
    [profile, selectedCategoryId],
  );
  const layout = useMemo(
    () => buildLayout(profile, selectedCategoryId, regionShapes, draggableShapes),
    [profile, selectedCategoryId, regionShapes, draggableShapes],
  );

  const handleRelayout = useCallback(
    (eventData: Record<string, unknown>) => {
      const result = getValueFromRelayoutShape(eventData, draggableShapes, profile);
      if (!result) return;

      const { categoryId, field, value } = result;

      if (field === 'electrical.startValue') {
        dispatch({ type: 'UPDATE_ELECTRICAL', categoryId, payload: { startValue: value } });
      } else if (field === 'electrical.endValue') {
        dispatch({ type: 'UPDATE_ELECTRICAL', categoryId, payload: { endValue: value } });
      } else if (field === 'ccCv.ccStart') {
        const cat = profile.categories.find((c) => c.id === categoryId);
        if (cat?.electrical.ccCvConfig) {
          dispatch({ type: 'UPDATE_ELECTRICAL', categoryId, payload: {
            startValue: value,
            ccCvConfig: { ...cat.electrical.ccCvConfig, ccCurrentSetpoint: value },
          }});
        }
      } else if (field === 'ccCv.ccEnd') {
        const cat = profile.categories.find((c) => c.id === categoryId);
        if (cat?.electrical.ccCvConfig) {
          dispatch({ type: 'UPDATE_ELECTRICAL', categoryId, payload: {
            ccCvConfig: { ...cat.electrical.ccCvConfig, ccCurrentSetpoint: value },
          }});
        }
      } else if (field === 'ccCv.cvEnd') {
        const cat = profile.categories.find((c) => c.id === categoryId);
        if (cat?.electrical.ccCvConfig) {
          dispatch({ type: 'UPDATE_ELECTRICAL', categoryId, payload: {
            endValue: value,
            ccCvConfig: { ...cat.electrical.ccCvConfig, cvEndConditionValue: value },
          }});
        }
      } else if (field === 'ccDch.start') {
        dispatch({ type: 'UPDATE_ELECTRICAL', categoryId, payload: { startValue: value } });
      } else if (field === 'ccDch.discharge') {
        const cat = profile.categories.find((c) => c.id === categoryId);
        if (cat?.electrical.ccDchConfig) {
          dispatch({ type: 'UPDATE_ELECTRICAL', categoryId, payload: {
            ccDchConfig: { ...cat.electrical.ccDchConfig, dischargeCurrentSetpoint: value },
          }});
        }
      }
    },
    [draggableShapes, profile, dispatch],
  );

  const handleClick = useCallback(
    (event: Readonly<{ points: ReadonlyArray<{ x: number | string; y: number | string }> }>) => {
      if (!event.points || event.points.length === 0) return;
      const clickX = Number(event.points[0].x);

      const r = getCategoryTimeRanges(profile);
      const clicked = r.find((rng) => clickX >= rng.startSeconds && clickX <= rng.endSeconds && rng.enabled);
      if (clicked) onSelectCategory(clicked.categoryId);
    },
    [profile, onSelectCategory],
  );

  const toggleEnabled = useCallback((categoryId: string) => {
    const cat = profile.categories.find((c) => c.id === categoryId);
    if (cat) {
      dispatch({ type: 'SET_CATEGORY_ENABLED', categoryId, enabled: !cat.enabled });
    }
  }, [profile.categories, dispatch]);

  // Left margin as percentage to align with plot area (matches layout margin.l)
  const marginLeftPx = 52;
  const marginRightPx = 12;

  return (
    <div className="w-full bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        {/* Category header bar with labels + eye toggles */}
        <div
          className="flex items-stretch border-b border-gray-100"
          style={{
            paddingLeft: `${marginLeftPx}px`,
            paddingRight: `${marginRightPx}px`,
          }}
        >
          {ranges.map((r, i) => {
            const widthPct = ((r.endSeconds - r.startSeconds) / totalTime) * 100;
            const cat = profile.categories.find((c) => c.id === r.categoryId)!;

            return (
              <div
                key={r.categoryId}
                className={`
                  flex items-center justify-center gap-1.5 py-2
                  ${i > 0 ? 'border-l border-gray-200' : ''}
                `}
                style={{ width: `${widthPct}%` }}
              >
                <span
                  className={`text-xs font-medium truncate ${
                    r.enabled ? 'text-gray-600' : 'text-gray-300'
                  }`}
                >
                  {SHORT_NAMES[r.displayName] ?? r.displayName}
                </span>
                <button
                  onClick={() => toggleEnabled(cat.id)}
                  className={`shrink-0 p-0.5 rounded transition-colors ${
                    r.enabled
                      ? 'text-gray-500 hover:text-blue-600 hover:bg-blue-50'
                      : 'text-gray-300 hover:text-gray-500 hover:bg-gray-100'
                  }`}
                  title={r.enabled ? 'Hide from plot' : 'Show on plot'}
                >
                  {r.enabled
                    ? <EyeOpenIcon className="w-4 h-4" />
                    : <EyeClosedIcon className="w-4 h-4" />
                  }
                </button>
              </div>
            );
          })}
        </div>

        {/* Plot */}
        <Plot
          data={traces as Plotly.Data[]}
          layout={layout as Partial<Plotly.Layout>}
          config={{
            responsive: true,
            displayModeBar: true,
            modeBarButtonsToRemove: ['lasso2d', 'select2d', 'autoScale2d'],
            displaylogo: false,
            editable: true,
            edits: { shapePosition: true, annotationPosition: true },
          }}
          style={{ width: '100%' }}
          useResizeHandler
          onRelayout={handleRelayout as unknown as (event: Readonly<Plotly.PlotRelayoutEvent>) => void}
          onClick={handleClick as unknown as (event: Readonly<Plotly.PlotMouseEvent>) => void}
        />
    </div>
  );
}
