import { useState, useEffect } from 'react';
import { 
  Plus, 
  Edit, 
  Trash2,
  RefreshCw,
  Users
} from 'lucide-react';
import Layout from '../components/Layout/Layout';
import PageHeader from '../components/Layout/PageHeader';
import PageLoading from '../components/Layout/PageLoading';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import Alert from '../components/ui/Alert';
import Textarea from '../components/ui/Textarea';
import { tagApi } from '../lib/api';

export default function Tags() {
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const [form, setForm] = useState({
    name: '',
    color: '#3B82F6',
    description: '',
  });
  const [editingTag, setEditingTag] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const colors = [
    '#EF4444', '#F59E0B', '#10B981', '#3B82F6',
    '#8B5CF6', '#EC4899', '#06B6D4', '#6366F1'
  ];

  useEffect(() => {
    loadTags();
  }, []);

  const loadTags = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await tagApi.list();
      setTags(result.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!form.name.trim()) {
      setError('请填写标签名称');
      return;
    }
    setActionLoading(true);
    try {
      await tagApi.create(form);
      setSuccess('标签创建成功');
      setShowCreateModal(false);
      setForm({ name: '', color: '#3B82F6', description: '' });
      loadTags();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleEdit = async () => {
    if (!form.name.trim()) {
      setError('请填写标签名称');
      return;
    }
    setActionLoading(true);
    try {
      await tagApi.update(editingTag.id, form);
      setSuccess('标签更新成功');
      setShowEditModal(false);
      loadTags();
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
      await tagApi.delete(deleteConfirm.id);
      setSuccess(`标签"${deleteConfirm.name}"已删除`);
      setDeleteConfirm(null);
      loadTags();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const openEditModal = (tag) => {
    setEditingTag(tag);
    setForm({
      name: tag.name,
      color: tag.color,
      description: tag.description || '',
    });
    setShowEditModal(true);
  };

  if (loading) {
    return (
      <Layout>
        <PageLoading />
      </Layout>
    );
  }

  return (
    <Layout>
      <PageHeader
        title="会员标签"
        description="管理会员标签，用于精准分类和运营"
        action={
          <Button onClick={() => setShowCreateModal(true)}>
            <Plus className="w-4 h-4" />
            新建标签
          </Button>
        }
      />

      {success && <Alert variant="success" className="mb-4">{success}</Alert>}
      {error && <Alert variant="error" className="mb-4">{error}</Alert>}

      {tags.length === 0 ? (
        <Card>
          <EmptyState
            type="members"
            title="暂无标签"
            description="创建标签来更好地分类和管理会员"
            action={
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="w-4 h-4" />
                创建第一个标签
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
                  <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase">标签</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase">描述</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase">会员数</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-stone-500 uppercase">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {tags.map((tag) => (
                  <tr key={tag.id} className="hover:bg-stone-50">
                    <td className="px-6 py-4">
                      <Badge style={{ backgroundColor: tag.color + '20', color: tag.color }}>
                        {tag.name}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-sm text-stone-600">
                      {tag.description || '-'}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-medium text-stone-900 flex items-center gap-1">
                        <Users className="w-4 h-4 text-stone-400" />
                        {tag.member_count || 0}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openEditModal(tag)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => setDeleteConfirm(tag)}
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
        </Card>
      )}

      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="新建标签"
      >
        <div className="space-y-4">
          <Input
            label="标签名称"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="例如：文学爱好者"
            required
          />
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">标签颜色</label>
            <div className="flex gap-2">
              {colors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setForm({ ...form, color })}
                  className={`w-8 h-8 rounded-full transition-transform ${form.color === color ? 'ring-2 ring-offset-2 ring-stone-500 scale-110' : ''}`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>
          <Textarea
            label="描述（可选）"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={2}
            placeholder="简要描述该标签的用途"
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
        title="编辑标签"
      >
        <div className="space-y-4">
          <Input
            label="标签名称"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">标签颜色</label>
            <div className="flex gap-2">
              {colors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setForm({ ...form, color })}
                  className={`w-8 h-8 rounded-full transition-transform ${form.color === color ? 'ring-2 ring-offset-2 ring-stone-500 scale-110' : ''}`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>
          <Textarea
            label="描述"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={2}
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
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title="确认删除"
        size="sm"
      >
        <p className="text-stone-600 mb-6">
          确定要删除标签 <strong className="text-stone-900">"{deleteConfirm?.name}"</strong> 吗？
          该标签将从所有会员身上移除。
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
