import { useState, useRef, useCallback } from 'react';
import { useTestProfile } from '../../context/TestProfileContext.tsx';
import ElectricalConfig from './ElectricalConfig.tsx';
import EnvironmentConfig from './EnvironmentConfig.tsx';
import TimingConfig from './TimingConfig.tsx';

type Tab = 'electrical' | 'environment' | 'timing';

const TABS: { key: Tab; label: string }[] = [
  { key: 'electrical', label: 'Electrical' },
  { key: 'environment', label: 'Environment' },
  { key: 'timing', label: 'Timing' },
];

const STEP_COLORS = [
  'border-l-blue-500',
  'border-l-rose-500',
  'border-l-amber-500',
  'border-l-emerald-500',
  'border-l-violet-500',
  'border-l-cyan-500',
];

interface Props {
  onSelectCategory: (id: string | null) => void;
  selectedCategoryId: string | null;
}

export default function CategoryAccordion({ onSelectCategory, selectedCategoryId }: Props) {
  const { profile, dispatch } = useTestProfile();
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [activeTabs, setActiveTabs] = useState<Record<string, Tab>>({});
  const [editingNameId, setEditingNameId] = useState<string | null>(null);
  const dragItem = useRef<string | null>(null);
  const dragOverItem = useRef<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        if (selectedCategoryId === id) onSelectCategory(null);
      } else {
        next.add(id);
        onSelectCategory(id);
      }
      return next;
    });
  }, [selectedCategoryId, onSelectCategory]);

  const setActiveTab = useCallback((categoryId: string, tab: Tab) => {
    setActiveTabs((prev) => ({ ...prev, [categoryId]: tab }));
  }, []);

  const handleDragStart = useCallback((id: string) => {
    dragItem.current = id;
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, id: string) => {
    e.preventDefault();
    dragOverItem.current = id;
    setDragOverId(id);
  }, []);

  const handleDragLeave = useCallback(() => {
    setDragOverId(null);
  }, []);

  const handleDrop = useCallback(() => {
    setDragOverId(null);
    if (!dragItem.current || !dragOverItem.current || dragItem.current === dragOverItem.current) return;

    const ids = profile.categories.map((c) => c.id);
    const fromIndex = ids.indexOf(dragItem.current);
    const toIndex = ids.indexOf(dragOverItem.current);
    if (fromIndex === -1 || toIndex === -1) return;

    const reordered = [...ids];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);

    dispatch({ type: 'REORDER_CATEGORIES', payload: reordered });
    dragItem.current = null;
    dragOverItem.current = null;
  }, [profile.categories, dispatch]);

  const handleDragEnd = useCallback(() => {
    setDragOverId(null);
    dragItem.current = null;
    dragOverItem.current = null;
  }, []);

  return (
    <div className="space-y-0">
      {profile.categories.map((cat, idx) => {
        const isExpanded = expandedIds.has(cat.id);
        const isSelected = selectedCategoryId === cat.id;
        const isDragOver = dragOverId === cat.id;
        const rawTab = activeTabs[cat.id] ?? 'electrical';
        const activeTab: Tab = String(rawTab) === 'soc' ? 'electrical' : (rawTab as Tab);
        const colorClass = STEP_COLORS[idx % STEP_COLORS.length];

        return (
          <div
            key={cat.id}
            className={`
              border-l-4 ${colorClass} bg-white border border-gray-200 transition-all
              ${idx === 0 ? 'rounded-t-lg' : ''}
              ${idx === profile.categories.length - 1 ? 'rounded-b-lg' : ''}
              ${isDragOver ? 'ring-2 ring-blue-400 ring-offset-1' : ''}
              ${isSelected && isExpanded ? 'shadow-md' : 'shadow-sm'}
            `}
            onDragOver={(e) => handleDragOver(e, cat.id)}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {/* Header row */}
            <div
              className={`
                flex items-center gap-2 px-3 py-2.5 cursor-pointer select-none
                ${isExpanded ? 'border-b border-gray-100' : ''}
                hover:bg-gray-50 transition-colors
              `}
              onClick={() => toggleExpand(cat.id)}
            >
              {/* Drag handle */}
              <div
                draggable
                onDragStart={() => handleDragStart(cat.id)}
                onDragEnd={handleDragEnd}
                onClick={(e) => e.stopPropagation()}
                className="cursor-grab active:cursor-grabbing text-gray-300 hover:text-gray-500 p-0.5 -ml-1"
                title="Drag to reorder"
              >
                <svg className="w-4 h-4" viewBox="0 0 16 16" fill="currentColor">
                  <circle cx="5" cy="3" r="1.2" />
                  <circle cx="11" cy="3" r="1.2" />
                  <circle cx="5" cy="8" r="1.2" />
                  <circle cx="11" cy="8" r="1.2" />
                  <circle cx="5" cy="13" r="1.2" />
                  <circle cx="11" cy="13" r="1.2" />
                </svg>
              </div>

              {/* Step number */}
              <span className="text-xs font-bold text-gray-400 w-5 text-center shrink-0">
                {idx + 1}
              </span>

              {/* Title (editable when rename active) */}
              {editingNameId === cat.id ? (
                <input
                  type="text"
                  value={cat.displayName}
                  onChange={(e) =>
                    dispatch({ type: 'SET_CATEGORY_DISPLAY_NAME', categoryId: cat.id, payload: e.target.value })
                  }
                  onBlur={() => setEditingNameId(null)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setEditingNameId(null);
                    e.stopPropagation();
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className="flex-1 min-w-0 text-sm font-medium border border-blue-300 rounded px-1.5 py-0.5 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  autoFocus
                />
              ) : (
                <span className={`text-sm font-medium flex-1 ${cat.enabled ? 'text-gray-800' : 'text-gray-400'}`}>
                  {cat.displayName}
                </span>
              )}

              {/* Summary chips */}
              <span className="text-xs text-gray-400 tabular-nums">
                {cat.timing.estimatedDurationMinutes} min
              </span>

              <label
                className="flex items-center gap-1 text-xs text-gray-500 ml-1"
                onClick={(e) => e.stopPropagation()}
              >
                <input
                  type="checkbox"
                  checked={cat.enabled}
                  onChange={(e) =>
                    dispatch({ type: 'SET_CATEGORY_ENABLED', categoryId: cat.id, enabled: e.target.checked })
                  }
                  className="rounded border-gray-300 w-3.5 h-3.5"
                />
              </label>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setEditingNameId((prev) => (prev === cat.id ? null : cat.id));
                }}
                className="p-1 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded transition-colors shrink-0"
                title="Rename this step"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  dispatch({ type: 'DUPLICATE_CATEGORY', categoryId: cat.id });
                }}
                className="p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors shrink-0"
                title="Duplicate this step"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (profile.categories.length <= 1) return;
                  if (window.confirm(`Delete "${cat.displayName}"?`)) {
                    if (selectedCategoryId === cat.id) onSelectCategory(null);
                    dispatch({ type: 'DELETE_CATEGORY', categoryId: cat.id });
                  }
                }}
                disabled={profile.categories.length <= 1}
                className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors shrink-0 disabled:opacity-40 disabled:pointer-events-none"
                title={profile.categories.length <= 1 ? 'Keep at least one step' : 'Delete this step'}
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  <line x1="10" y1="11" x2="10" y2="17" />
                  <line x1="14" y1="11" x2="14" y2="17" />
                </svg>
              </button>

              {/* Chevron */}
              <svg
                className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                fill="none" stroke="currentColor" viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>

            {/* Collapsible body */}
            {isExpanded && cat.enabled && (
              <div>
                <div className="flex border-b border-gray-100 px-4 bg-gray-50/50">
                  {TABS.map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(cat.id, tab.key)}
                      className={`px-3 py-1.5 text-xs font-medium border-b-2 transition-colors ${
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
                  {activeTab === 'electrical' && <ElectricalConfig category={cat} />}
                  {activeTab === 'environment' && <EnvironmentConfig category={cat} />}
                  {activeTab === 'timing' && <TimingConfig category={cat} />}
                </div>
              </div>
            )}

            {isExpanded && !cat.enabled && (
              <div className="px-4 py-3 text-xs text-gray-400 italic">
                This category is disabled. Enable it to configure.
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
