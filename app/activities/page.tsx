'use client';

import { useEffect, useState } from 'react';
import { Calendar, Plus, RefreshCw, Users, Eye, Edit, MapPin, Clock, CheckCircle, XCircle, UserPlus } from 'lucide-react';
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
  created_at?: string;
}

interface Participant {
  id: number;
  reader_id: number;
  reader_name?: string;
  registered_at: string;
  status: string;
}

interface Reader {
  id: number;
  name: string;
  card_number: string;
}

export default function ActivitiesPage() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [readers, setReaders] = useState<Reader[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [selectedReader, setSelectedReader] = useState<string>('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    activity_date: '',
    location: '',
    max_participants: 50,
    status: 'upcoming',
    cover_url: '',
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

  const loadReaders = async () => {
    try {
      const res = await fetch('/api/readers');
      const data = await res.json();
      if (data.success) {
        setReaders(data.data.readers);
      }
    } catch (e) {
      console.error('加载读者列表失败');
    }
  };

  const loadParticipants = async (activityId: number) => {
    try {
      const res = await fetch(`/api/activities/${activityId}/participants`);
      const data = await res.json();
      if (data.success) {
        setParticipants(data.data);
      }
    } catch (e) {
      console.error('加载参与者列表失败');
    }
  };

  useEffect(() => {
    loadActivities();
    loadReaders();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingActivity ? `/api/activities/${editingActivity.id}` : '/api/activities';
      const method = editingActivity ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (data.success) {
        setShowModal(false);
        setEditingActivity(null);
        resetForm();
        loadActivities();
      } else {
        alert(data.error);
      }
    } catch (e) {
      alert('保存活动失败');
    }
  };

  const handleEdit = (activity: Activity) => {
    setEditingActivity(activity);
    setFormData({
      title: activity.title,
      description: activity.description || '',
      activity_date: activity.activity_date || '',
      location: activity.location || '',
      max_participants: activity.max_participants || 50,
      status: activity.status,
      cover_url: activity.cover_url || '',
    });
    setShowModal(true);
  };

  const handleView = async (activity: Activity) => {
    setSelectedActivity(activity);
    await loadParticipants(activity.id);
    setShowDetailModal(true);
  };

  const handleRegister = (activity: Activity) => {
    setSelectedActivity(activity);
    setSelectedReader('');
    setShowRegisterModal(true);
  };

  const handleSubmitRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedActivity || !selectedReader) return;

    try {
      const res = await fetch(`/api/activities/${selectedActivity.id}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ readerId: parseInt(selectedReader) }),
      });
      const data = await res.json();
      if (data.success) {
        setShowRegisterModal(false);
        await loadParticipants(selectedActivity.id);
        loadActivities();
      } else {
        alert(data.error);
      }
    } catch (e) {
      alert('报名失败');
    }
  };

  const handleCancelRegistration = async (participantId: number) => {
    if (!selectedActivity || !confirm('确认取消该读者的报名？')) return;

    try {
      const res = await fetch(`/api/activities/${selectedActivity.id}/register/${participantId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        await loadParticipants(selectedActivity.id);
        loadActivities();
      } else {
        alert(data.error);
      }
    } catch (e) {
      alert('取消报名失败');
    }
  };

  const handleStatusChange = async (activityId: number, status: string) => {
    try {
      const res = await fetch(`/api/activities/${activityId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (data.success) {
        loadActivities();
        if (selectedActivity && selectedActivity.id === activityId) {
          setSelectedActivity({ ...selectedActivity, status });
        }
      } else {
        alert(data.error);
      }
    } catch (e) {
      alert('状态更新失败');
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      activity_date: '',
      location: '',
      max_participants: 50,
      status: 'upcoming',
      cover_url: '',
    });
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

  const getRemainingSlots = (activity: Activity) => {
    if (!activity.max_participants) return '不限';
    return activity.max_participants - activity.current_participants;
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
          onClick={() => {
            setEditingActivity(null);
            resetForm();
            setShowModal(true);
          }}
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
              onClick={() => {
                setEditingActivity(null);
                resetForm();
                setShowModal(true);
              }}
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
                    <Clock className="w-4 h-4" />
                    {activity.activity_date}
                  </div>
                )}
                {activity.location && (
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    {activity.location}
                  </div>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                  <div className="flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    <span>
                      {activity.current_participants}
                      {activity.max_participants && ` / ${activity.max_participants}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleView(activity)}
                      className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="查看详情"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleEdit(activity)}
                      className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                      title="编辑活动"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingActivity(null);
        }}
        title={editingActivity ? '编辑活动' : '新增活动'}
        size="lg"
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
            <label className="block text-sm font-medium text-gray-700 mb-1">封面图片 URL</label>
            <input
              type="url"
              value={formData.cover_url}
              onChange={(e) => setFormData({ ...formData, cover_url: e.target.value })}
              className="input"
              placeholder="https://..."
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
                <option value="cancelled">已取消</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                setShowModal(false);
                setEditingActivity(null);
              }}
              className="btn btn-secondary flex-1"
            >
              取消
            </button>
            <button type="submit" className="btn btn-primary flex-1">
              {editingActivity ? '保存修改' : '创建活动'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={showDetailModal}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedActivity(null);
        }}
        title="活动详情"
        size="lg"
      >
        {selectedActivity && (
          <div className="space-y-6">
            <div className="h-48 bg-gray-100 rounded-lg overflow-hidden">
              {selectedActivity.cover_url ? (
                <img
                  src={selectedActivity.cover_url}
                  alt={selectedActivity.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-blue-100">
                  <Calendar className="w-16 h-16 text-blue-600" />
                </div>
              )}
            </div>

            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{selectedActivity.title}</h3>
                {getStatusBadge(selectedActivity.status)}
              </div>
              <div className="flex gap-2">
                {selectedActivity.status === 'upcoming' && (
                  <button
                    onClick={() => handleStatusChange(selectedActivity.id, 'ongoing')}
                    className="btn btn-success flex items-center gap-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    开始活动
                  </button>
                )}
                {selectedActivity.status === 'ongoing' && (
                  <button
                    onClick={() => handleStatusChange(selectedActivity.id, 'completed')}
                    className="btn btn-success flex items-center gap-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    结束活动
                  </button>
                )}
                {selectedActivity.status === 'upcoming' && (
                  <button
                    onClick={() => handleStatusChange(selectedActivity.id, 'cancelled')}
                    className="btn btn-danger flex items-center gap-2"
                  >
                    <XCircle className="w-4 h-4" />
                    取消活动
                  </button>
                )}
              </div>
            </div>

            {selectedActivity.description && (
              <div>
                <label className="text-sm text-gray-500 block mb-2">活动描述</label>
                <p className="text-gray-700">{selectedActivity.description}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              {selectedActivity.activity_date && (
                <div>
                  <label className="text-sm text-gray-500">活动时间</label>
                  <div className="flex items-center gap-2 mt-1">
                    <Clock className="w-4 h-4 text-gray-400" />
                    <span className="font-medium text-gray-900">{selectedActivity.activity_date}</span>
                  </div>
                </div>
              )}
              {selectedActivity.location && (
                <div>
                  <label className="text-sm text-gray-500">活动地点</label>
                  <div className="flex items-center gap-2 mt-1">
                    <MapPin className="w-4 h-4 text-gray-400" />
                    <span className="font-medium text-gray-900">{selectedActivity.location}</span>
                  </div>
                </div>
              )}
              <div>
                <label className="text-sm text-gray-500">当前报名</label>
                <div className="flex items-center gap-2 mt-1">
                  <Users className="w-4 h-4 text-gray-400" />
                  <span className="font-medium text-gray-900">
                    {selectedActivity.current_participants} 人
                  </span>
                </div>
              </div>
              <div>
                <label className="text-sm text-gray-500">剩余名额</label>
                <div className="flex items-center gap-2 mt-1">
                  <UserPlus className="w-4 h-4 text-gray-400" />
                  <span className="font-medium text-gray-900">{getRemainingSlots(selectedActivity)}</span>
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm text-gray-500 font-medium">报名列表</label>
                {selectedActivity.status === 'upcoming' && (
                  <button
                    onClick={() => handleRegister(selectedActivity)}
                    className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1"
                  >
                    <UserPlus className="w-4 h-4" />
                    添加报名
                  </button>
                )}
              </div>
              {participants.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4 bg-gray-50 rounded-lg">
                  暂无报名者
                </p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {participants.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                          <Users className="w-4 h-4 text-blue-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{p.reader_name || '未知读者'}</p>
                          <p className="text-xs text-gray-500">报名时间: {p.registered_at}</p>
                        </div>
                      </div>
                      {selectedActivity.status === 'upcoming' && (
                        <button
                          onClick={() => handleCancelRegistration(p.id)}
                          className="text-sm text-red-600 hover:text-red-800"
                        >
                          取消报名
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
              <button
                onClick={() => {
                  setShowDetailModal(false);
                  handleEdit(selectedActivity);
                }}
                className="btn btn-primary flex items-center gap-2"
              >
                <Edit className="w-4 h-4" />
                编辑活动
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={showRegisterModal}
        onClose={() => {
          setShowRegisterModal(false);
          setSelectedActivity(null);
        }}
        title="添加报名"
        size="sm"
      >
        <form onSubmit={handleSubmitRegister} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">选择读者 *</label>
            <select
              required
              value={selectedReader}
              onChange={(e) => setSelectedReader(e.target.value)}
              className="input"
            >
              <option value="">请选择读者</option>
              {readers.map((reader) => (
                <option key={reader.id} value={reader.id}>
                  {reader.name} ({reader.card_number})
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowRegisterModal(false);
                setSelectedActivity(null);
              }}
              className="btn btn-secondary flex-1"
            >
              取消
            </button>
            <button type="submit" className="btn btn-primary flex-1">
              确认报名
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
