'use client';

import { useEffect, useState } from 'react';
import { BookOpen, Users, BookCopy, AlertTriangle, Clock, RefreshCw } from 'lucide-react';
import { StatsCard } from '@/components/StatsCard';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';

interface Stats {
  bookCount: number;
  readerCount: number;
  borrowedCount: number;
  overdueCount: number;
  reservationCount: number;
}

export default function Home() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/stats');
      const data = await res.json();
      if (data.success) {
        setStats(data.data);
      } else {
        setError(data.error);
      }
    } catch (e) {
      setError('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const initDatabase = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/init', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setInitialized(true);
        await loadStats();
      } else {
        setError(data.error);
      }
    } catch (e) {
      setError('初始化数据库失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  if (error && !stats) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <ErrorState
          title="系统未初始化"
          description="请先初始化数据库并导入示例数据"
          retry={initDatabase}
        />
      </div>
    );
  }

  if (loading && !stats) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <EmptyState
          title="欢迎使用社区图书馆管理系统"
          description="点击下方按钮初始化数据库并导入示例数据"
          action={
            <button onClick={initDatabase} className="btn btn-primary">
              初始化系统
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">仪表盘</h1>
        <p className="text-gray-500">欢迎使用社区图书馆管理系统</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
        <StatsCard
          title="图书总数"
          value={stats.bookCount}
          icon={BookOpen}
          color="blue"
        />
        <StatsCard
          title="读者总数"
          value={stats.readerCount}
          icon={Users}
          color="green"
        />
        <StatsCard
          title="当前借阅"
          value={stats.borrowedCount}
          icon={BookCopy}
          color="blue"
        />
        <StatsCard
          title="逾期图书"
          value={stats.overdueCount}
          icon={AlertTriangle}
          color="red"
        />
        <StatsCard
          title="预约排队"
          value={stats.reservationCount}
          icon={Clock}
          color="yellow"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">快捷操作</h2>
          <div className="grid grid-cols-2 gap-4">
            <button className="flex flex-col items-center p-4 bg-blue-50 rounded-xl hover:bg-blue-100 transition-colors">
              <BookCopy className="w-8 h-8 text-blue-600 mb-2" />
              <span className="text-sm font-medium text-blue-900">借阅图书</span>
            </button>
            <button className="flex flex-col items-center p-4 bg-green-50 rounded-xl hover:bg-green-100 transition-colors">
              <RefreshCw className="w-8 h-8 text-green-600 mb-2" />
              <span className="text-sm font-medium text-green-900">归还图书</span>
            </button>
            <button className="flex flex-col items-center p-4 bg-yellow-50 rounded-xl hover:bg-yellow-100 transition-colors">
              <Users className="w-8 h-8 text-yellow-600 mb-2" />
              <span className="text-sm font-medium text-yellow-900">新增读者</span>
            </button>
            <button className="flex flex-col items-center p-4 bg-red-50 rounded-xl hover:bg-red-100 transition-colors">
              <AlertTriangle className="w-8 h-8 text-red-600 mb-2" />
              <span className="text-sm font-medium text-red-900">逾期提醒</span>
            </button>
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold mb-4">系统状态</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">数据库状态</span>
              <span className="badge badge-success">正常运行</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">最后同步</span>
              <span className="text-sm text-gray-500">{new Date().toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">示例数据</span>
              <span className="badge badge-success">已导入</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
