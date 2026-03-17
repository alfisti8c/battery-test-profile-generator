import { useTestProfile } from '../../context/TestProfileContext.tsx';

export default function GlobalSettings() {
  const { profile, dispatch } = useTestProfile();

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
      <h3 className="text-sm font-semibold text-gray-800 mb-3">Global Settings</h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Electrical Mode</label>
          <select
            value={profile.electricalMode}
            onChange={(e) =>
              dispatch({ type: 'SET_ELECTRICAL_MODE', payload: e.target.value as 'power' | 'current' })
            }
            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="power">Power (kW)</option>
            <option value="current">Current (A)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs text-gray-500 mb-1">Repeat Cycles</label>
          <input
            type="number"
            value={profile.repeatCycleCount}
            onChange={(e) =>
              dispatch({ type: 'SET_REPEAT_COUNT', payload: parseInt(e.target.value) || 1 })
            }
            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            min={1}
            max={1000}
          />
          {profile.repeatCycleCount > 1 && (
            <p className="text-xs text-gray-400 mt-1">
              Full procedure repeats {profile.repeatCycleCount} times
            </p>
          )}
        </div>
      </div>

      <div className="mt-3">
        <label className="block text-xs text-gray-500 mb-1">Test Description</label>
        <textarea
          value={profile.description}
          onChange={(e) => dispatch({ type: 'SET_DESCRIPTION', payload: e.target.value })}
          className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500 resize-none"
          rows={2}
          placeholder="Optional description of this test profile..."
        />
      </div>
    </div>
  );
}
