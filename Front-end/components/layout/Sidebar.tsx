'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Video, Upload, Home, List } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Sidebar() {
  const pathname = usePathname();

  const navItems = [
    { name: 'Trang chủ', href: '/', icon: Home },
    { name: 'Videos', href: '/videos', icon: Video },
    { name: 'Upload', href: '/upload', icon: Upload },
  ];

  return (
    <div className="py-4">
      <nav className="space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition',
                isActive
                  ? 'bg-blue-50 text-blue-600 border-r-4 border-blue-600'
                  : 'text-gray-700 hover:bg-gray-100'
              )}
            >
              <Icon className="w-5 h-5" />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 px-4">
        <h3 className="text-xs font-semibold text-gray-500 uppercase mb-3">
          Danh sách phát
        </h3>
        <div className="space-y-2 text-sm text-gray-600">
          <div className="hover:text-gray-900 cursor-pointer">📚 AI Basics</div>
          <div className="hover:text-gray-900 cursor-pointer">🎓 Machine Learning</div>
          <div className="hover:text-gray-900 cursor-pointer">🚀 Advanced Topics</div>
        </div>
      </div>
    </div>
  );
}
