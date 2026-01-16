'use client';

import Link from 'next/link';
import { Video, Upload, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function Header() {
  return (
    <header className="bg-white border-b sticky top-0 z-50 shadow-sm">
      <div className="px-4 py-3 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 flex-shrink-0">
          <Video className="w-8 h-8 text-blue-600" />
          <span className="text-xl font-bold text-gray-900">Video RAG</span>
        </Link>

        {/* Search Bar */}
        <div className="flex-1 max-w-2xl">
          <div className="relative">
            <Input
              placeholder="Tìm kiếm video..."
              className="pl-4 pr-10"
            />
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-0 top-0"
            >
              <Search className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Upload Button */}
        <Link href="/upload">
          <Button className="gap-2">
            <Upload className="w-4 h-4" />
            <span className="hidden sm:inline">Upload</span>
          </Button>
        </Link>
      </div>
    </header>
  );
}
