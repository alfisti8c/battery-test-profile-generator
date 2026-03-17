import { useState, useCallback } from 'react';
import { TestProfileProvider } from './context/TestProfileContext.tsx';
import AppLayout from './components/layout/AppLayout.tsx';
import TestProfilePlot from './components/plot/TestProfilePlot.tsx';
import CategoryAccordion from './components/config/CategoryAccordion.tsx';
import GlobalSettings from './components/config/GlobalSettings.tsx';
import GenerateButton from './components/procedure/GenerateButton.tsx';
import ProcedureEditor from './components/procedure/ProcedureEditor.tsx';
import ExportControls from './components/procedure/ExportControls.tsx';
import VersionPanel from './components/version/VersionPanel.tsx';
import { useTestProfile } from './context/TestProfileContext.tsx';

function AppContent() {
  const { profile } = useTestProfile();
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [procedureText, setProcedureText] = useState('');

  const handleSelectCategory = useCallback((id: string | null) => {
    setSelectedCategoryId(id);
  }, []);

  return (
    <AppLayout>
      <GlobalSettings />

      <div className="flex gap-4 flex-col lg:flex-row">
        <aside className="w-full lg:w-80 xl:w-96 shrink-0">
          <CategoryAccordion
            selectedCategoryId={selectedCategoryId}
            onSelectCategory={handleSelectCategory}
          />
        </aside>
        <section className="min-w-0 flex-1">
          <TestProfilePlot
            selectedCategoryId={selectedCategoryId}
            onSelectCategory={handleSelectCategory}
          />
        </section>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <GenerateButton onGenerated={setProcedureText} />
          <ExportControls procedureText={procedureText} profileName={profile.name} />
        </div>
        <ProcedureEditor value={procedureText} onChange={setProcedureText} />
      </div>

      <VersionPanel
        procedureText={procedureText}
        onLoadVersion={setProcedureText}
      />
    </AppLayout>
  );
}

export default function App() {
  return (
    <TestProfileProvider>
      <AppContent />
    </TestProfileProvider>
  );
}
