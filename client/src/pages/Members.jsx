import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { 
  Plus, 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  Eye,
  RefreshCw,
  Tag,
  Phone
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
import Textarea from '../components/ui/Textarea';
import { memberApi, tagApi } from '../lib/api';
import { MEMBER_LEVELS, MEMBER_STATUS } from '../lib/constants';

export default function Members() {
  const [members, setMembers] = useState([]);
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [filters, setFilters] = useState({
    search: '',
    level: '',
    tagId: '',
    status: '',
  });
  const [showFilters, setShowFilters] = useState(false);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTagModal, setShowTagModal] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const [memberForm, setMemberForm] = useState({
    name: '',
    phone: '',
    email: '',
    level: '普通会员',
    notes: '',
  });
  const [editingMember, setEditingMember] = useState(null);
  const [tagMember, setTagMember] = useState(null);
  const [selectedTags, setSelectedTags] = useState([]);
  const [actionLoading, setActionLoading] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, [page, filters]);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (filters.search) params.search = filters.search;
      if (filters.level) params.level = filters.level;
      if (filters.tagId) params.tagId = filters.tagId;
      if (filters.status) params.status = filters.status;

      const [membersRes, tagsRes] = await Promise.all([
        memberApi.list(params),
        tagApi.list(),
      ]);
      setMembers(membersRes.data.items);
      setTotalPages(membersRes.data.totalPages);
      setTags(tagsRes.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!memberForm.name.trim()) {
      setError('请填写会员姓名');
      return;
    }
    setActionLoading(true);
    try {
      await memberApi.create(memberForm);
      setSuccess('会员创建成功');
      setShowCreateModal(false);
      setMemberForm({ name: '', phone: '', email: '', level: '普通会员', notes: '' });
      loadData();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleEdit = async () => {
    if (!memberForm.name.trim()) {
      setError('请填写会员姓名');
      return;
    }
    setActionLoading(true);
    try {
      await memberApi.update(editingMember.id, { ...memberForm, status: editingMember.status });
      setSuccess('会员更新成功');
      setShowEditModal(false);
      loadData();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    setActionLoading(true);
    try {
      await memberApi.delete(deleteConfirm.id);
      setSuccess(`会员"${deleteConfirm.name}"已删除`);
      setDeleteConfirm(null);
      loadData();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateTags = async () => {
    if (!tagMember) return;
    setActionLoading(true);
    try {
      await memberApi.updateTags(tagMember.id, selectedTags);
      setSuccess('标签更新成功');
      setShowTagModal(false);
      loadData();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const openEditModal = (member) => {
    setEditingMember(member);
    setMemberForm({
      name: member.name,
      phone: member.phone || '',
      email: member.email || '',
      level: member.level,
      notes: member.notes || '',
    });
    setShowEditModal(true);
  };

  const openTagModal = (member) => {
    setTagMember(member);
    setSelectedTags(member.tags?.map(t => t.id) || []);
    setShowTagModal(true);
  };

  const clearFilters = () => {
    setFilters({ search: '', level: '', tagId: '', status: '' });
    setPage(1);
  };

  if (loading && !members.length) {
    return (
      <Layout>
        <PageLoading />
      </Layout>
    );
  }

  return (
    <Layout>
      <PageHeader
        title="会员管理"
        description="管理书店会员信息，包括标签设置和积分查看"
        action={
          <Button onClick={() => setShowCreateModal(true)}>
            <Plus className="w-4 h-4" />
            添加会员
          </Button>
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
                  placeholder="搜索姓名、会员号或手机号..."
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
            <Button variant="ghost" onClick={loadData}>
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              刷新
            </Button>
          </div>

          {showFilters && (
            <div className="mt-4 pt-4 border-t border-stone-100 grid grid-cols-1 md:grid-cols-3 gap-4">
              <Select
                label="会员等级"
                value={filters.level}
                onChange={(e) => {
                  setFilters({ ...filters, level: e.target.value });
                  setPage(1);
                }}
                options={[
                  { value: '', label: '全部等级' },
                  ...MEMBER_LEVELS.map(l => ({ value: l.value, label: l.label })),
                ]}
              />
              <Select
                label="会员标签"
                value={filters.tagId}
                onChange={(e) => {
                  setFilters({ ...filters, tagId: e.target.value });
                  setPage(1);
                }}
                options={[
                  { value: '', label: '全部标签' },
                  ...tags.map(t => ({ value: t.id, label: t.name })),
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

      {members.length === 0 ? (
        <Card>
          <EmptyState
            type="members"
            title="暂无会员"
            description={
              filters.search || filters.level || filters.tagId
                ? '没有符合条件的会员，请调整筛选条件'
                : '还没有任何会员数据'
            }
            action={
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="w-4 h-4" />
                添加第一个会员
              </Button>
            }
          />
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-stone-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase">会员</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase">会员号</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase">等级</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase">积分</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase">标签</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase">加入时间</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase">状态</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-stone-500 uppercase">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {members.map((member) => (
                  <tr key={member.id} className="hover:bg-stone-50">
                    <td className="px-6 py-4">
                      <div className="font-medium text-stone-900">{member.name}</div>
                      {member.phone && (
                        <div className="text-sm text-stone-500 flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          {member.phone}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-stone-600">{member.member_code}</td>
                    <td className="px-6 py-4">
                      <Badge className={
                        member.level === '钻石会员' ? 'bg-purple-100 text-purple-800' :
                        member.level === '金卡会员' ? 'bg-amber-100 text-amber-800' :
                        member.level === '银卡会员' ? 'bg-gray-200 text-gray-800' :
                        'bg-stone-100 text-stone-700'
                      }>
                        {member.level}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-sm text-stone-900 font-medium">{member.points}</td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {member.tags?.slice(0, 2).map(tag => (
                          <Badge key={tag.id} style={{ backgroundColor: tag.color + '20', color: tag.color }}>
                            {tag.name}
                          </Badge>
                        ))}
                        {member.tags?.length > 2 && (
                          <Badge className="bg-stone-100 text-stone-600">+{member.tags.length - 2}</Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-stone-500">
                      {dayjs(member.join_date).format('YYYY-MM-DD')}
                    </td>
                    <td className="px-6 py-4">
                      <Badge className={MEMBER_STATUS[member.status]?.color}>
                        {MEMBER_STATUS[member.status]?.label}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => navigate(`/members/${member.id}`)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openTagModal(member)}
                        >
                          <Tag className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openEditModal(member)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => setDeleteConfirm(member)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          )}
        </Card>
      )}

      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="添加会员"
      >
        <div className="space-y-4">
          <Input
            label="姓名"
            value={memberForm.name}
            onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })}
            required
          />
          <Input
            label="手机号"
            value={memberForm.phone}
            onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })}
          />
          <Input
            label="邮箱"
            type="email"
            value={memberForm.email}
            onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
          />
          <Select
            label="会员等级"
            value={memberForm.level}
            onChange={(e) => setMemberForm({ ...memberForm, level: e.target.value })}
            options={MEMBER_LEVELS.map(l => ({ value: l.value, label: l.label }))}
          />
          <Textarea
            label="备注"
            value={memberForm.notes}
            onChange={(e) => setMemberForm({ ...memberForm, notes: e.target.value })}
            rows={3}
          />
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => setShowCreateModal(false)}>
              取消
            </Button>
            <Button onClick={handleCreate} loading={actionLoading}>
              创建
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="编辑会员"
      >
        <div className="space-y-4">
          <Input
            label="姓名"
            value={memberForm.name}
            onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })}
            required
          />
          <Input
            label="手机号"
            value={memberForm.phone}
            onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })}
          />
          <Input
            label="邮箱"
            type="email"
            value={memberForm.email}
            onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
          />
          <Select
            label="会员等级"
            value={memberForm.level}
            onChange={(e) => setMemberForm({ ...memberForm, level: e.target.value })}
            options={MEMBER_LEVELS.map(l => ({ value: l.value, label: l.label }))}
          />
          <Textarea
            label="备注"
            value={memberForm.notes}
            onChange={(e) => setMemberForm({ ...memberForm, notes: e.target.value })}
            rows={3}
          />
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => setShowEditModal(false)}>
              取消
            </Button>
            <Button onClick={handleEdit} loading={actionLoading}>
              保存
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showTagModal}
        onClose={() => setShowTagModal(false)}
        title={`管理标签 - ${tagMember?.name}`}
      >
        <div className="space-y-4">
          <p className="text-sm text-stone-500">选择要为此会员添加的标签</p>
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

      <Modal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title="确认删除"
        size="sm"
      >
        <p className="text-stone-600 mb-6">
          确定要删除会员 <strong className="text-stone-900">"{deleteConfirm?.name}"</strong> 吗？此操作不可撤销。
        </p>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setDeleteConfirm(null)}>
            取消
          </Button>
          <Button variant="danger" onClick={handleDelete} loading={actionLoading}>
            确认删除
          </Button>
        </div>
      </Modal>
    </Layout>
  );
}
