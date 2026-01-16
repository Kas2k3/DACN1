'use client';

import { useState } from 'react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Fixed Header */}
      <Header />

      <div className="flex flex-1 overflow-hidden">
        {/* Collapsible Sidebar */}
        {sidebarOpen && (
          <aside className="w-64 bg-white border-r overflow-y-auto flex-shrink-0">
            <Sidebar />
          </aside>
        )}

        {/* Toggle Button */}
        <Button
          variant="ghost"
          size="icon"
          className="fixed left-2 top-20 z-10 bg-white shadow-md"
          onClick={() => setSidebarOpen(!sidebarOpen)}
        >
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </Button>

        {/* Main Content */}
        <main className={`flex-1 overflow-y-auto transition-all ${sidebarOpen ? 'ml-0' : 'ml-0'}`}>
          {children}
        </main>
      </div>
    </div>
  );
}
