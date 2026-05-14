import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  Calendar,
  MapPin,
  Users,
  Star,
  MessageSquare,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import Layout from '../components/Layout/Layout';
import PageHeader from '../components/Layout/PageHeader';
import PageLoading from '../components/Layout/PageLoading';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import Alert from '../components/ui/Alert';
import Badge from '../components/ui/Badge';
import Textarea from '../components/ui/Textarea';
import { registrationApi, feedbackApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { REGISTRATION_STATUSES, EVENT_TYPE_COLORS } from '../lib/constants';

const TAB_OPTIONS = [
  { value: 'all', label: '全部活动' },
  { value: 'upcoming', label: '即将开始' },
  { value: 'ongoing', label: '进行中' },
  { value: 'ended', label: '已结束' },
  { value: 'cancelled', label: '已取消' },
];

export default function MyEvents() {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [cancelConfirm, setCancelConfirm] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [feedbackModal, setFeedbackModal] = useState(null);
  const [feedbackForm, setFeedbackForm] = useState({
    rating: 5,
    comment: '',
  });
  const [cancelReason, setCancelReason] = useState('');

  const navigate = useNavigate();
  const { member } = useAuth();

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(''), 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => setSuccess(''), 5000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  useEffect(() => {
    loadRegistrations();
  }, [activeTab]);

  const loadRegistrations = async () => {
    setLoading(true);
    setError('');
    try {
      const params = { memberId: member?.id };
      if (activeTab !== 'all') {
        params.eventStatus = activeTab;
      }

      const result = await registrationApi.list(params);
      setRegistrations(result.data.items || result.data);
    } catch (err) {
      setError(err.message || '加载活动失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!cancelConfirm) return;
    setActionLoading(true);
    try {
      const result = await registrationApi.cancel(cancelConfirm.id, cancelReason);
      const message = result?.message || '报名已取消';
      setSuccess(message);
      setCancelConfirm(null);
      setCancelReason('');
      loadRegistrations();
    } catch (err) {
      setError(err.message || '取消报名失败，请稍后重试');
    } finally {
      setActionLoading(false);
    }
  };

  const openFeedbackModal = (reg) => {
    setFeedbackModal(reg);
    setFeedbackForm({ rating: 5, comment: '' });
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setError('');
    try {
      const result = await feedbackApi.create({
        eventId: feedbackModal.event_id,
        memberId: member?.id,
        rating: feedbackForm.rating,
        comment: feedbackForm.comment,
      });

      if (result.data && result.data.pointsAwarded > 0) {
        setSuccess(
          `感谢您的反馈！积分 +${result.data.pointsAwarded}（${result.data.oldPoints || 0} → ${result.data.newPoints || 0}）`
        );
      } else {
        setSuccess('感谢您的反馈！');
      }

      setFeedbackModal(null);
      loadRegistrations();
    } catch (err) {
      setError(err.message || '提交反馈失败，请稍后重试');
    } finally {
      setActionLoading(false);
    }
  };

  const getRegistrationStatusBadge = (reg) => {
    const status = REGISTRATION_STATUSES[reg.status];
    return (
      <Badge className={status?.color}>
        {status?.label}
      </Badge>
    );
  };

  const renderStars = (count, interactive = false, onChange) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={interactive && onChange ? () => onChange(star) : undefined}
            className={interactive ? 'cursor-pointer' : 'cursor-default'}
          >
            <Star
              className="w-6 h-6"
              fill={star <= count ? '#f59e0b' : '#e5e7eb'}
            />
          </button>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <Layout>
        <PageLoading />
      </Layout>
    );
  }

  const hasError = error && !loading && registrations.length === 0;

  return (
    <Layout>
      <PageHeader
        title="我的活动"
        description="查看我报名的活动，进行取消和提交反馈"
      />

      {!hasError && success && <Alert variant="success" className="mb-4">{success}</Alert>}
      {!hasError && error && <Alert variant="error" className="mb-4">{error}</Alert>}

      {hasError ? (
        <Card>
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-4">
              <AlertCircle className="w-8 h-8 text-red-400" />
            </div>
            <h3 className="text-lg font-medium text-stone-900 mb-2">加载失败</h3>
            <p className="text-sm text-stone-500 max-w-sm mb-6">{error}</p>
            <Button onClick={loadRegistrations} loading={loading}>
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              重新加载
            </Button>
          </div>
        </Card>
      ) : (
        <>
          <Card className="mb-6">
            <div className="p-4">
              <div className="flex flex-wrap gap-2">
                {TAB_OPTIONS.map((tab) => (
                  <Button
                    key={tab.value}
                    variant={activeTab === tab.value ? 'primary' : 'ghost'}
                    onClick={() => setActiveTab(tab.value)}
                  >
                    {tab.label}
                  </Button>
                ))}
                <Button
                  variant="ghost"
                  onClick={loadRegistrations}
                  disabled={loading}
                  className="ml-auto"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  刷新
                </Button>
              </div>
            </div>
          </Card>

          {registrations.length === 0 ? (
            <Card>
              <EmptyState
                type="events"
                title="暂无活动"
                description={
                  activeTab === 'all'
                    ? '您还没有报名任何活动'
                    : `在"${TAB_OPTIONS.find(t => t.value === activeTab)?.label}"分类中暂无活动`
                }
                action={
                  <Button onClick={() => navigate('/events')}>
                    <Calendar className="w-4 h-4" />
                    浏览活动
                  </Button>
                }
              />
            </Card>
          ) : (
            <div className="space-y-4">
              {registrations.map((reg) => (
                <Card key={reg.id} hover>
                  <div className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold text-stone-900">
                            {reg.event_title}
                          </h3>
                          <Badge className={EVENT_TYPE_COLORS[reg.event_type] || 'bg-gray-100 text-gray-800'}>
                            {reg.event_type}
                          </Badge>
                          {getRegistrationStatusBadge(reg)}
                        </div>

                        <div className="flex flex-wrap items-center gap-4 text-sm text-stone-500 mt-2">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {dayjs(reg.event_start_time).format('YYYY-MM-DD HH:mm')}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            {reg.event_location}
                          </span>
                          {reg.event_capacity && (
                            <span className="flex items-center gap-1">
                              <Users className="w-4 h-4" />
                              名额: {reg.event_capacity}
                            </span>
                          )}
                        </div>

                        {reg.feedback_rating !== undefined && reg.feedback_rating !== null && (
                          <div className="mt-3 flex items-center gap-2">
                            <span className="text-sm text-stone-500">我的评分:</span>
                            {renderStars(reg.feedback_rating)}
                            {reg.feedback_comment && (
                              <span className="text-sm text-stone-400">| {reg.feedback_comment}</span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 ml-4">
                        {(reg.status === 'registered' || reg.status === 'waitlisted' || reg.status === 'confirmed') && (
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => setCancelConfirm(reg)}
                            disabled={actionLoading}
                          >
                            取消报名
                          </Button>
                        )}

                        {reg.status === 'checked_in' && !reg.feedback_rating && (
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => openFeedbackModal(reg)}
                          >
                            <MessageSquare className="w-4 h-4" />
                            提交反馈
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      <Modal
        isOpen={!!cancelConfirm}
        onClose={() => setCancelConfirm(null)}
        title="取消报名"
        size="md"
      >
        <p className="text-stone-600 mb-4">
          确定要取消活动 <strong className="text-stone-900">"{cancelConfirm?.event_title}"</strong> 的报名吗？
        </p>
        <div className="mb-6">
          <label className="block text-sm font-medium text-stone-700 mb-2">取消原因 (可选)</label>
          <textarea
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="请输入取消原因..."
            rows={3}
            className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-stone-500"
          />
        </div>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setCancelConfirm(null)}>
            继续参加
          </Button>
          <Button
            variant="danger"
            onClick={handleCancel}
            loading={actionLoading}
          >
            确认取消
          </Button>
        </div>
      </Modal>

      <Modal
        isOpen={!!feedbackModal}
        onClose={() => setFeedbackModal(null)}
        title="活动反馈"
        size="md"
      >
        <form onSubmit={handleSubmitFeedback} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">活动评分</label>
            {renderStars(feedbackForm.rating, true, (rating) => setFeedbackForm({ ...feedbackForm, rating }))}
          </div>
          <Textarea
            label="反馈内容 (可选)"
            value={feedbackForm.comment}
            onChange={(e) => setFeedbackForm({ ...feedbackForm, comment: e.target.value })}
            placeholder="请分享您对本次活动的看法和建议..."
            rows={4}
          />
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="secondary" onClick={() => setFeedbackModal(null)}>
              取消
            </Button>
            <Button type="submit" loading={actionLoading}>
              提交反馈
            </Button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
