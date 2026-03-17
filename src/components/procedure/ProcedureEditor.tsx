import { useMemo } from 'react';
import { marked } from 'marked';

interface Props {
  value: string;
  onChange: (value: string) => void;
}

export default function ProcedureEditor({ value, onChange }: Props) {
  const htmlContent = useMemo(() => {
    if (!value) return '';
    return marked(value) as string;
  }, [value]);

  if (!value) {
    return (
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-8 text-center text-gray-400 text-sm">
        Click "Generate Test Procedure" to create the procedure document from your test profile.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div>
        <div className="flex items-center justify-between mb-1">
          <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wide">Editor (Markdown)</h4>
          <span className="text-xs text-gray-400">{value.length} chars</span>
        </div>
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full h-[500px] px-3 py-2 text-sm font-mono border border-gray-300 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500 resize-y bg-white"
          spellCheck={false}
        />
      </div>
      <div>
        <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Preview</h4>
        <div
          className="procedure-preview h-[500px] overflow-y-auto px-4 py-3 border border-gray-300 rounded-lg bg-white text-sm"
          dangerouslySetInnerHTML={{ __html: htmlContent }}
        />
      </div>
    </div>
  );
}
