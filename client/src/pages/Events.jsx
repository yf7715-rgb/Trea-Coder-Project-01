import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { 
  Plus, 
  Search, 
  Filter, 
  MoreVertical,
  Eye,
  Edit,
  Trash2,
  Clock,
  MapPin,
  Users,
  RefreshCw
} from 'lucide-react';
import Layout from '../components/Layout/Layout';
import PageHeader from '../components/Layout/PageHeader';
import PageLoading from '../components/Layout/PageLoading';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import Pagination from '../components/ui/Pagination';
import Alert from '../components/ui/Alert';
import { eventApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { EVENT_TYPES, EVENT_STATUSES, EVENT_TYPE_COLORS } from '../lib/constants';

export default function Events() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState({
    search: '',
    type: '',
    status: '',
  });
  const [showFilters, setShowFilters] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [success, setSuccess] = useState('');

  const navigate = useNavigate();
  const { canManageEvents } = useAuth();

  useEffect(() => {
    loadEvents();
  }, [page, filters]);

  const loadEvents = async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (filters.search) params.search = filters.search;
      if (filters.type) params.type = filters.type;
      if (filters.status) params.status = filters.status;

      const result = await eventApi.list(params);
      setEvents(result.data.items);
      setTotalPages(result.data.totalPages);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    setActionLoading(true);
    try {
      await eventApi.delete(deleteConfirm.id);
      setSuccess(`活动"${deleteConfirm.title}"已删除`);
      setDeleteConfirm(null);
      loadEvents();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleStatusChange = async (eventId, newStatus) => {
    setActionLoading(true);
    try {
      await eventApi.updateStatus(eventId, newStatus);
      setSuccess('状态更新成功');
      loadEvents();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const clearFilters = () => {
    setFilters({ search: '', type: '', status: '' });
    setPage(1);
  };

  if (loading && !events.length) {
    return (
      <Layout>
        <PageLoading />
      </Layout>
    );
  }

  return (
    <Layout>
      <PageHeader
        title="活动管理"
        description="管理书店的所有活动，包括发布、编辑和状态更新"
        action={
          canManageEvents && (
            <Button onClick={() => navigate('/events/new')}>
              <Plus className="w-4 h-4" />
              新建活动
            </Button>
          )
        }
      />

      {success && <Alert variant="success" className="mb-4">{success}</Alert>}
      {error && <Alert variant="error" className="mb-4">{error}</Alert>}

      <Card className="mb-6">
        <div className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                <input
                  type="text"
                  placeholder="搜索活动名称..."
                  value={filters.search}
                  onChange={(e) => {
                    setFilters({ ...filters, search: e.target.value });
                    setPage(1);
                  }}
                  className="w-full pl-10 pr-4 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-stone-500"
                />
              </div>
            </div>
            <Button
              variant={showFilters ? 'primary' : 'secondary'}
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter className="w-4 h-4" />
              筛选
            </Button>
            <Button variant="ghost" onClick={loadEvents} disabled={loading}>
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              刷新
            </Button>
          </div>

          {showFilters && (
            <div className="mt-4 pt-4 border-t border-stone-100 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <Select
                label="活动类型"
                value={filters.type}
                onChange={(e) => {
                  setFilters({ ...filters, type: e.target.value });
                  setPage(1);
                }}
                options={[
                  { value: '', label: '全部类型' },
                  ...EVENT_TYPES,
                ]}
              />
              <Select
                label="活动状态"
                value={filters.status}
                onChange={(e) => {
                  setFilters({ ...filters, status: e.target.value });
                  setPage(1);
                }}
                options={[
                  { value: '', label: '全部状态' },
                  { value: 'draft', label: '草稿' },
                  { value: 'published', label: '已发布' },
                  { value: 'ongoing', label: '进行中' },
                  { value: 'ended', label: '已结束' },
                  { value: 'cancelled', label: '已取消' },
                ]}
              />
              <div className="flex items-end">
                <Button variant="ghost" onClick={clearFilters}>
                  清除筛选
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>

      {events.length === 0 ? (
        <Card>
          <EmptyState
            type="events"
            title="暂无活动"
            description={
              filters.search || filters.type || filters.status
                ? '没有符合条件的活动，请尝试调整筛选条件'
                : '还没有创建任何活动'
            }
            action={
              canManageEvents && (
                <Button onClick={() => navigate('/events/new')}>
                  <Plus className="w-4 h-4" />
                  创建第一个活动
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <>
          <div className="space-y-4">
            {events.map((event) => (
              <Card key={event.id} hover>
                <div className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-stone-900 cursor-pointer hover:text-stone-600"
                            onClick={() => navigate(`/events/${event.id}`)}>
                          {event.title}
                        </h3>
                        <Badge className={EVENT_TYPE_COLORS[event.type] || 'bg-gray-100 text-gray-800'}>
                          {event.type}
                        </Badge>
                        <Badge className={EVENT_STATUSES[event.status]?.color}>
                          {EVENT_STATUSES[event.status]?.label}
                        </Badge>
                      </div>
                      <p className="text-stone-600 text-sm mb-4 line-clamp-2">{event.description}</p>
                      <div className="flex flex-wrap items-center gap-4 text-sm text-stone-500">
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {dayjs(event.start_time).format('YYYY-MM-DD HH:mm')}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          {event.location}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="w-4 h-4" />
                          {event.registered_count || 0}/{event.capacity} 人
                          {event.waitlist_capacity > 0 && (
                            <span className="ml-1 text-amber-600">(候补 {event.waitlist_count || 0})</span>
                          )}
                        </span>
                        {event.checked_in_count !== undefined && (
                          <span className="text-green-600">
                            已签到: {event.checked_in_count}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 ml-4">
                      {canManageEvents && event.status === 'draft' && (
                        <Button
                          size="sm"
                          variant="success"
                          onClick={() => handleStatusChange(event.id, 'published')}
                          loading={actionLoading}
                        >
                          发布
                        </Button>
                      )}
                      {canManageEvents && event.status === 'published' && (
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => handleStatusChange(event.id, 'ongoing')}
                          loading={actionLoading}
                        >
                          开始
                        </Button>
                      )}
                      {canManageEvents && event.status === 'ongoing' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleStatusChange(event.id, 'ended')}
                          loading={actionLoading}
                        >
                          结束
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => navigate(`/events/${event.id}`)}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      {canManageEvents && (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => navigate(`/events/${event.id}/edit`)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-600 hover:bg-red-50"
                            onClick={() => setDeleteConfirm(event)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {totalPages > 1 && (
            <Card className="mt-6">
              <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
            </Card>
          )}
        </>
      )}

      <Modal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title="确认删除"
        size="sm"
      >
        <p className="text-stone-600 mb-6">
          确定要删除活动 <strong className="text-stone-900">"{deleteConfirm?.title}"</strong> 吗？此操作不可撤销。
        </p>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setDeleteConfirm(null)}>
            取消
          </Button>
          <Button
            variant="danger"
            onClick={handleDelete}
            loading={actionLoading}
          >
            确认删除
          </Button>
        </div>
      </Modal>
    </Layout>
  );
}
