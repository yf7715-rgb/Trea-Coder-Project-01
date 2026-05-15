'use client';

import { useEffect, useState } from 'react';
import { Search, Plus, Edit, Users, RefreshCw, Tag, X, Eye } from 'lucide-react';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Modal } from '@/components/Modal';

interface Reader {
  id: number;
  card_number: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  status: string;
  max_books: number;
  borrowed_count: number;
  tags?: string[];
  created_at?: string;
  updated_at?: string;
}

export default function ReadersPage() {
  const [readers, setReaders] = useState<Reader[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showTagModal, setShowTagModal] = useState(false);
  const [editingReader, setEditingReader] = useState<Reader | null>(null);
  const [viewingReader, setViewingReader] = useState<Reader | null>(null);
  const [tagReader, setTagReader] = useState<Reader | null>(null);
  const [newTag, setNewTag] = useState('');
  const [formData, setFormData] = useState({
    card_number: '',
    name: '',
    phone: '',
    email: '',
    address: '',
    max_books: 5,
    status: 'active',
  });

  const loadReaders = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/readers?search=${encodeURIComponent(search)}`);
      const data = await res.json();
      if (data.success) {
        setReaders(data.data.readers);
      } else {
        setError(data.error);
      }
    } catch (e) {
      setError('加载读者失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReaders();
  }, [search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingReader ? `/api/readers/${editingReader.id}` : '/api/readers';
      const method = editingReader ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (data.success) {
        setShowModal(false);
        setEditingReader(null);
        resetForm();
        loadReaders();
      } else {
        alert(data.error);
      }
    } catch (e) {
      alert('保存失败');
    }
  };

  const handleEdit = (reader: Reader) => {
    setEditingReader(reader);
    setFormData({
      card_number: reader.card_number,
      name: reader.name,
      phone: reader.phone || '',
      email: reader.email || '',
      address: reader.address || '',
      max_books: reader.max_books,
      status: reader.status,
    });
    setShowModal(true);
  };

  const handleView = (reader: Reader) => {
    setViewingReader(reader);
    setShowDetailModal(true);
  };

  const addTag = async () => {
    if (!newTag.trim() || !tagReader) return;
    try {
      await fetch(`/api/readers/${tagReader.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'addTag', tag: newTag.trim() }),
      });
      setNewTag('');
      loadReaders();
    } catch (e) {
      alert('添加标签失败');
    }
  };

  const removeTag = async (tag: string) => {
    if (!tagReader) return;
    try {
      await fetch(`/api/readers/${tagReader.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'removeTag', tag }),
      });
      loadReaders();
    } catch (e) {
      alert('删除标签失败');
    }
  };

  const resetForm = () => {
    setFormData({
      card_number: '',
      name: '',
      phone: '',
      email: '',
      address: '',
      max_books: 5,
      status: 'active',
    });
  };

  if (error && readers.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <ErrorState title="加载失败" description={error} retry={loadReaders} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">读者管理</h1>
          <p className="text-gray-500">管理图书馆的所有读者</p>
        </div>
        <button
          onClick={() => {
            setEditingReader(null);
            resetForm();
            setShowModal(true);
          }}
          className="btn btn-primary flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          新增读者
        </button>
      </div>

      <div className="card mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="搜索读者姓名、卡号、电话..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-10"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      ) : readers.length === 0 ? (
        <EmptyState
          title="暂无读者"
          description="还没有添加任何读者，点击上方按钮添加第一位读者"
          icon={Users}
          action={
            <button
              onClick={() => {
                setEditingReader(null);
                resetForm();
                setShowModal(true);
              }}
              className="btn btn-primary"
            >
              添加读者
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {readers.map((reader) => (
            <div key={reader.id} className="card">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                    <Users className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{reader.name}</h3>
                    <p className="text-sm text-gray-500">卡号: {reader.card_number}</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setTagReader(reader);
                    setShowTagModal(true);
                  }}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <Tag className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2 text-sm text-gray-500">
                {reader.phone && <p>电话: {reader.phone}</p>}
                {reader.email && <p>邮箱: {reader.email}</p>}
                <p>已借: {reader.borrowed_count} / 最大: {reader.max_books}</p>
              </div>
              {reader.tags && reader.tags.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {reader.tags.map((tag) => (
                    <span key={tag} className="badge badge-info">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
              <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
                <span className={`badge ${reader.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
                  {reader.status === 'active' ? '正常' : '停用'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleView(reader)}
                    className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="查看详情"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleEdit(reader)}
                    className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                    title="编辑读者"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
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
          setEditingReader(null);
        }}
        title={editingReader ? '编辑读者' : '新增读者'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">卡号 *</label>
              <input
                type="text"
                required
                value={formData.card_number}
                onChange={(e) => setFormData({ ...formData, card_number: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">姓名 *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="input"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">电话</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">邮箱</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="input"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">地址</label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="input"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">最大借阅数</label>
              <input
                type="number"
                min="1"
                value={formData.max_books}
                onChange={(e) => setFormData({ ...formData, max_books: parseInt(e.target.value) })}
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
                <option value="active">正常</option>
                <option value="inactive">停用</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                setShowModal(false);
                setEditingReader(null);
              }}
              className="btn btn-secondary flex-1"
            >
              取消
            </button>
            <button type="submit" className="btn btn-primary flex-1">
              {editingReader ? '保存修改' : '添加读者'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={showTagModal}
        onClose={() => {
          setShowTagModal(false);
          setTagReader(null);
        }}
        title={`管理标签 - ${tagReader?.name}`}
        size="sm"
      >
        <div className="space-y-4">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="输入标签名称"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addTag()}
              className="input flex-1"
            />
            <button onClick={addTag} className="btn btn-primary">
              添加
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {tagReader?.tags?.map((tag) => (
              <div
                key={tag}
                className="flex items-center gap-1 pl-3 pr-1 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
              >
                {tag}
                <button
                  onClick={() => removeTag(tag)}
                  className="p-1 hover:bg-blue-200 rounded-full transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
            {(!tagReader?.tags || tagReader.tags.length === 0) && (
              <p className="text-sm text-gray-500">暂无标签</p>
            )}</div>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showDetailModal}
        onClose={() => {
          setShowDetailModal(false);
          setViewingReader(null);
        }}
        title="读者详情"
      >
        {viewingReader && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                <Users className="w-8 h-8 text-blue-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900">{viewingReader.name}</h3>
                <p className="text-gray-500">卡号：{viewingReader.card_number}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {viewingReader.phone && (
                <div>
                  <label className="text-sm text-gray-500">电话</label>
                  <p className="font-medium text-gray-900">{viewingReader.phone}</p>
                </div>
              )}
              {viewingReader.email && (
                <div>
                  <label className="text-sm text-gray-500">邮箱</label>
                  <p className="font-medium text-gray-900">{viewingReader.email}</p>
                </div>
              )}
              {viewingReader.address && (
                <div className="col-span-2">
                  <label className="text-sm text-gray-500">地址</label>
                  <p className="font-medium text-gray-900">{viewingReader.address}</p>
                </div>
              )}
              <div>
                <label className="text-sm text-gray-500">已借数量</label>
                <p className="font-medium text-gray-900">{viewingReader.borrowed_count}</p>
              </div>
              <div>
                <label className="text-sm text-gray-500">最大借阅数</label>
                <p className="font-medium text-gray-900">{viewingReader.max_books}</p>
              </div>
            </div>
            {viewingReader.tags && viewingReader.tags.length > 0 && (
              <div>
                <label className="text-sm text-gray-500">标签</label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {viewingReader.tags.map((tag) => (
                    <span key={tag} className="badge badge-info">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <div className="flex items-center justify-between pt-4 border-t border-gray-100">
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500">状态：</span>
                <span className={`badge ${viewingReader.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
                  {viewingReader.status === 'active' ? '正常' : '停用'}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setShowDetailModal(false);
                    handleEdit(viewingReader);
                  }}
                  className="btn btn-primary"
                >
                  编辑
                </button>
                <button
                  onClick={() => {
                    setShowDetailModal(false);
                    setViewingReader(null);
                  }}
                  className="btn btn-secondary"
                >
                  关闭
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
