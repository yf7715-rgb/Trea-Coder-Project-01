import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { 
  ArrowLeft, 
  Edit, 
  Clock, 
  MapPin, 
  Users,
  User,
  Star,
  MessageSquare,
  BookOpen,
  CheckCircle,
  XCircle,
  RefreshCw,
  Plus,
  QrCode,
  Share2
} from 'lucide-react';
import Layout from '../components/Layout/Layout';
import PageLoading from '../components/Layout/PageLoading';
import Card, { CardHeader, CardBody } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Alert from '../components/ui/Alert';
import Modal from '../components/ui/Modal';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Textarea from '../components/ui/Textarea';
import EmptyState from '../components/ui/EmptyState';
import { 
  eventApi, 
  registrationApi, 
  feedbackApi, 
  bookApi, 
  memberApi 
} from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { 
  EVENT_STATUSES, 
  EVENT_TYPE_COLORS, 
  REGISTRATION_STATUSES,
  BOOK_RELATION_TYPES 
} from '../lib/constants';

export default function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { canManageEvents, canCheckIn, member, isMember } = useAuth();

  const [event, setEvent] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showCheckinModal, setShowCheckinModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showBookModal, setShowBookModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);

  const [registerForm, setRegisterForm] = useState({ memberId: '', notes: '' });
  const [checkinSearch, setCheckinSearch] = useState('');
  const [feedbackForm, setFeedbackForm] = useState({ rating: 5, content: '' });
  const [availableBooks, setAvailableBooks] = useState([]);
  const [selectedBooks, setSelectedBooks] = useState([]);
  const [transferFrom, setTransferFrom] = useState(null);
  const [transferTo, setTransferTo] = useState('');
  const [allMembers, setAllMembers] = useState([]);

  const [myRegistration, setMyRegistration] = useState(null);
  const [cancelModal, setCancelModal] = useState(null);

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
    loadEvent();
  }, [id]);

  useEffect(() => {
    if (event && isMember && member) {
      const reg = registrations.find(r => r.member_id === member.id);
      setMyRegistration(reg);
    }
  }, [event, registrations, member, isMember]);

  const loadEvent = async () => {
    setLoading(true);
    setError('');
    try {
      const [eventRes, regsRes, booksRes, membersRes] = await Promise.all([
        eventApi.get(id),
        registrationApi.list({ eventId: id, limit: 100 }),
        bookApi.list({ limit: 50 }),
        memberApi.list({ limit: 100 }),
      ]);
      setEvent(eventRes.data);
      setRegistrations(regsRes.data.items);
      setAvailableBooks(booksRes.data.items);
      setAllMembers(membersRes.data.items);
      setSelectedBooks(eventRes.data.relatedBooks?.map(b => b.id) || []);
    } catch (err) {
      setError(err.message || '加载活动详情失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const openTransferModal = (reg) => {
    setTransferFrom(reg);
    setTransferTo('');
    setShowTransferModal(true);
  };

  const handleTransfer = async () => {
    if (!transferFrom || !transferTo) return;
    setActionLoading(true);
    setError('');
    try {
      await registrationApi.transfer(transferFrom.id, transferTo);
      setSuccess('改签成功');
      setShowTransferModal(false);
      setTransferFrom(null);
      setTransferTo('');
      loadEvent();
    } catch (err) {
      setError(err.message || '改签失败，请稍后重试');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!registerForm.memberId && !isMember) {
      setError('请选择会员');
      return;
    }
    const memberId = isMember ? member.id : registerForm.memberId;
    setActionLoading(true);
    setError('');
    try {
      await registrationApi.create({ eventId: id, memberId, notes: registerForm.notes });
      setSuccess('报名成功');
      setShowRegisterModal(false);
      setRegisterForm({ memberId: '', notes: '' });
      loadEvent();
    } catch (err) {
      setError(err.message || '报名失败，请稍后重试');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async (registrationId) => {
    setActionLoading(true);
    setError('');
    try {
      const result = await registrationApi.cancel(registrationId, '管理员取消');
      const message = result?.message || '取消成功';
      setSuccess(message);
      setCancelModal(null);
      loadEvent();
    } catch (err) {
      setError(err.message || '取消失败，请稍后重试');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckin = async (registrationId) => {
    setActionLoading(true);
    setError('');
    try {
      const result = await registrationApi.checkin(registrationId);
      const message = result?.message || '签到成功';
      setSuccess(message);
      setShowCheckinModal(false);
      setCheckinSearch('');
      loadEvent();
    } catch (err) {
      setError(err.message || '签到失败，请稍后重试');
    } finally {
      setActionLoading(false);
    }
  };

  const handleFeedback = async () => {
    setActionLoading(true);
    setError('');
    try {
      const result = await feedbackApi.create({
        eventId: id,
        memberId: member.id,
        rating: feedbackForm.rating,
        content: feedbackForm.content,
      });

      if (result.data && result.data.pointsAwarded > 0) {
        setSuccess(
          `反馈提交成功，积分 +${result.data.pointsAwarded}（${result.data.oldPoints || 0} → ${result.data.newPoints || 0}）`
        );
      } else {
        setSuccess('反馈提交成功');
      }

      setShowFeedbackModal(false);
      setFeedbackForm({ rating: 5, content: '' });
      loadEvent();
    } catch (err) {
      setError(err.message || '提交反馈失败，请稍后重试');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateBooks = async () => {
    setActionLoading(true);
    setError('');
    try {
      await eventApi.updateBooks(id, selectedBooks);
      setSuccess('关联书籍更新成功');
      setShowBookModal(false);
      loadEvent();
    } catch (err) {
      setError(err.message || '更新关联书籍失败，请稍后重试');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <PageLoading />
      </Layout>
    );
  }

  if (!event) {
    return (
      <Layout>
        <div className="text-center py-16">
          <Alert variant="error">活动不存在或已被删除</Alert>
          <Button className="mt-4" onClick={() => navigate('/events')}>
            返回活动列表
          </Button>
        </div>
      </Layout>
    );
  }

  const filteredRegistrations = registrations.filter(r => {
    if (!checkinSearch) return true;
    const s = checkinSearch.toLowerCase();
    return (
      r.member_name?.toLowerCase().includes(s) ||
      r.member_code?.toLowerCase().includes(s) ||
      r.member_phone?.includes(s)
    );
  });

  const canSubmitFeedback = isMember && myRegistration?.status === 'checked_in' && 
    !event.feedbacks?.some(f => f.member_id === member.id);

  return (
    <Layout>
      <div className="mb-6">
        <button
          onClick={() => navigate('/events')}
          className="flex items-center gap-2 text-stone-600 hover:text-stone-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          返回活动列表
        </button>
      </div>

      {success && <Alert variant="success" className="mb-4">{success}</Alert>}
      {error && <Alert variant="error" className="mb-4">{error}</Alert>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <h1 className="text-2xl font-bold text-stone-900">{event.title}</h1>
                    <Badge className={EVENT_TYPE_COLORS[event.type] || 'bg-gray-100'}>
                      {event.type}
                    </Badge>
                    <Badge className={EVENT_STATUSES[event.status]?.color}>
                      {EVENT_STATUSES[event.status]?.label}
                    </Badge>
                  </div>
                  <p className="text-stone-600">{event.description}</p>
                </div>
                {canManageEvents && (
                  <Button variant="secondary" onClick={() => navigate(`/events/${id}/edit`)}>
                    <Edit className="w-4 h-4" />
                    编辑
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardBody>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-stone-600">
                    <Clock className="w-5 h-5 text-stone-400" />
                    <span>
                      {dayjs(event.start_time).format('YYYY-MM-DD HH:mm')}
                      <span className="mx-2">至</span>
                      {dayjs(event.end_time).format('MM-DD HH:mm')}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-stone-600">
                    <MapPin className="w-5 h-5 text-stone-400" />
                    <span>{event.location}</span>
                  </div>
                  {event.organizer_name && (
                    <div className="flex items-center gap-3 text-stone-600">
                      <User className="w-5 h-5 text-stone-400" />
                      <span>组织者：{event.organizer_name}</span>
                    </div>
                  )}
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-stone-600">
                    <Users className="w-5 h-5 text-stone-400" />
                    <span>
                      报名：{event.registered_count || 0}/{event.capacity}
                      {event.waitlist_capacity > 0 && (
                        <span className="ml-2 text-amber-600">(候补 {event.waitlist_count || 0}/{event.waitlist_capacity})</span>
                      )}
                    </span>
                  </div>
                  {event.checked_in_count !== undefined && (
                    <div className="flex items-center gap-3 text-stone-600">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      <span className="text-green-600">已签到：{event.checked_in_count}</span>
                    </div>
                  )}
                  {event.avgRating && (
                    <div className="flex items-center gap-3 text-stone-600">
                      <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                      <span>评分：{event.avgRating} / 5</span>
                    </div>
                  )}
                </div>
              </div>

              {event.description_full && (
                <div className="pt-4 border-t border-stone-100">
                  <h3 className="font-medium text-stone-900 mb-2">活动详情</h3>
                  <p className="text-stone-600 whitespace-pre-wrap">{event.description_full}</p>
                </div>
              )}
            </CardBody>
          </Card>

          {event.relatedBooks?.length > 0 && (
            <Card>
              <CardHeader>
                <h3 className="font-semibold text-stone-900 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-stone-500" />
                  关联书籍
                </h3>
              </CardHeader>
              <CardBody>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {event.relatedBooks.map((book) => (
                    <div key={book.id} className="flex items-start gap-3 p-3 bg-stone-50 rounded-lg">
                      <div className="w-10 h-14 bg-stone-200 rounded flex items-center justify-center text-xs text-stone-500">
                        书籍
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-stone-900 truncate">{book.title}</p>
                          <Badge className="text-xs">
                            {BOOK_RELATION_TYPES[book.relation_type] || book.relation_type}
                          </Badge>
                        </div>
                        <p className="text-sm text-stone-500">{book.author}</p>
                        <p className="text-sm text-stone-600">¥{book.price}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>
          )}

          {event.feedbacks?.length > 0 && (
            <Card>
              <CardHeader>
                <h3 className="font-semibold text-stone-900 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-stone-500" />
                  活动反馈
                </h3>
              </CardHeader>
              <CardBody>
                <div className="space-y-4">
                  {event.feedbacks.map((fb) => (
                    <div key={fb.id} className="p-4 bg-stone-50 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-stone-900">{fb.member_name}</span>
                          <span className="text-sm text-stone-400">{fb.member_code}</span>
                        </div>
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

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <h3 className="font-semibold text-stone-900">操作</h3>
            </CardHeader>
            <CardBody className="space-y-3">
              {isMember && !myRegistration && (event.status === 'published' || event.status === 'ongoing') && (
                <Button className="w-full" onClick={() => setShowRegisterModal(true)}>
                  <Plus className="w-4 h-4" />
                  我要报名
                </Button>
              )}
              {isMember && myRegistration && myRegistration.status !== 'cancelled' && myRegistration.status !== 'checked_in' && (
                <Button className="w-full" variant="danger" onClick={() => handleCancel(myRegistration.id)}>
                  <XCircle className="w-4 h-4" />
                  取消报名
                </Button>
              )}
              {canSubmitFeedback && (
                <Button className="w-full" variant="secondary" onClick={() => setShowFeedbackModal(true)}>
                  <MessageSquare className="w-4 h-4" />
                  提交反馈
                </Button>
              )}
              {(canManageEvents || canCheckIn) && (event.status === 'ongoing' || event.status === 'published') && (
                <>
                  <Button className="w-full" variant="secondary" onClick={() => setShowRegisterModal(true)}>
                    <Plus className="w-4 h-4" />
                    代客报名
                  </Button>
                  <Button className="w-full" variant="success" onClick={() => setShowCheckinModal(true)}>
                    <QrCode className="w-4 h-4" />
                    签到管理
                  </Button>
                </>
              )}
              {canManageEvents && (
                <Button className="w-full" variant="ghost" onClick={() => setShowBookModal(true)}>
                  <BookOpen className="w-4 h-4" />
                  管理关联书籍
                </Button>
              )}
            </CardBody>
          </Card>

          {isMember && myRegistration && (
            <Card>
              <CardHeader>
                <h3 className="font-semibold text-stone-900">我的报名</h3>
              </CardHeader>
              <CardBody>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-stone-500">状态</span>
                    <Badge className={REGISTRATION_STATUSES[myRegistration.status]?.color}>
                      {REGISTRATION_STATUSES[myRegistration.status]?.label}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">报名时间</span>
                    <span className="text-sm">{dayjs(myRegistration.registered_at).format('YYYY-MM-DD HH:mm')}</span>
                  </div>
                  {myRegistration.checked_in_at && (
                    <div className="flex justify-between">
                      <span className="text-stone-500">签到时间</span>
                      <span className="text-sm text-green-600">{dayjs(myRegistration.checked_in_at).format('YYYY-MM-DD HH:mm')}</span>
                    </div>
                  )}
                </div>
              </CardBody>
            </Card>
          )}

          <Card>
            <CardHeader>
              <h3 className="font-semibold text-stone-900 flex items-center justify-between">
                报名列表
                <span className="text-sm font-normal text-stone-500">{registrations.length} 人</span>
              </h3>
            </CardHeader>
            <CardBody className="max-h-[400px] overflow-y-auto scrollbar-thin">
              {registrations.length === 0 ? (
                <EmptyState
                  type="members"
                  title="暂无报名"
                  description="还没有会员报名此活动"
                />
              ) : (
                <div className="space-y-2">
                  {registrations.map((reg) => (
                    <div key={reg.id} className="flex items-center justify-between p-2 hover:bg-stone-50 rounded-lg">
                      <div className="min-w-0">
                        <p className="font-medium text-stone-900 text-sm truncate">{reg.member_name}</p>
                        <p className="text-xs text-stone-400">{reg.member_code}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={REGISTRATION_STATUSES[reg.status]?.color}>
                          {REGISTRATION_STATUSES[reg.status]?.label}
                        </Badge>
                        {(reg.status === 'registered' || reg.status === 'confirmed') && (canManageEvents || canCheckIn) && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openTransferModal(reg)}
                            title="改签"
                          >
                            <Share2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      <Modal
        isOpen={showRegisterModal}
        onClose={() => setShowRegisterModal(false)}
        title="报名活动"
      >
        <div className="space-y-4">
          {!isMember && (
            <Select
              label="选择会员"
              value={registerForm.memberId}
              onChange={(e) => setRegisterForm({ ...registerForm, memberId: e.target.value })}
              options={[
                { value: '', label: '请选择会员' },
                ...allMembers.map(m => ({ value: m.id, label: `${m.name} (${m.member_code})` })),
              ]}
            />
          )}
          {isMember && (
            <Alert variant="info">
              确定要报名活动"{event.title}"吗？
            </Alert>
          )}
          <Textarea
            label="备注（可选）"
            value={registerForm.notes}
            onChange={(e) => setRegisterForm({ ...registerForm, notes: e.target.value })}
            rows={3}
          />
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => setShowRegisterModal(false)}>
              取消
            </Button>
            <Button onClick={handleRegister} loading={actionLoading}>
              确认报名
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showCheckinModal}
        onClose={() => setShowCheckinModal(false)}
        title="签到管理"
        size="lg"
      >
        <div className="space-y-4">
          <Input
            placeholder="搜索会员姓名、卡号或手机号..."
            value={checkinSearch}
            onChange={(e) => setCheckinSearch(e.target.value)}
          />
          <div className="max-h-[400px] overflow-y-auto space-y-2">
            {filteredRegistrations.length === 0 ? (
              <EmptyState type="members" title="未找到匹配的报名" />
            ) : (
              filteredRegistrations
                .filter(r => r.status !== 'cancelled')
                .map((reg) => (
                  <div key={reg.id} className="flex items-center justify-between p-3 border border-stone-200 rounded-lg">
                    <div>
                      <p className="font-medium text-stone-900">{reg.member_name}</p>
                      <p className="text-sm text-stone-500">{reg.member_code} · {reg.member_phone}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge className={REGISTRATION_STATUSES[reg.status]?.color}>
                        {REGISTRATION_STATUSES[reg.status]?.label}
                      </Badge>
                      {reg.status !== 'checked_in' && (
                        <Button
                          size="sm"
                          variant="success"
                          onClick={() => handleCheckin(reg.id)}
                          loading={actionLoading}
                        >
                          签到
                        </Button>
                      )}
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showFeedbackModal}
        onClose={() => setShowFeedbackModal(false)}
        title="提交活动反馈"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">评分</label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setFeedbackForm({ ...feedbackForm, rating: star })}
                >
                  <Star
                    className={`w-8 h-8 transition-colors ${star <= feedbackForm.rating ? 'text-amber-500 fill-amber-500' : 'text-stone-300'}`}
                  />
                </button>
              ))}
            </div>
          </div>
          <Textarea
            label="反馈内容（可选）"
            value={feedbackForm.content}
            onChange={(e) => setFeedbackForm({ ...feedbackForm, content: e.target.value })}
            rows={4}
            placeholder="请分享您的活动体验..."
          />
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => setShowFeedbackModal(false)}>
              取消
            </Button>
            <Button onClick={handleFeedback} loading={actionLoading}>
              提交反馈
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showBookModal}
        onClose={() => setShowBookModal(false)}
        title="管理关联书籍"
      >
        <div className="space-y-4">
          <p className="text-sm text-stone-500">选择与本活动相关的书籍</p>
          <div className="max-h-[400px] overflow-y-auto space-y-2">
            {availableBooks.length === 0 ? (
              <EmptyState type="books" title="暂无书籍数据" />
            ) : (
              availableBooks.map((book) => (
                <label
                  key={book.id}
                  className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                    selectedBooks.includes(book.id)
                      ? 'border-stone-600 bg-stone-50'
                      : 'border-stone-200 hover:border-stone-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedBooks.includes(book.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedBooks([...selectedBooks, book.id]);
                      } else {
                        setSelectedBooks(selectedBooks.filter(id => id !== book.id));
                      }
                    }}
                    className="w-4 h-4"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-stone-900 truncate">{book.title}</p>
                    <p className="text-sm text-stone-500">{book.author}</p>
                  </div>
                  <span className="text-sm text-stone-600">¥{book.price}</span>
                </label>
              ))
            )}
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-stone-100">
            <Button variant="secondary" onClick={() => setShowBookModal(false)}>
              取消
            </Button>
            <Button onClick={handleUpdateBooks} loading={actionLoading}>
              保存
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showTransferModal}
        onClose={() => setShowTransferModal(false)}
        title="改签"
        size="md"
      >
        <div className="space-y-4">
          <Alert variant="info">
            将活动名额从 "{transferFrom?.member_name}" 转让给其他会员
          </Alert>
          <Select
            label="选择目标会员"
            value={transferTo}
            onChange={(e) => setTransferTo(e.target.value)}
            options={[
              { value: '', label: '请选择目标会员' },
              ...allMembers
                .filter(m => m.id !== transferFrom?.member_id)
                .filter(m => !registrations.some(r => r.member_id === m.id && r.status !== 'cancelled'))
                .map(m => ({ value: m.id, label: `${m.name} (${m.member_code})` })),
            ]}
          />
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => setShowTransferModal(false)}>
              取消
            </Button>
            <Button onClick={handleTransfer} loading={actionLoading} disabled={!transferTo}>
              确认改签
            </Button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
}
