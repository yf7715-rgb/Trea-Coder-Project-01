'use client';

import { useEffect, useState } from 'react';
import { Calendar, Plus, RefreshCw, Users } from 'lucide-react';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Modal } from '@/components/Modal';

interface Activity {
  id: number;
  title: string;
  description?: string;
  activity_date?: string;
  location?: string;
  max_participants?: number;
  current_participants: number;
  status: string;
  cover_url?: string;
}

export default function ActivitiesPage() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    activity_date: '',
    location: '',
    max_participants: 50,
    status: 'upcoming',
  });

  const loadActivities = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/activities');
      const data = await res.json();
      if (data.success) {
        setActivities(data.data.activities);
      } else {
        setError(data.error);
      }
    } catch (e) {
      setError('加载活动失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActivities();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (data.success) {
        setShowModal(false);
        setFormData({
          title: '',
          description: '',
          activity_date: '',
          location: '',
          max_participants: 50,
          status: 'upcoming',
        });
        loadActivities();
      } else {
        alert(data.error);
      }
    } catch (e) {
      alert('创建活动失败');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'upcoming':
        return <span className="badge badge-info">即将开始</span>;
      case 'ongoing':
        return <span className="badge badge-success">进行中</span>;
      case 'completed':
        return <span className="badge badge-gray">已结束</span>;
      case 'cancelled':
        return <span className="badge badge-danger">已取消</span>;
      default:
        return <span className="badge badge-gray">{status}</span>;
    }
  };

  if (error && activities.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <ErrorState title="加载失败" description={error} retry={loadActivities} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">活动推荐</h1>
          <p className="text-gray-500">管理和推荐图书馆的各种活动</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn btn-primary flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          新增活动
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      ) : activities.length === 0 ? (
        <EmptyState
          title="暂无活动"
          description="还没有任何活动，点击上方按钮创建第一个活动"
          icon={Calendar}
          action={
            <button
              onClick={() => setShowModal(true)}
              className="btn btn-primary"
            >
              创建活动
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {activities.map((activity) => (
            <div key={activity.id} className="card group">
              <div className="h-40 bg-gray-100 rounded-lg mb-4 overflow-hidden">
                {activity.cover_url ? (
                  <img
                    src={activity.cover_url}
                    alt={activity.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-blue-100">
                    <Calendar className="w-12 h-12 text-blue-600" />
                  </div>
                )}
              </div>
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-semibold text-gray-900">{activity.title}</h3>
                {getStatusBadge(activity.status)}
              </div>
              {activity.description && (
                <p className="text-sm text-gray-500 mb-4 line-clamp-2">
                  {activity.description}
                </p>
              )}
              <div className="space-y-2 text-sm text-gray-500">
                {activity.activity_date && (
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    {activity.activity_date}
                  </div>
                )}
                {activity.location && (
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    {activity.location}
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span>
                    报名: {activity.current_participants}
                    {activity.max_participants && ` / ${activity.max_participants}`}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="新增活动"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">活动名称 *</label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="input"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">活动描述</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="input min-h-[100px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">活动时间</label>
              <input
                type="datetime-local"
                value={formData.activity_date}
                onChange={(e) => setFormData({ ...formData, activity_date: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">活动地点</label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="input"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">最大人数</label>
              <input
                type="number"
                min="1"
                value={formData.max_participants}
                onChange={(e) => setFormData({ ...formData, max_participants: parseInt(e.target.value) })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">状态</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="input"
              >
                <option value="upcoming">即将开始</option>
                <option value="ongoing">进行中</option>
                <option value="completed">已结束</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="btn btn-secondary flex-1"
            >
              取消
            </button>
            <button type="submit" className="btn btn-primary flex-1">
              创建活动
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
