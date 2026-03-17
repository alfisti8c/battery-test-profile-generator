import { useState } from 'react';
import { useTestProfile } from '../../context/TestProfileContext.tsx';
import ElectricalConfig from './ElectricalConfig.tsx';
import SocConfig from './SocConfig.tsx';
import EnvironmentConfig from './EnvironmentConfig.tsx';
import TimingConfig from './TimingConfig.tsx';

interface Props {
  categoryId: string;
}

type Tab = 'electrical' | 'soc' | 'environment' | 'timing';

const TABS: { key: Tab; label: string }[] = [
  { key: 'electrical', label: 'Electrical' },
  { key: 'soc', label: 'SOC' },
  { key: 'environment', label: 'Environment' },
  { key: 'timing', label: 'Timing' },
];

export default function CategoryPanel({ categoryId }: Props) {
  const { profile, dispatch } = useTestProfile();
  const [activeTab, setActiveTab] = useState<Tab>('electrical');

  const category = profile.categories.find((c) => c.id === categoryId);
  if (!category) return null;

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
      <div className="border-b border-gray-200 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-semibold text-gray-800">{category.displayName}</h3>
          <label className="flex items-center gap-1.5 text-xs text-gray-500">
            <input
              type="checkbox"
              checked={category.enabled}
              onChange={(e) =>
                dispatch({ type: 'SET_CATEGORY_ENABLED', categoryId: category.id, enabled: e.target.checked })
              }
              className="rounded border-gray-300"
            />
            Enabled
          </label>
        </div>
        <span className="text-xs text-gray-400">
          {category.timing.estimatedDurationMinutes} min
        </span>
      </div>

      {category.enabled && (
        <>
          <div className="flex border-b border-gray-100 px-4">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
                  activeTab === tab.key
                    ? 'border-blue-500 text-blue-700'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-4">
            {activeTab === 'electrical' && <ElectricalConfig category={category} />}
            {activeTab === 'soc' && <SocConfig category={category} />}
            {activeTab === 'environment' && <EnvironmentConfig category={category} />}
            {activeTab === 'timing' && <TimingConfig category={category} />}
          </div>
        </>
      )}
    </div>
  );
}
