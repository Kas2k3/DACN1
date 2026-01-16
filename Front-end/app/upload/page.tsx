'use client';

import { Header } from '@/components/layout/Header';
import { UploadForm } from '@/components/upload/UploadForm';

export default function UploadPage() {
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Header />
      
      <main className="flex-1 container mx-auto px-4 py-8">
        <UploadForm />
      </main>
    </div>
  );
}
