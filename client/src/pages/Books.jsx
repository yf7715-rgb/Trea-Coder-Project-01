import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Filter,
  Eye,
  Edit,
  Trash2,
  BookOpen,
  Hash,
  DollarSign,
  RefreshCw,
  Package,
  X,
  Save
} from 'lucide-react';
import Layout from '../components/Layout/Layout';
import PageHeader from '../components/Layout/PageHeader';
import PageLoading from '../components/Layout/PageLoading';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import Pagination from '../components/ui/Pagination';
import Alert from '../components/ui/Alert';
import Badge from '../components/ui/Badge';
import { bookApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = [
  '文学',
  '历史',
  '哲学',
  '经济',
  '科技',
  '艺术',
  '教育',
  '儿童',
  '生活',
  '其他'
];

const getCategoryColor = (category) => {
  const colors = {
    '文学': 'bg-blue-100 text-blue-800',
    '历史': 'bg-amber-100 text-amber-800',
    '哲学': 'bg-purple-100 text-purple-800',
    '经济': 'bg-green-100 text-green-800',
    '科技': 'bg-cyan-100 text-cyan-800',
    '艺术': 'bg-pink-100 text-pink-800',
    '教育': 'bg-indigo-100 text-indigo-800',
    '儿童': 'bg-yellow-100 text-yellow-800',
    '生活': 'bg-teal-100 text-teal-800',
  };
  return colors[category] || 'bg-gray-100 text-gray-800';
};

export default function Books() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState({
    search: '',
    category: '',
  });
  const [showFilters, setShowFilters] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    author: '',
    isbn: '',
    category: '',
    price: '',
    stock: '',
    publisher: '',
    description: '',
  });
  const [formError, setFormError] = useState('');

  const navigate = useNavigate();
  const { isManager, isStaff, isPlanner } = useAuth();
  const canEdit = isManager || isStaff;

  useEffect(() => {
    loadBooks();
  }, [page, filters]);

  const loadBooks = async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (filters.search) params.search = filters.search;
      if (filters.category) params.category = filters.category;

      const result = await bookApi.list(params);
      setBooks(result.data.items);
      setTotalPages(result.data.totalPages);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const openCreateForm = () => {
    setEditingBook(null);
    setFormData({
      title: '',
      author: '',
      isbn: '',
      category: '',
      price: '',
      stock: '',
      publisher: '',
      description: '',
    });
    setFormError('');
    setShowForm(true);
  };

  const openEditForm = (book) => {
    setEditingBook(book);
    setFormData({
      title: book.title,
      author: book.author,
      isbn: book.isbn || '',
      category: book.category || '',
      price: book.price?.toString() || '',
      stock: book.stock?.toString() || '',
      publisher: book.publisher || '',
      description: book.description || '',
    });
    setFormError('');
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setFormError('');

    try {
      const data = {
        ...formData,
        price: formData.price ? parseFloat(formData.price) : null,
        stock: formData.stock ? parseInt(formData.stock) : 0,
      };

      if (editingBook) {
        await bookApi.update(editingBook.id, data);
        setSuccess(`书籍"${data.title}"已更新`);
      } else {
        await bookApi.create(data);
        setSuccess(`书籍"${data.title}"已创建`);
      }

      setShowForm(false);
      loadBooks();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    setActionLoading(true);
    try {
      await bookApi.delete(deleteConfirm.id);
      setSuccess(`书籍"${deleteConfirm.title}"已删除`);
      setDeleteConfirm(null);
      loadBooks();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const clearFilters = () => {
    setFilters({ search: '', category: '' });
    setPage(1);
  };

  if (loading && !books.length) {
    return (
      <Layout>
        <PageLoading />
      </Layout>
    );
  }

  return (
    <Layout>
      <PageHeader
        title="书籍管理"
        description="管理书店的书籍信息，用于活动关联推荐"
        action={
          canEdit && (
            <Button onClick={openCreateForm}>
              <Plus className="w-4 h-4" />
              新建书籍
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
                  placeholder="搜索书名、作者..."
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
            <Button variant="ghost" onClick={loadBooks} disabled={loading}>
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              刷新
            </Button>
          </div>

          {showFilters && (
            <div className="mt-4 pt-4 border-t border-stone-100 grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="书籍分类"
                value={filters.category}
                onChange={(e) => {
                  setFilters({ ...filters, category: e.target.value });
                  setPage(1);
                }}
                options={[
                  { value: '', label: '全部分类' },
                  ...CATEGORIES.map(c => ({ value: c, label: c })),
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

      {books.length === 0 ? (
        <Card>
          <EmptyState
            type="books"
            title="暂无书籍"
            description={
              filters.search || filters.category
                ? '没有符合条件的书籍，请尝试调整筛选条件'
                : '还没有添加任何书籍信息'
            }
            action={
              canEdit && (
                <Button onClick={openCreateForm}>
                  <Plus className="w-4 h-4" />
                  添加第一本书
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {books.map((book) => (
              <Card key={book.id} hover>
                <div className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="w-16 h-20 bg-stone-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <BookOpen className="w-8 h-8 text-stone-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-stone-900 truncate">{book.title}</h3>
                      <p className="text-sm text-stone-500 mt-0.5">{book.author}</p>
                      {book.category && (
                        <Badge className={`mt-2 ${getCategoryColor(book.category)}`}>
                          {book.category}
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-stone-100">
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center gap-1.5 text-stone-500">
                        <DollarSign className="w-4 h-4" />
                        <span>{book.price ? `¥${book.price}` : '未定价'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-stone-500">
                        <Package className="w-4 h-4" />
                        <span>库存: {book.stock || 0}</span>
                      </div>
                      {book.isbn && (
                        <div className="col-span-2 flex items-center gap-1.5 text-stone-500">
                          <Hash className="w-4 h-4" />
                          <span className="truncate">{book.isbn}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {canEdit && (
                    <div className="mt-4 flex justify-end gap-2">
                      <Button size="sm" variant="ghost" onClick={() => openEditForm(book)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-600 hover:bg-red-50"
                        onClick={() => setDeleteConfirm(book)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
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
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        title={editingBook ? '编辑书籍' : '新建书籍'}
        size="lg"
      >
        {formError && <Alert variant="error" className="mb-4">{formError}</Alert>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="书名"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="请输入书名"
              required
            />
            <Input
              label="作者"
              value={formData.author}
              onChange={(e) => setFormData({ ...formData, author: e.target.value })}
              placeholder="请输入作者"
              required
            />
            <Input
              label="ISBN"
              value={formData.isbn}
              onChange={(e) => setFormData({ ...formData, isbn: e.target.value })}
              placeholder="请输入 ISBN"
            />
            <Select
              label="分类"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              options={[
                { value: '', label: '请选择分类' },
                ...CATEGORIES.map(c => ({ value: c, label: c })),
              ]}
            />
            <Input
              label="价格 (元)"
              type="number"
              step="0.01"
              min="0"
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: e.target.value })}
              placeholder="请输入价格"
            />
            <Input
              label="库存"
              type="number"
              min="0"
              value={formData.stock}
              onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
              placeholder="请输入库存数量"
            />
            <Input
              label="出版社"
              value={formData.publisher}
              onChange={(e) => setFormData({ ...formData, publisher: e.target.value })}
              placeholder="请输入出版社"
              className="md:col-span-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">简介</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="请输入书籍简介"
              rows={3}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-stone-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
              <X className="w-4 h-4" />
              取消
            </Button>
            <Button type="submit" loading={actionLoading}>
              <Save className="w-4 h-4" />
              {editingBook ? '保存修改' : '创建书籍'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title="确认删除"
        size="sm"
      >
        <p className="text-stone-600 mb-6">
          确定要删除书籍 <strong className="text-stone-900">"{deleteConfirm?.title}"</strong> 吗？此操作不可撤销。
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
