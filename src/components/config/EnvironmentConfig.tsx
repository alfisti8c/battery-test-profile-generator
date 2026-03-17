import { useTestProfile } from '../../context/TestProfileContext.tsx';
import type { TestCategoryConfig, EnvironmentConfig as EnvConfigType, FlowrateUnit } from '../../types/testProfile.ts';
import CsvUpload from './CsvUpload.tsx';
import { getCumulativeTimeForCategory } from '../plot/plotUtils.ts';

interface Props {
  category: TestCategoryConfig;
}

const FLOWRATE_UNITS: { value: FlowrateUnit; label: string }[] = [
  { value: 'kg/h', label: 'kg/h' },
  { value: 'l/min', label: 'l/min' },
];

const ENV_FIELDS: { key: keyof EnvConfigType; label: string; unit?: string }[] = [
  { key: 'ambientTemperature', label: 'Ambient Temperature', unit: '°C' },
  { key: 'fluidTemperature', label: 'Fluid Temperature', unit: '°C' },
  { key: 'fluidFlowrate', label: 'Fluid Flowrate' },
];

export default function EnvironmentConfig({ category }: Props) {
  const { profile, dispatch } = useTestProfile();
  const { startSeconds, endSeconds } = getCumulativeTimeForCategory(profile, category);
  const durationSec = endSeconds - startSeconds;

  return (
    <div className="space-y-4">
      <h4 className="text-sm font-medium text-gray-700">Environment Conditions</h4>

      {ENV_FIELDS.map(({ key, label, unit }) => {
        const config = category.environment[key];
        const displayUnit = unit ?? config.units;

        return (
          <div key={key} className="bg-gray-50 rounded-lg p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-600">{label} ({displayUnit})</span>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={config.enabled}
                  onChange={(e) =>
                    dispatch({ type: 'UPDATE_ENVIRONMENT', categoryId: category.id, field: key, payload: { enabled: e.target.checked } })
                  }
                  className="rounded border-gray-300"
                />
                Enabled
              </label>
            </div>

            {config.enabled && (
              <>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs text-gray-400 mb-0.5">Start</label>
                    <input
                      type="number"
                      value={config.startValue}
                      onChange={(e) =>
                        dispatch({
                          type: 'UPDATE_ENVIRONMENT',
                          categoryId: category.id,
                          field: key,
                          payload: { startValue: parseFloat(e.target.value) || 0 },
                        })
                      }
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                      step={0.5}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-0.5">End</label>
                    <input
                      type="number"
                      value={config.endValue}
                      onChange={(e) =>
                        dispatch({
                          type: 'UPDATE_ENVIRONMENT',
                          categoryId: category.id,
                          field: key,
                          payload: { endValue: parseFloat(e.target.value) || 0 },
                        })
                      }
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                      step={0.5}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-0.5">Tol (±)</label>
                    <input
                      type="number"
                      value={config.tolerance ?? 0}
                      onChange={(e) =>
                        dispatch({
                          type: 'UPDATE_ENVIRONMENT',
                          categoryId: category.id,
                          field: key,
                          payload: { tolerance: parseFloat(e.target.value) || 0 },
                        })
                      }
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                      step={0.1}
                      min={0}
                    />
                  </div>
                </div>

                {key === 'fluidFlowrate' && (
                  <div>
                    <label className="block text-xs text-gray-400 mb-0.5">Unit</label>
                    <select
                      value={config.units === 'l/min' || config.units === 'kg/h' ? config.units : 'kg/h'}
                      onChange={(e) =>
                        dispatch({
                          type: 'UPDATE_ENVIRONMENT',
                          categoryId: category.id,
                          field: 'fluidFlowrate',
                          payload: { units: e.target.value as FlowrateUnit },
                        })
                      }
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    >
                      {FLOWRATE_UNITS.map((u) => (
                        <option key={u.value} value={u.value}>{u.label}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-xs text-gray-400 mb-0.5">Profile</label>
                  <select
                    value={config.profileSource}
                    onChange={(e) =>
                      dispatch({
                        type: 'UPDATE_ENVIRONMENT',
                        categoryId: category.id,
                        field: key,
                        payload: { profileSource: e.target.value as typeof config.profileSource },
                      })
                    }
                    className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="constant">Constant</option>
                    <option value="linear">Linear Ramp</option>
                    <option value="piecewise">Piecewise</option>
                    <option value="csv_import">CSV Import</option>
                  </select>
                </div>

                {config.profileSource === 'csv_import' && (
                  <CsvUpload
                    onImport={(points) =>
                      dispatch({
                        type: 'UPDATE_ENVIRONMENT',
                        categoryId: category.id,
                        field: key,
                        payload: { points },
                      })
                    }
                    durationSeconds={durationSec}
                  />
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
