import { useTestProfile } from '../../context/TestProfileContext.tsx';

export default function AppHeader() {
  const { profile, dispatch } = useTestProfile();

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between gap-4">
      <div className="flex items-center gap-4 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h1 className="text-lg font-semibold text-gray-900 whitespace-nowrap">
            Battery Test Profile Generator
          </h1>
        </div>
        <div className="h-6 w-px bg-gray-300 shrink-0" />
        <input
          type="text"
          value={profile.name}
          onChange={(e) => dispatch({ type: 'SET_NAME', payload: e.target.value })}
          className="text-sm text-gray-700 bg-transparent border-b border-transparent hover:border-gray-300 focus:border-blue-500 focus:outline-none py-0.5 px-1 min-w-0 flex-1 max-w-md"
          placeholder="Profile name..."
        />
      </div>
      <div className="flex items-center gap-3 text-xs text-gray-500 shrink-0">
        <span>v{profile.version}</span>
        <span>{new Date(profile.updatedAt).toLocaleString()}</span>
      </div>
    </header>
  );
}
