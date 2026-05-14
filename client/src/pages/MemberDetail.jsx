import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { 
  ArrowLeft,
  Calendar,
  MessageSquare,
  Star,
  ShoppingCart,
  Tag,
  Edit,
  RefreshCw,
  Plus
} from 'lucide-react';
import Layout from '../components/Layout/Layout';
import PageLoading from '../components/Layout/PageLoading';
import Card, { CardHeader, CardBody } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Alert from '../components/ui/Alert';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import { memberApi, tagApi, registrationApi } from '../lib/api';
import { REGISTRATION_STATUSES, MEMBER_STATUS } from '../lib/constants';

export default function MemberDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [member, setMember] = useState(null);
  const [tags, setTags] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [showTagModal, setShowTagModal] = useState(false);
  const [selectedTags, setSelectedTags] = useState([]);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    loadMember();
  }, [id]);

  const loadMember = async () => {
    setLoading(true);
    setError('');
    try {
      const [memberRes, tagsRes] = await Promise.all([
        memberApi.get(id),
        tagApi.list(),
      ]);
      setMember(memberRes.data);
      setTags(tagsRes.data);
      setRegistrations(memberRes.data.registrations || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateTags = async () => {
    setActionLoading(true);
    try {
      await memberApi.updateTags(id, selectedTags);
      setSuccess('标签更新成功');
      setShowTagModal(false);
      loadMember();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const openTagModal = () => {
    setSelectedTags(member.tags?.map(t => t.id) || []);
    setShowTagModal(true);
  };

  const handleCancelRegistration = async (regId) => {
    if (!confirm('确定要取消该报名吗？')) return;
    try {
      await registrationApi.cancel(regId, '会员主动取消');
      setSuccess('取消报名成功');
      loadMember();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <Layout>
        <PageLoading />
      </Layout>
    );
  }

  if (!member) {
    return (
      <Layout>
        <div className="text-center py-16">
          <Alert variant="error">会员不存在或已被删除</Alert>
          <Button className="mt-4" onClick={() => navigate('/members')}>
            返回会员列表
          </Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mb-6">
        <button
          onClick={() => navigate('/members')}
          className="flex items-center gap-2 text-stone-600 hover:text-stone-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          返回会员列表
        </button>
      </div>

      {success && <Alert variant="success" className="mb-4">{success}</Alert>}
      {error && <Alert variant="error" className="mb-4">{error}</Alert>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardBody className="text-center">
            <div className="w-20 h-20 mx-auto bg-stone-200 rounded-full flex items-center justify-center text-2xl mb-4">
              {member.name.charAt(0)}
            </div>
            <h2 className="text-xl font-bold text-stone-900">{member.name}</h2>
            <p className="text-stone-500 text-sm mt-1">{member.member_code}</p>
            <div className="mt-4 flex justify-center gap-2">
              <Badge className={
                member.level === '钻石会员' ? 'bg-purple-100 text-purple-800' :
                member.level === '金卡会员' ? 'bg-amber-100 text-amber-800' :
                member.level === '银卡会员' ? 'bg-gray-200 text-gray-800' :
                'bg-stone-100 text-stone-700'
              }>
                {member.level}
              </Badge>
              <Badge className={MEMBER_STATUS[member.status]?.color}>
                {MEMBER_STATUS[member.status]?.label}
              </Badge>
            </div>
            <div className="mt-6 p-4 bg-stone-50 rounded-lg">
              <div className="text-3xl font-bold text-stone-900">{member.points}</div>
              <p className="text-sm text-stone-500">积分</p>
            </div>
            <div className="mt-4 space-y-2 text-sm">
              {member.phone && <p className="text-stone-600">📱 {member.phone}</p>}
              {member.email && <p className="text-stone-600">✉️ {member.email}</p>}
              {member.birth_date && <p className="text-stone-600">🎂 {member.birth_date}</p>}
              <p className="text-stone-500">加入时间: {dayjs(member.join_date).format('YYYY-MM-DD')}</p>
            </div>
            {member.tags?.length > 0 && (
              <div className="mt-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-stone-700">标签</span>
                  <Button size="sm" variant="ghost" onClick={openTagModal}>
                    <Edit className="w-3 h-3" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {member.tags.map(tag => (
                    <Badge key={tag.id} style={{ backgroundColor: tag.color + '20', color: tag.color }}>
                      {tag.name}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            {member.notes && (
              <div className="mt-4 text-left">
                <p className="text-sm font-medium text-stone-700 mb-1">备注</p>
                <p className="text-sm text-stone-600">{member.notes}</p>
              </div>
            )}
          </CardBody>
        </Card>

        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <h3 className="font-semibold text-stone-900 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-stone-500" />
                活动记录
                <span className="text-sm font-normal text-stone-400">({registrations.length})</span>
              </h3>
            </CardHeader>
            <CardBody>
              {registrations.length === 0 ? (
                <EmptyState
                  type="events"
                  title="暂无活动记录"
                  description="该会员还没有参加过任何活动"
                />
              ) : (
                <div className="space-y-3">
                  {registrations.map((reg) => (
                    <div key={reg.id} className="p-4 bg-stone-50 rounded-lg flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium text-stone-900">{reg.event_title}</h4>
                          <Badge className={REGISTRATION_STATUSES[reg.status]?.color}>
                            {REGISTRATION_STATUSES[reg.status]?.label}
                          </Badge>
                        </div>
                        <div className="text-sm text-stone-500">
                          {dayjs(reg.start_time).format('YYYY-MM-DD HH:mm')}
                        </div>
                        <div className="text-xs text-stone-400 mt-1">
                          报名时间: {dayjs(reg.registered_at).format('YYYY-MM-DD HH:mm')}
                        </div>
                        {reg.checked_in_at && (
                          <div className="text-xs text-green-600 mt-1">
                            签到时间: {dayjs(reg.checked_in_at).format('YYYY-MM-DD HH:mm')}
                          </div>
                        )}
                      </div>
                      {(reg.status === 'registered' || reg.status === 'waitlisted') && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => handleCancelRegistration(reg.id)}
                        >
                          取消
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>

          {member.feedbacks?.length > 0 && (
            <Card>
              <CardHeader>
                <h3 className="font-semibold text-stone-900 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-stone-500" />
                  活动反馈
                </h3>
              </CardHeader>
              <CardBody>
                <div className="space-y-4">
                  {member.feedbacks.map((fb) => (
                    <div key={fb.id} className="p-4 bg-stone-50 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-stone-900">{fb.event_title}</h4>
                        <div className="flex items-center gap-0.5">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-4 h-4 ${i < fb.rating ? 'text-amber-500 fill-amber-500' : 'text-stone-300'}`}
                            />
                          ))}
                        </div>
                      </div>
                      {fb.content && <p className="text-stone-600 text-sm">{fb.content}</p>}
                      <p className="text-xs text-stone-400 mt-2">
                        {dayjs(fb.created_at).format('YYYY-MM-DD HH:mm')}
                      </p>
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>
          )}
        </div>
      </div>

      <Modal
        isOpen={showTagModal}
        onClose={() => setShowTagModal(false)}
        title={`管理标签 - ${member.name}`}
      >
        <div className="space-y-4">
          <p className="text-sm text-stone-500">选择要添加的标签</p>
          {tags.length === 0 ? (
            <EmptyState type="members" title="暂无标签" description="请先在会员标签页面创建标签" />
          ) : (
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {tags.map((tag) => (
                <label
                  key={tag.id}
                  className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                    selectedTags.includes(tag.id)
                      ? 'border-stone-600 bg-stone-50'
                      : 'border-stone-200 hover:border-stone-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedTags.includes(tag.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedTags([...selectedTags, tag.id]);
                      } else {
                        setSelectedTags(selectedTags.filter(id => id !== tag.id));
                      }
                    }}
                    className="w-4 h-4"
                  />
                  <Badge style={{ backgroundColor: tag.color + '20', color: tag.color }}>
                    {tag.name}
                  </Badge>
                  {tag.description && (
                    <span className="text-sm text-stone-500">{tag.description}</span>
                  )}
                </label>
              ))}
            </div>
          )}
          <div className="flex justify-end gap-3 pt-4 border-t border-stone-100">
            <Button variant="secondary" onClick={() => setShowTagModal(false)}>
              取消
            </Button>
            <Button onClick={handleUpdateTags} loading={actionLoading}>
              保存
            </Button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
}
