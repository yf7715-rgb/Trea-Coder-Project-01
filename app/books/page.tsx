'use client';

import { useEffect, useState } from 'react';
import { Search, Plus, Edit, BookCopy, RefreshCw, Eye } from 'lucide-react';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Modal } from '@/components/Modal';

interface Book {
  id: number;
  isbn?: string;
  title: string;
  author: string;
  publisher?: string;
  publish_date?: string;
  category?: string;
  location?: string;
  total_copies: number;
  available_copies: number;
  description?: string;
  cover_url?: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export default function BooksPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [viewingBook, setViewingBook] = useState<Book | null>(null);
  const [formData, setFormData] = useState({
    isbn: '',
    title: '',
    author: '',
    publisher: '',
    publish_date: '',
    category: '',
    location: '',
    total_copies: 1,
    available_copies: 1,
    description: '',
    cover_url: '',
    status: 'active',
  });

  const loadBooks = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/books?search=${encodeURIComponent(search)}`);
      const data = await res.json();
      if (data.success) {
        setBooks(data.data.books);
      } else {
        setError(data.error);
      }
    } catch (e) {
      setError('加载图书失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBooks();
  }, [search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingBook ? `/api/books/${editingBook.id}` : '/api/books';
      const method = editingBook ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (data.success) {
        setShowModal(false);
        setEditingBook(null);
        resetForm();
        loadBooks();
      } else {
        alert(data.error);
      }
    } catch (e) {
      alert('保存失败');
    }
  };

  const handleEdit = (book: Book) => {
    setEditingBook(book);
    setFormData({
      isbn: book.isbn || '',
      title: book.title,
      author: book.author,
      publisher: book.publisher || '',
      publish_date: book.publish_date || '',
      category: book.category || '',
      location: book.location || '',
      total_copies: book.total_copies,
      available_copies: book.available_copies,
      description: book.description || '',
      cover_url: book.cover_url || '',
      status: book.status,
    });
    setShowModal(true);
  };

  const handleView = (book: Book) => {
    setViewingBook(book);
    setShowDetailModal(true);
  };

  const resetForm = () => {
    setFormData({
      isbn: '',
      title: '',
      author: '',
      publisher: '',
      publish_date: '',
      category: '',
      location: '',
      total_copies: 1,
      available_copies: 1,
      description: '',
      cover_url: '',
      status: 'active',
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <span className="badge badge-success">正常</span>;
      case 'inactive':
        return <span className="badge badge-gray">停用</span>;
      default:
        return <span className="badge badge-gray">{status}</span>;
    }
  };

  if (error && books.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <ErrorState title="加载失败" description={error} retry={loadBooks} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">图书管理</h1>
          <p className="text-gray-500">管理图书馆的所有图书</p>
        </div>
        <button
          onClick={() => {
            setEditingBook(null);
            resetForm();
            setShowModal(true);
          }}
          className="btn btn-primary flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          新增图书
        </button>
      </div>

      <div className="card mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="搜索图书名称、作者、ISBN..."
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
      ) : books.length === 0 ? (
        <EmptyState
          title="暂无图书"
          description="还没有添加任何图书，点击上方按钮添加第一本图书"
          icon={BookCopy}
          action={
            <button
              onClick={() => {
                setEditingBook(null);
                resetForm();
                setShowModal(true);
              }}
              className="btn btn-primary"
            >
              添加图书
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {books.map((book) => (
            <div key={book.id} className="card group">
              <div className="flex gap-4">
                <div className="w-24 h-32 bg-gray-100 rounded-lg flex-shrink-0 overflow-hidden">
                  {book.cover_url ? (
                    <img src={book.cover_url} alt={book.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <BookCopy className="w-10 h-10 text-gray-300" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 truncate">{book.title}</h3>
                  <p className="text-sm text-gray-500 mb-2">{book.author}</p>
                  {book.category && (
                    <span className="badge badge-info mb-2 inline-block">{book.category}</span>
                  )}
                  <div className="text-sm text-gray-500 space-y-1">
                    <p>总数: {book.total_copies} / 可借: {book.available_copies}</p>
                    {book.location && <p>位置: {book.location}</p>}
                  </div>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
                {getStatusBadge(book.status)}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleView(book)}
                    className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="查看详情"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleEdit(book)}
                    className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                    title="编辑图书"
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
          setEditingBook(null);
        }}
        title={editingBook ? '编辑图书' : '新增图书'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">书名 *</label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">作者 *</label>
              <input
                type="text"
                required
                value={formData.author}
                onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ISBN</label>
              <input
                type="text"
                value={formData.isbn}
                onChange={(e) => setFormData({ ...formData, isbn: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">出版社</label>
              <input
                type="text"
                value={formData.publisher}
                onChange={(e) => setFormData({ ...formData, publisher: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">出版日期</label>
              <input
                type="date"
                value={formData.publish_date}
                onChange={(e) => setFormData({ ...formData, publish_date: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">分类</label>
              <input
                type="text"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">馆藏位置</label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">总册数</label>
              <input
                type="number"
                min="1"
                value={formData.total_copies}
                onChange={(e) => setFormData({ ...formData, total_copies: parseInt(e.target.value) })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">可借册数</label>
              <input
                type="number"
                min="0"
                value={formData.available_copies}
                onChange={(e) => setFormData({ ...formData, available_copies: parseInt(e.target.value) })}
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
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">封面图片URL</label>
            <input
              type="url"
              value={formData.cover_url}
              onChange={(e) => setFormData({ ...formData, cover_url: e.target.value })}
              className="input"
              placeholder="https://..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">图书简介</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="input min-h-[100px]"
              placeholder="请输入图书简介..."
            />
          </div>
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                setShowModal(false);
                setEditingBook(null);
              }}
              className="btn btn-secondary flex-1"
            >
              取消
            </button>
            <button type="submit" className="btn btn-primary flex-1">
              {editingBook ? '保存修改' : '添加图书'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={showDetailModal}
        onClose={() => {
          setShowDetailModal(false);
          setViewingBook(null);
        }}
        title="图书详情"
      >
        {viewingBook && (
          <div className="space-y-4">
            <div className="flex gap-4">
              <div className="w-32 h-44 bg-gray-100 rounded-lg flex-shrink-0 overflow-hidden">
                {viewingBook.cover_url ? (
                  <img src={viewingBook.cover_url} alt={viewingBook.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <BookCopy className="w-12 h-12 text-gray-300" />
                  </div>
                )}
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-gray-900 mb-2">{viewingBook.title}</h3>
                <p className="text-gray-600 mb-1">作者：{viewingBook.author}</p>
                {viewingBook.publisher && <p className="text-gray-600 mb-1">出版社：{viewingBook.publisher}</p>}
                {viewingBook.publish_date && <p className="text-gray-600 mb-1">出版日期：{viewingBook.publish_date}</p>}
                {viewingBook.isbn && <p className="text-gray-600 mb-1">ISBN：{viewingBook.isbn}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {viewingBook.category && (
                <div>
                  <label className="text-sm text-gray-500">分类</label>
                  <p className="font-medium text-gray-900">{viewingBook.category}</p>
                </div>
              )}
              {viewingBook.location && (
                <div>
                  <label className="text-sm text-gray-500">馆藏位置</label>
                  <p className="font-medium text-gray-900">{viewingBook.location}</p>
                </div>
              )}
              <div>
                <label className="text-sm text-gray-500">总册数</label>
                <p className="font-medium text-gray-900">{viewingBook.total_copies}</p>
              </div>
              <div>
                <label className="text-sm text-gray-500">可借册数</label>
                <p className="font-medium text-gray-900">{viewingBook.available_copies}</p>
              </div>
            </div>
            {viewingBook.description && (
              <div>
                <label className="text-sm text-gray-500">简介</label>
                <p className="text-gray-700 mt-1">{viewingBook.description}</p>
              </div>
            )}
            <div className="flex items-center justify-between pt-4 border-t border-gray-100">
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500">状态：</span>
                {getStatusBadge(viewingBook.status)}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setShowDetailModal(false);
                    handleEdit(viewingBook);
                  }}
                  className="btn btn-primary"
                >
                  编辑
                </button>
                <button
                  onClick={() => {
                    setShowDetailModal(false);
                    setViewingBook(null);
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
