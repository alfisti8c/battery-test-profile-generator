import { useTestProfile } from '../../context/TestProfileContext.tsx';
import type { TestCategoryConfig } from '../../types/testProfile.ts';

interface Props {
  category: TestCategoryConfig;
}

export default function TimingConfig({ category }: Props) {
  const { dispatch } = useTestProfile();
  const timing = category.timing;

  return (
    <div className="space-y-3">
      <h4 className="text-sm font-medium text-gray-700">Timing</h4>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Duration (min)</label>
          <input
            type="number"
            value={timing.estimatedDurationMinutes}
            onChange={(e) =>
              dispatch({
                type: 'UPDATE_TIMING',
                categoryId: category.id,
                payload: { estimatedDurationMinutes: Math.max(1, parseFloat(e.target.value) || 1) },
              })
            }
            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            min={1}
            step={1}
          />
        </div>
        <div className="flex items-end pb-1">
          <label className="flex items-center gap-2 text-xs text-gray-600">
            <input
              type="checkbox"
              checked={timing.isTimingCritical}
              onChange={(e) =>
                dispatch({
                  type: 'UPDATE_TIMING',
                  categoryId: category.id,
                  payload: { isTimingCritical: e.target.checked },
                })
              }
              className="rounded border-gray-300"
            />
            Timing-critical step
          </label>
        </div>
      </div>

      <div>
        <label className="block text-xs text-gray-500 mb-1">End Condition</label>
        <textarea
          value={timing.endConditionText ?? ''}
          onChange={(e) =>
            dispatch({
              type: 'UPDATE_TIMING',
              categoryId: category.id,
              payload: { endConditionText: e.target.value || undefined },
            })
          }
          className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500 resize-none"
          rows={2}
          placeholder="e.g. until max. & min batt. temp are within 2 degC of each other"
        />
        <p className="text-xs text-gray-400 mt-1">
          Examples: &quot;When fluid inlet temp. reaches 45 °C&quot;, &quot;Until all cells within 5 mV&quot;, &quot;When SOC &lt; 5%&quot;
        </p>
      </div>

      {timing.isTimingCritical && (
        <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded p-2">
          This step has timing-critical requirements. Duration must be strictly adhered to during test execution.
        </div>
      )}
    </div>
  );
}
