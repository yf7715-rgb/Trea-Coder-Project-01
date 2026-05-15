'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, Users, BookCopy, Clock, AlertTriangle, Calendar, Tag, ListTodo, AlertCircle } from 'lucide-react';

const navItems = [
  { path: '/', label: '首页', icon: BookOpen },
  { path: '/books', label: '图书管理', icon: BookCopy },
  { path: '/readers', label: '读者管理', icon: Users },
  { path: '/borrow', label: '借阅管理', icon: Clock },
  { path: '/reservations', label: '预约排队', icon: ListTodo },
  { path: '/overdue', label: '逾期处理', icon: AlertTriangle },
  { path: '/damage', label: '损坏赔付', icon: AlertCircle },
  { path: '/activities', label: '活动推荐', icon: Calendar },
  { path: '/tags', label: '读者标签', icon: Tag },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <nav className="fixed top-0 left-0 right-0 bg-white border-b border-gray-200 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center">
          <div className="flex items-center gap-3 mr-8">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <span className="font-bold text-lg text-gray-900">社区图书馆</span>
          </div>
          <div className="flex items-center gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.path;
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}
