import { exportAsMarkdown, exportAsHtml, exportAsPlainText, exportAsWord, exportAsYaml } from '../../services/exportService.ts';
import { useTestProfile } from '../../context/TestProfileContext.tsx';

interface Props {
  procedureText: string;
  profileName: string;
}

export default function ExportControls({ procedureText, profileName }: Props) {
  const { profile } = useTestProfile();
  if (!procedureText) return null;

  const safeName = profileName.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-gray-500 mr-1">Export:</span>
      <button
        onClick={() => exportAsMarkdown(procedureText, `${safeName}.md`)}
        className="px-3 py-1.5 text-xs font-medium bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
      >
        Markdown
      </button>
      <button
        onClick={() => exportAsHtml(procedureText, `${safeName}.html`)}
        className="px-3 py-1.5 text-xs font-medium bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
      >
        HTML
      </button>
      <button
        onClick={() => exportAsPlainText(procedureText, `${safeName}.txt`)}
        className="px-3 py-1.5 text-xs font-medium bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
      >
        Plain Text
      </button>
      <button
        onClick={() => exportAsYaml(profile, `${safeName}.yaml`)}
        className="px-3 py-1.5 text-xs font-medium bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
      >
        YAML (ESD)
      </button>
      <button
        onClick={() => exportAsWord(procedureText, `${safeName}.docx`)}
        className="px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
      >
        Word (.docx)
      </button>
    </div>
  );
}
