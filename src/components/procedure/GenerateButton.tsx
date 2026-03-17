import { useState } from 'react';
import { useTestProfile } from '../../context/TestProfileContext.tsx';
import { generateTestProcedureFromProfile } from '../../services/procedureGenerator.ts';

interface Props {
  onGenerated: (text: string) => void;
}

export default function GenerateButton({ onGenerated }: Props) {
  const { profile } = useTestProfile();
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const text = await generateTestProcedureFromProfile(profile);
      onGenerated(text);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleGenerate}
      disabled={loading}
      className={`
        px-5 py-2.5 rounded-lg text-sm font-medium transition-all
        ${loading
          ? 'bg-gray-400 text-white cursor-wait'
          : 'bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800 shadow-sm hover:shadow'}
      `}
    >
      {loading ? (
        <span className="flex items-center gap-2">
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Generating...
        </span>
      ) : (
        'Generate Test Procedure'
      )}
    </button>
  );
}
