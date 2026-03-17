import type { ReactNode } from 'react';
import AppHeader from './AppHeader.tsx';

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <AppHeader />
      <main className="flex-1 overflow-auto">
        <div className="max-w-[1600px] mx-auto px-4 py-4 flex flex-col gap-4">
          {children}
        </div>
      </main>
    </div>
  );
}
