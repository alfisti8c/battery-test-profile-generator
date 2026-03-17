import { useTestProfile } from '../../context/TestProfileContext.tsx';
import type { TestCategoryConfig, ProfileSource } from '../../types/testProfile.ts';
import CsvUpload from './CsvUpload.tsx';
import { getCumulativeTimeForCategory } from '../plot/plotUtils.ts';
import { getCcCvSocPoints, getWltpSocPoints } from '../../data/templates.ts';

interface Props {
  category: TestCategoryConfig;
}

const PROFILE_OPTIONS: { value: ProfileSource; label: string }[] = [
  { value: 'constant', label: 'Constant' },
  { value: 'linear', label: 'Linear' },
  { value: 'piecewise', label: 'Piecewise' },
  { value: 'csv_import', label: 'CSV Import' },
  { value: 'template_cc_cv', label: 'CC-CV Template' },
  { value: 'template_wltp', label: 'WLTP Template' },
];

export default function SocConfig({ category }: Props) {
  const { profile, dispatch } = useTestProfile();
  const config = category.soc;
  const unit = profile.socMode === 'soc' ? '%' : 'V';

  const handleProfileSourceChange = (source: ProfileSource) => {
    const duration = category.timing.estimatedDurationMinutes;
    let points = config.points;

    if (source === 'template_cc_cv') {
      points = getCcCvSocPoints(duration, config.startValue, config.endValue);
    } else if (source === 'template_wltp') {
      points = getWltpSocPoints(duration, config.startValue, config.endValue);
    } else if (source === 'constant' || source === 'linear') {
      points = undefined;
    }

    dispatch({
      type: 'UPDATE_SOC',
      categoryId: category.id,
      payload: { profileSource: source, points },
    });
  };

  const { startSeconds, endSeconds } = getCumulativeTimeForCategory(profile, category);
  const durationSec = endSeconds - startSeconds;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-gray-700">SOC / Voltage Window ({unit})</h4>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={config.enabled}
            onChange={(e) =>
              dispatch({ type: 'UPDATE_SOC', categoryId: category.id, payload: { enabled: e.target.checked } })
            }
            className="rounded border-gray-300"
          />
          Enabled
        </label>
      </div>

      {config.enabled && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Start ({unit})</label>
              <input
                type="number"
                value={config.startValue}
                onChange={(e) =>
                  dispatch({ type: 'UPDATE_SOC', categoryId: category.id, payload: { startValue: parseFloat(e.target.value) || 0 } })
                }
                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                step={1}
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">End ({unit})</label>
              <input
                type="number"
                value={config.endValue}
                onChange={(e) =>
                  dispatch({ type: 'UPDATE_SOC', categoryId: category.id, payload: { endValue: parseFloat(e.target.value) || 0 } })
                }
                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                step={1}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Profile Type</label>
              <select
                value={config.profileSource}
                onChange={(e) => handleProfileSourceChange(e.target.value as ProfileSource)}
                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              >
                {PROFILE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Tolerance (± {unit})</label>
              <input
                type="number"
                value={config.tolerance ?? 0}
                onChange={(e) =>
                  dispatch({ type: 'UPDATE_SOC', categoryId: category.id, payload: { tolerance: parseFloat(e.target.value) || 0 } })
                }
                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                step={0.5}
                min={0}
              />
            </div>
          </div>

          {config.profileSource === 'csv_import' && (
            <CsvUpload
              onImport={(points) =>
                dispatch({ type: 'UPDATE_SOC', categoryId: category.id, payload: { points } })
              }
              durationSeconds={durationSec}
            />
          )}

          {config.points && config.points.length > 0 && (
            <div className="text-xs text-gray-500 bg-gray-50 rounded p-2">
              {config.points.length} profile points defined
            </div>
          )}
        </>
      )}
    </div>
  );
}
