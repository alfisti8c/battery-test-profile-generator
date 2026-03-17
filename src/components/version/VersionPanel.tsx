import { useState, useEffect, useCallback } from 'react';
import { useTestProfile } from '../../context/TestProfileContext.tsx';
import { getAllVersions, saveVersion, deleteVersion } from '../../services/versionService.ts';
import type { TestProcedureVersion } from '../../types/testProfile.ts';

interface Props {
  procedureText: string;
  onLoadVersion: (text: string) => void;
}

export default function VersionPanel({ procedureText, onLoadVersion }: Props) {
  const { profile, dispatch } = useTestProfile();
  const [versions, setVersions] = useState<TestProcedureVersion[]>([]);
  const [notes, setNotes] = useState('');
  const [expanded, setExpanded] = useState(false);

  const refreshVersions = useCallback(() => {
    setVersions(getAllVersions());
  }, []);

  useEffect(() => {
    refreshVersions();
  }, [refreshVersions]);

  const handleSave = () => {
    if (!procedureText) {
      alert('Generate a procedure first before saving a version.');
      return;
    }
    saveVersion(profile, procedureText, notes || undefined);
    setNotes('');
    refreshVersions();
  };

  const handleLoad = (version: TestProcedureVersion) => {
    dispatch({ type: 'SET_PROFILE', payload: version.profileSnapshot });
    onLoadVersion(version.procedureText);
  };

  const handleDelete = (id: string) => {
    if (confirm('Delete this version?')) {
      deleteVersion(id);
      refreshVersions();
    }
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-gray-800">Version History</h3>
          <span className="text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
            {versions.length} saved
          </span>
        </div>
        <svg
          className={`w-4 h-4 text-gray-400 transition-transform ${expanded ? 'rotate-180' : ''}`}
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {expanded && (
        <div className="border-t border-gray-100 p-4 space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="flex-1 px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Version notes (optional)..."
            />
            <button
              onClick={handleSave}
              className="px-4 py-1.5 text-sm font-medium bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
            >
              Save Version
            </button>
          </div>

          {versions.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-2">No saved versions yet.</p>
          ) : (
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {versions.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between bg-gray-50 rounded px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-medium text-gray-700">v{v.versionNumber}</span>
                    <span className="text-gray-400 ml-2">
                      {new Date(v.createdAt).toLocaleString()}
                    </span>
                    {v.notes && (
                      <span className="text-gray-500 ml-2 italic">– {v.notes}</span>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => handleLoad(v)}
                      className="px-2 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
                    >
                      Load
                    </button>
                    <button
                      onClick={() => handleDelete(v.id)}
                      className="px-2 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
